import cors from 'cors';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { all, get, nowIso, run, uid } from './db.js';
import { resetDemoData, seedDatabase } from './seed.js';

seedDatabase();

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

function mapUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    email: row.email,
    password: row.password,
    role: row.role,
    city: row.city,
    specialty: row.specialty,
    experience: row.experience,
    bio: row.bio,
    mainPhoto: row.main_photo,
    visits: row.visits,
    createdAt: row.created_at
  };
}

function getUserById(id) {
  return mapUser(get(`SELECT * FROM users WHERE id = @id`, { id }));
}

function enrichProvider(row) {
  const user = mapUser(row);
  if (!user) return null;
  const photos = all(`SELECT url FROM user_photos WHERE user_id = @user_id ORDER BY sort_order ASC`, { user_id: user.id }).map(r => r.url);
  const services = all(`SELECT id, name, description AS desc, price FROM services WHERE user_id = @user_id ORDER BY sort_order ASC`, { user_id: user.id });
  const reviews = all(`SELECT * FROM reviews WHERE provider_id = @provider_id ORDER BY at DESC`, { provider_id: user.id }).map(r => ({
    id: r.id,
    clientId: r.client_id,
    clientName: r.client_name,
    providerId: r.provider_id,
    note: r.note,
    comment: r.comment,
    at: r.at
  }));
  const avg = reviews.length ? (reviews.reduce((sum, r) => sum + r.note, 0) / reviews.length).toFixed(1) : null;
  return { ...user, photos, services, reviews, avgRating: avg };
}

function serializeSimpleUser(row) {
  const user = mapUser(row);
  return { ...user, photos: [], services: [], reviews: [], avgRating: null };
}

function mapConversation(messages, currentUserId) {
  const otherId = messages[0].from_user_id === currentUserId ? messages[0].to_user_id : messages[0].from_user_id;
  return {
    otherId,
    messages: messages.map(m => ({
      id: m.id,
      from: m.from_user_id,
      to: m.to_user_id,
      text: m.text,
      at: m.at,
      read: Boolean(m.read)
    })),
    lastAt: messages[messages.length - 1].at
  };
}

app.get('/health', (_, res) => {
  res.json({ ok: true });
});

app.get('/bootstrap', (_, res) => {
  const users = all(`SELECT * FROM users ORDER BY created_at ASC`).map(row =>
    row.role === 'prestataire' ? enrichProvider(row) : serializeSimpleUser(row)
  );
  const messages = all(`SELECT * FROM messages ORDER BY at ASC`).map(r => ({
    id: r.id,
    from: r.from_user_id,
    to: r.to_user_id,
    text: r.text,
    at: r.at,
    read: Boolean(r.read)
  }));
  const demandes = all(`SELECT * FROM demandes ORDER BY at DESC`).map(r => ({
    id: r.id,
    clientId: r.client_id,
    providerId: r.provider_id,
    clientName: r.client_name,
    providerName: r.provider_name,
    service: r.service,
    date: r.date,
    lieu: r.lieu,
    budget: r.budget,
    description: r.description,
    status: r.status,
    at: r.at
  }));
  const reviews = all(`SELECT * FROM reviews ORDER BY at DESC`).map(r => ({
    id: r.id,
    clientId: r.client_id,
    clientName: r.client_name,
    providerId: r.provider_id,
    note: r.note,
    comment: r.comment,
    at: r.at
  }));
  res.json({ ok: true, users, messages, demandes, reviews });
});

app.get('/seed/reset', (_, res) => {
  resetDemoData();
  res.json({ ok: true });
});

app.post('/auth/register', (req, res) => {
  const { firstName, lastName, email, password } = req.body || {};
  if (!firstName || !lastName || !email || !password) {
    return res.status(400).json({ ok: false, error: 'Missing fields.' });
  }
  const exists = get(`SELECT id FROM users WHERE email = @email`, { email });
  if (exists) return res.status(409).json({ ok: false, error: 'Email already used.' });

  const id = uid();
  run(
    `INSERT INTO users (id, first_name, last_name, email, password, role, city, specialty, experience, bio, main_photo, visits, created_at)
     VALUES (@id, @first_name, @last_name, @email, @password, NULL, '', '', '', '', '', 0, @created_at)`,
    {
      id,
      first_name: firstName,
      last_name: lastName,
      email,
      password,
      created_at: nowIso()
    }
  );

  res.json({ ok: true, user: getUserById(id) });
});

app.post('/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  const row = get(`SELECT * FROM users WHERE email = @email AND password = @password`, { email, password });
  if (!row) return res.status(401).json({ ok: false, error: 'Invalid credentials.' });
  res.json({ ok: true, user: mapUser(row) });
});

