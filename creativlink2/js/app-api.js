/* CreativeLink v2 - API core
   Frontend cache synchronise avec le backend SQLite */
const API_BASE = (() => {
  const origin = window.location.origin || '';
  if (origin && origin !== 'null' && !origin.startsWith('file:')) return origin;
  return 'http://localhost:3001';
})();
const SESSION_KEY = 'cl2_session_user_id';
const APP_STATE = { users: [], messages: [], demandes: [], reviews: [] };
let _session = null;
let _bootstrapPromise = null;

async function apiRequest(path, options = {}) {
  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options,
    });
  } catch {
    throw new Error(`Impossible de joindre le serveur CreativeLink sur ${API_BASE}. Vérifie que le backend Node est lancé.`);
  }
  let data = null;
  try { data = await res.json(); } catch { data = null; }
  if (!res.ok || data?.ok === false) throw new Error(data?.error || `HTTP ${res.status}`);
  return data;
}

const DB = {
  get: (k) => {
    if (k === 'session') return _session;
    return APP_STATE[k] || null;
  },
  set: (k, v) => {
    if (k === 'session') {
      _session = v || null;
      if (_session?.id) localStorage.setItem(SESSION_KEY, _session.id);
      else localStorage.removeItem(SESSION_KEY);
      return;
    }
    APP_STATE[k] = v;
  },
  push: (k, item) => {
    const a = APP_STATE[k] || [];
    a.push(item);
    APP_STATE[k] = a;
  },
  update: (k, id, patch) => {
    const a = APP_STATE[k] || [];
    const i = a.findIndex(x => x.id === id);
    if (i !== -1) {
      a[i] = { ...a[i], ...patch };
      APP_STATE[k] = a;
    }
  },
  remove: (k, id) => {
    APP_STATE[k] = (APP_STATE[k] || []).filter(x => x.id !== id);
  }
};

const uid = () => '_' + Math.random().toString(36).slice(2, 11);
const nowISO = () => new Date().toISOString();
const fmtDate = (iso) => iso ? new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }) : '';
const fmtTime = (iso) => iso ? new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '';
const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>');

const getUser = () => _session;
const setSession = (u) => DB.set('session', u);
const clearSession = () => DB.set('session', null);

const getUsers = () => DB.get('users') || [];
const saveUsers = (arr) => DB.set('users', arr);
const findUser = (id) => getUsers().find(u => u.id === id);

async function bootstrapApp() {
  if (_bootstrapPromise) return _bootstrapPromise;
  _bootstrapPromise = (async () => {
    const boot = await apiRequest('/bootstrap');
    APP_STATE.users = boot.users || [];
    APP_STATE.messages = boot.messages || [];
    APP_STATE.demandes = boot.demandes || [];
    APP_STATE.reviews = boot.reviews || [];
    const sid = localStorage.getItem(SESSION_KEY);
    _session = sid ? APP_STATE.users.find(u => u.id === sid) || null : null;
    return APP_STATE;
  })();
  return _bootstrapPromise;
}

async function refreshAppState() {
  _bootstrapPromise = null;
  return bootstrapApp();
}

const updateUser = (patch) => {
  if (!_session) return;
  const users = getUsers();
  const i = users.findIndex(u => u.id === _session.id);
  if (i === -1) return;
  users[i] = { ...users[i], ...patch };
  saveUsers(users);
  setSession(users[i]);
  void apiRequest(`/users/${_session.id}`, { method: 'PUT', body: JSON.stringify(patch) })
    .then(() => refreshAppState())
    .catch(() => {});
};

const authRegister = async ({ firstName, lastName, email, password }) => {
  const users = getUsers();
  if (users.find(u => u.email === email)) return { ok: false, error: 'Cet email est déjà utilisé.' };
  const res = await apiRequest('/auth/register', { method: 'POST', body: JSON.stringify({ firstName, lastName, email, password }) });
  const user = { ...res.user, photos: [], services: [], reviews: [], avgRating: null };
  users.push(user);
  saveUsers(users);
  setSession(user);
  void refreshAppState().catch(() => {});
  return { ok: true, user };
};