app.get('/users/:id', (req, res) => {
  const user = getUserById(req.params.id);
  if (!user) return res.status(404).json({ ok: false, error: 'User not found.' });
  res.json({ ok: true, user });
});

app.put('/users/:id', (req, res) => {
  const id = req.params.id;
  const patch = req.body || {};
  const fields = {
    first_name: patch.firstName,
    last_name: patch.lastName,
    role: patch.role,
    city: patch.city,
    specialty: patch.specialty,
    experience: patch.experience,
    bio: patch.bio,
    main_photo: patch.mainPhoto,
    visits: patch.visits
  };

  const updates = Object.entries(fields).filter(([, value]) => value !== undefined);
  if (!updates.length) return res.json({ ok: true, user: getUserById(id) });

  const setClause = updates.map(([key]) => `${key} = @${key}`).join(', ');
  const params = Object.fromEntries(updates);
  params.id = id;
  run(`UPDATE users SET ${setClause} WHERE id = @id`, params);

  if (Array.isArray(patch.photos)) {
    run(`DELETE FROM user_photos WHERE user_id = @id`, { id });
    patch.photos.forEach((url, index) => {
      run(
        `INSERT INTO user_photos (id, user_id, url, sort_order) VALUES (@id, @user_id, @url, @sort_order)`,
        { id: uid(), user_id: id, url: String(url), sort_order: index }
      );
    });
  }

  if (Array.isArray(patch.services)) {
    run(`DELETE FROM services WHERE user_id = @id`, { id });
    patch.services.forEach((service, index) => {
      run(
        `INSERT INTO services (id, user_id, name, description, price, sort_order) VALUES (@id, @user_id, @name, @description, @price, @sort_order)`,
        {
          id: uid(),
          user_id: id,
          name: service.name || '',
          description: service.desc || service.description || '',
          price: service.price || '',
          sort_order: index
        }
      );
    });
  }

  res.json({ ok: true, user: getUserById(id) });
});

app.get('/providers', (_, res) => {
  const rows = all(`SELECT * FROM users WHERE role = 'prestataire' ORDER BY created_at ASC`);
  const providers = rows.map(row => enrichProvider(row));
  res.json({ ok: true, providers });
});

app.get('/providers/:id', (req, res) => {
  const row = get(`SELECT * FROM users WHERE id = @id`, { id: req.params.id });
  if (!row) return res.status(404).json({ ok: false, error: 'Provider not found.' });
  const provider = enrichProvider(row);
  const reviews = all(`SELECT * FROM reviews WHERE provider_id = @provider_id ORDER BY at DESC`, { provider_id: provider.id }).map(r => ({
    id: r.id,
    clientId: r.client_id,
    clientName: r.client_name,
    providerId: r.provider_id,
    note: r.note,
    comment: r.comment,
    at: r.at
  }));
  res.json({ ok: true, provider: { ...provider, reviews } });
});

app.post('/messages', (req, res) => {
  const { from, to, text } = req.body || {};
  if (!from || !to || !text || !String(text).trim()) {
    return res.status(400).json({ ok: false, error: 'Missing fields.' });
  }
  const id = uid();
  run(
    `INSERT INTO messages (id, from_user_id, to_user_id, text, at, read)
     VALUES (@id, @from_user_id, @to_user_id, @text, @at, 0)`,
    {
      id,
      from_user_id: from,
      to_user_id: to,
      text: String(text).trim(),
      at: nowIso()
    }
  );
  res.json({ ok: true, message: { id, from, to, text: String(text).trim(), at: nowIso(), read: false } });
});

app.get('/messages/:userId', (req, res) => {
  const userId = req.params.userId;
  const rows = all(
    `SELECT * FROM messages WHERE from_user_id = @userId OR to_user_id = @userId ORDER BY at ASC`,
    { userId }
  );
  const map = new Map();
  rows.forEach(row => {
    const otherId = row.from_user_id === userId ? row.to_user_id : row.from_user_id;
    if (!map.has(otherId)) map.set(otherId, []);
    map.get(otherId).push(row);
  });
  const conversations = Array.from(map.values()).map(rowsForConv => mapConversation(rowsForConv, userId)).sort((a, b) => b.lastAt.localeCompare(a.lastAt));
  res.json({ ok: true, conversations });
});

app.get('/messages/:userId/:otherId', (req, res) => {
  const { userId, otherId } = req.params;
  const rows = all(
    `SELECT * FROM messages
     WHERE (from_user_id = @userId AND to_user_id = @otherId)
        OR (from_user_id = @otherId AND to_user_id = @userId)
     ORDER BY at ASC`,
    { userId, otherId }
  );
  res.json({
    ok: true,
    messages: rows.map(r => ({
      id: r.id,
      from: r.from_user_id,
      to: r.to_user_id,
      text: r.text,
      at: r.at,
      read: Boolean(r.read)
    }))
  });
});

app.post('/messages/read', (req, res) => {
  const { from, to } = req.body || {};
  if (!from || !to) return res.status(400).json({ ok: false, error: 'Missing fields.' });
  run(`UPDATE messages SET read = 1 WHERE from_user_id = @from AND to_user_id = @to`, { from, to });
  res.json({ ok: true });
});

app.post('/demandes', (req, res) => {
  const { clientId, clientName, providerId, providerName, service, date, lieu, budget, description } = req.body || {};
  if (!clientId || !providerId || !service || !description) {
    return res.status(400).json({ ok: false, error: 'Missing fields.' });
  }
  const id = uid();
  run(
    `INSERT INTO demandes (id, client_id, provider_id, client_name, provider_name, service, date, lieu, budget, description, status, at)
     VALUES (@id, @client_id, @provider_id, @client_name, @provider_name, @service, @date, @lieu, @budget, @description, 'pending', @at)`,
    {
      id,
      client_id: clientId,
      provider_id: providerId,
      client_name: clientName,
      provider_name: providerName,
      service,
      date: date || '',
      lieu: lieu || '',
      budget: budget || '',
      description,
      at: nowIso()
    }
  );
  res.json({ ok: true });
});

app.get('/demandes/client/:clientId', (req, res) => {
  const rows = all(`SELECT * FROM demandes WHERE client_id = @clientId ORDER BY at DESC`, { clientId: req.params.clientId });
  res.json({
    ok: true,
    demandes: rows.map(r => ({
      id: r.id,
      clientId: r.client_id,
      providerId: r.provider_id,
      clientName: r.client_name,
      providerName: r.provider_name,
      service: r.service,
      date: r.date,
      lieu: r.lieu,
      budget: r.budget,
      description: r.description,
      status: r.status,
      at: r.at
    }))
  });
});

app.get('/demandes/provider/:providerId', (req, res) => {
  const rows = all(`SELECT * FROM demandes WHERE provider_id = @providerId ORDER BY at DESC`, { providerId: req.params.providerId });
  res.json({
    ok: true,
    demandes: rows.map(r => ({
      id: r.id,
      clientId: r.client_id,
      providerId: r.provider_id,
      clientName: r.client_name,
      providerName: r.provider_name,
      service: r.service,
      date: r.date,
      lieu: r.lieu,
      budget: r.budget,
      description: r.description,
      status: r.status,
      at: r.at
    }))
  });
});

app.patch('/demandes/:id', (req, res) => {
  const { status } = req.body || {};
  if (!status) return res.status(400).json({ ok: false, error: 'Missing status.' });
  run(`UPDATE demandes SET status = @status WHERE id = @id`, { id: req.params.id, status });
  res.json({ ok: true });
});

app.post('/reviews', (req, res) => {
  const { clientId, clientName, providerId, note, comment } = req.body || {};
  if (!clientId || !providerId || !note || !comment) {
    return res.status(400).json({ ok: false, error: 'Missing fields.' });
  }
  const id = uid();
  run(
    `INSERT INTO reviews (id, client_id, provider_id, client_name, note, comment, at)
     VALUES (@id, @client_id, @provider_id, @client_name, @note, @comment, @at)`,
    {
      id,
      client_id: clientId,
      provider_id: providerId,
      client_name: clientName,
      note: Number(note),
      comment,
      at: nowIso()
    }
  );
  res.json({ ok: true });
});

app.get('/reviews/provider/:providerId', (req, res) => {
  const rows = all(`SELECT * FROM reviews WHERE provider_id = @providerId ORDER BY at DESC`, { providerId: req.params.providerId });
  res.json({
    ok: true,
    reviews: rows.map(r => ({
      id: r.id,
      clientId: r.client_id,
      clientName: r.client_name,
      providerId: r.provider_id,
      note: r.note,
      comment: r.comment,
      at: r.at
    }))
  });
});

const currentFile = fileURLToPath(import.meta.url);
const serverDir = path.dirname(currentFile);
const frontendDir = path.resolve(serverDir, '..', '..');

app.use(express.static(frontendDir));
app.get('/', (_, res) => {
  res.sendFile(path.join(frontendDir, 'index.html'));
});

const port = Number(process.env.PORT || 3001);
app.listen(port, () => {
  console.log(`CreativeLink API listening on http://localhost:${port}`);
});