const authLogin = async ({ email, password }) => {
  try {
    const res = await apiRequest('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
    const user = getUsers().find(u => u.id === res.user.id) || { ...res.user, photos: [], services: [], reviews: [], avgRating: null };
    setSession(user);
    void refreshAppState().catch(() => {});
    return { ok: true, user };
  } catch (err) {
    const message = String(err?.message || '');
    if (message.includes('Impossible de joindre le serveur CreativeLink')) {
      return { ok: false, error: `${message} Ouvre l'app via http://localhost:3001.` };
    }
    return { ok: false, error: err.message || 'Email ou mot de passe incorrect.' };
  }
};

const authLogout = () => { clearSession(); renderNavbar(); Router.go('auth'); toast('Vous avez été déconnecté.', 'info'); };

const getProviders = () => getUsers().filter(u => u.role === 'prestataire');
const incrementVisit = (id) => {
  const users = getUsers();
  const i = users.findIndex(u => u.id === id);
  if (i !== -1) {
    users[i].visits = (users[i].visits || 0) + 1;
    saveUsers(users);
    void apiRequest(`/users/${id}`, { method: 'PUT', body: JSON.stringify({ visits: users[i].visits }) })
      .then(() => refreshAppState())
      .catch(() => {});
  }
};

const getConversations = (userId) => {
  const msgs = DB.get('messages') || [];
  const map = {};
  msgs.forEach(m => {
    if (m.from === userId || m.to === userId) {
      const other = m.from === userId ? m.to : m.from;
      if (!map[other]) map[other] = { otherId: other, messages: [], lastAt: m.at };
      map[other].messages.push(m);
      if (m.at > map[other].lastAt) map[other].lastAt = m.at;
    }
  });
  return Object.values(map).sort((a, b) => b.lastAt.localeCompare(a.lastAt));
};
const getMessages = (a, b) => (DB.get('messages') || []).filter(m => (m.from === a && m.to === b) || (m.from === b && m.to === a)).sort((x, y) => x.at.localeCompare(y.at));
const sendMsg = (from, to, text) => {
  const m = { id: uid(), from, to, text: text.trim(), at: nowISO(), read: false };
  DB.push('messages', m);
  void apiRequest('/messages', { method: 'POST', body: JSON.stringify({ from, to, text: m.text }) })
    .then(() => refreshAppState())
    .catch(() => {});
  return m;
};
const markRead = (from, to) => {
  const msgs = DB.get('messages') || [];
  msgs.forEach(m => { if (m.from === from && m.to === to) m.read = true; });
  DB.set('messages', msgs);
  void apiRequest('/messages/read', { method: 'POST', body: JSON.stringify({ from, to }) })
    .then(() => refreshAppState())
    .catch(() => {});
};
const countUnread = (userId) => (DB.get('messages') || []).filter(m => m.to === userId && !m.read).length;

const getDemandes = () => DB.get('demandes') || [];
const addDemande = (d) => {
  const item = { ...d, id: uid(), at: nowISO(), status: 'pending' };
  DB.push('demandes', item);
  void apiRequest('/demandes', { method: 'POST', body: JSON.stringify(d) })
    .then(() => refreshAppState())
    .catch(() => {});
  return item;
};
const updateDemande = (id, patch) => {
  DB.update('demandes', id, patch);
  void apiRequest(`/demandes/${id}`, { method: 'PATCH', body: JSON.stringify(patch) })
    .then(() => refreshAppState())
    .catch(() => {});
};
const getDemandesForClient = (clientId) => getDemandes().filter(d => d.clientId === clientId);
const getDemandesForProvider = (providerId) => getDemandes().filter(d => d.providerId === providerId);

const getReviews = () => DB.get('reviews') || [];
const addReview = (r) => {
  const item = { ...r, id: uid(), at: nowISO() };
  DB.push('reviews', item);
  void apiRequest('/reviews', { method: 'POST', body: JSON.stringify(r) })
    .then(() => refreshAppState())
    .catch(() => {});
};
const getReviewsForProvider = (providerId) => getReviews().filter(r => r.providerId === providerId);
const hasReviewed = (clientId, providerId) => getReviews().some(r => r.clientId === clientId && r.providerId === providerId);
const avgRating = (providerId) => {
  const rs = getReviewsForProvider(providerId);
  if (!rs.length) return null;
  return (rs.reduce((s, r) => s + r.note, 0) / rs.length).toFixed(1);
};

const seed = () => {};

const Router = (() => {
  const pages = {};
  const reg = (name, fn) => { pages[name] = fn; };
  const go = (name, data = {}) => {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    const el = document.getElementById('page-' + name);
    if (el) {
      el.classList.add('active');
      if (pages[name]) pages[name](data);
    }
  };
  return { reg, go };
})();

function toast(msg, type = 'info') {
  const icons = { ok: '✓', err: '✕', info: '◆' };
  const wrap = document.getElementById('toasts');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<span>${icons[type] || '◆'}</span><span class="toast-msg">${msg}</span>`;
  wrap.appendChild(el);
  setTimeout(() => {
    el.style.cssText = 'opacity:0;transform:translateX(16px);transition:.3s';
    setTimeout(() => el.remove(), 320);
  }, 3200);
}

function openModal(html, onClose) {
  const ov = document.createElement('div');
  ov.className = 'overlay';
  ov.id = 'modal-overlay';
  ov.innerHTML = `<div class="modal modal-lg">${html}</div>`;
  document.body.appendChild(ov);
  ov.querySelector('.modal-close')?.addEventListener('click', () => { ov.remove(); onClose && onClose(); });
  ov.addEventListener('click', e => { if (e.target === ov) { ov.remove(); onClose && onClose(); } });
}
function closeModal() { document.getElementById('modal-overlay')?.remove(); }

function lightbox(src) {
  const lb = document.createElement('div');
  lb.className = 'lightbox';
  lb.innerHTML = `<button class="lb-close">✕</button><img src="${src}" alt="">`;
  document.body.appendChild(lb);
  lb.addEventListener('click', e => { if (e.target === lb || e.target.classList.contains('lb-close')) lb.remove(); });
}

function starsDisplay(note) {
  return `<div class="stars-display">${[1,2,3,4,5].map(i => `<span class="star ${i<=note?'on':''}">★</span>`).join('')}</div>`;
}
function starsInput(containerId, onSelect) {
  const container = document.getElementById(containerId);
  let selected = 0;
  container.innerHTML = `<div class="stars">${[1,2,3,4,5].map(i => `<span class="star" data-v="${i}">★</span>`).join('')}</div>`;
  container.querySelectorAll('.star').forEach(s => {
    s.addEventListener('click', () => {
      selected = +s.dataset.v;
      container.querySelectorAll('.star').forEach(x => x.classList.toggle('on', +x.dataset.v <= selected));
      onSelect(selected);
    });
    s.addEventListener('mouseenter', () => container.querySelectorAll('.star').forEach(x => x.classList.toggle('on', +x.dataset.v <= +s.dataset.v)));
    s.addEventListener('mouseleave', () => container.querySelectorAll('.star').forEach(x => x.classList.toggle('on', +x.dataset.v <= selected)));
  });
}
