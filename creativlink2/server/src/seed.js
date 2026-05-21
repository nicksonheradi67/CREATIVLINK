import { all, get, nowIso, run, tx, uid } from './db.js';

const providerSeed = [
  {
    firstName: 'Bellanga',
    lastName: 'Muyumba',
    email: 'BellangeMuyumba@gmail.com',
    city: 'Kinshasa',
    specialty: 'Portrait',
    experience: '2 ans',
    mainPhoto: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=500&q=80',
    photos: [
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=500&q=80',
      'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?w=500&q=80',
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=500&q=80'
    ]
  },
  {
    firstName: 'Clarisse',
    lastName: 'Mbuyi',
    email: 'christelle@demo.com',
    city: 'Lubumbashi',
    specialty: 'Mariage',
    experience: '3 ans',
    mainPhoto: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=500&q=80',
    photos: [
      'https://images.unsplash.com/photo-1519741497674-611481863552?w=500&q=80',
      'https://images.unsplash.com/photo-1529634806980-85c3dd6d34ac?w=500&q=80',
      'https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=500&q=80'
    ]
  },
  {
    firstName: 'Jean-Pierre',
    lastName: 'Lulendo',
    email: 'jean-paul@demo.com',
    city: 'Goma',
    specialty: 'Événement',
    experience: '4 ans',
    mainPhoto: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=500&q=80',
    photos: [
      'https://images.unsplash.com/photo-1511578314322-379afb476865?w=500&q=80',
      'https://images.unsplash.com/photo-1516455207990-7a41ce80f7ee?w=500&q=80',
      'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=500&q=80'
    ]
  },
  {
    firstName: 'Fatou',
    lastName: 'Nsimba',
    email: 'fatima@demo.com',
    city: 'Bukavu',
    specialty: 'Mode',
    experience: '5 ans',
    mainPhoto: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500&q=80',
    photos: [
      'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=500&q=80',
      'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=500&q=80',
      'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=500&q=80'
    ]
  }
];

const serviceSeed = [
  { name: 'Séance portrait', description: 'Portrait professionnel en studio ou en extérieur', price: '150 USD' },
  { name: 'Reportage mariage', description: 'Couverture complète de votre journée de mariage', price: '500 USD' },
  { name: 'Shooting mode', description: 'Shooting mode et lifestyle pour marques ou créateurs', price: '250 USD' },
  { name: 'Événement corporate', description: "Couverture d'événements professionnels et conférences", price: '350 USD' }
];

const reviewSeed = [
  'Travail exceptionnel, très professionnel et à l\'écoute.',
  'Photos magnifiques, rendu au-delà de mes attentes.',
  'Ponctuel, créatif et sympa. Résultat impeccable.',
  'Excellente prestation, rapport qualité-prix parfait.'
];

function seedProvider(provider, index) {
  const userId = uid();
  run(
    `INSERT INTO users (id, first_name, last_name, email, password, role, city, specialty, experience, bio, main_photo, visits, created_at)
     VALUES (@id, @first_name, @last_name, @email, @password, 'prestataire', @city, @specialty, @experience, @bio, @main_photo, @visits, @created_at)`,
    {
      id: userId,
      first_name: provider.firstName,
      last_name: provider.lastName,
      email: provider.email,
      password: 'demo123',
      city: provider.city,
      specialty: provider.specialty,
      experience: provider.experience,
      bio: `Photographe professionnel spécialisé en ${provider.specialty.toLowerCase()} basé à ${provider.city}.`,
      main_photo: provider.mainPhoto,
      visits: 20 + index * 18,
      created_at: nowIso()
    }
  );

  provider.photos.forEach((url, i) => {
    run(
      `INSERT INTO user_photos (id, user_id, url, sort_order) VALUES (@id, @user_id, @url, @sort_order)`,
      { id: uid(), user_id: userId, url, sort_order: i }
    );
  });

  const svcA = serviceSeed[index % serviceSeed.length];
  const svcB = serviceSeed[(index + 2) % serviceSeed.length];
  [svcA, svcB].forEach((svc, i) => {
    run(
      `INSERT INTO services (id, user_id, name, description, price, sort_order) VALUES (@id, @user_id, @name, @description, @price, @sort_order)`,
      { id: uid(), user_id: userId, name: svc.name, description: svc.description, price: svc.price, sort_order: i }
    );
  });

  return userId;
}

export function seedDatabase() {
  run(`CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)`);

  const seeded = get(`SELECT value FROM meta WHERE key = 'seeded'`);
  if (seeded?.value === '1') return;

  const count = get(`SELECT COUNT(*) AS count FROM users`);
  if ((count?.count || 0) > 0) {
    run(`INSERT OR REPLACE INTO meta (key, value) VALUES ('seeded', '1')`);
    return;
  }

  const insert = tx(() => {
    const providerIds = providerSeed.map(seedProvider);
    const clientId = uid();
    run(
      `INSERT INTO users (id, first_name, last_name, email, password, role, city, specialty, experience, bio, main_photo, visits, created_at)
       VALUES (@id, @first_name, @last_name, @email, @password, 'client', '', '', '', '', '', 0, @created_at)`,
      {
        id: clientId,
        first_name: 'Client',
        last_name: 'Demo',
        email: 'client@demo.com',
        password: 'demo123',
        created_at: nowIso()
      }
    );

    run(
      `INSERT INTO messages (id, from_user_id, to_user_id, text, at, read)
       VALUES (@id, @from_user_id, @to_user_id, @text, @at, 0)`,
      {
        id: uid(),
        from_user_id: clientId,
        to_user_id: providerIds[0],
        text: 'Bonjour, je voudrais discuter de votre disponibilité pour une séance.',
        at: nowIso()
      }
    );

    run(
      `INSERT INTO demandes (id, client_id, provider_id, client_name, provider_name, service, date, lieu, budget, description, status, at)
       VALUES (@id, @client_id, @provider_id, @client_name, @provider_name, @service, @date, @lieu, @budget, @description, 'pending', @at)`,
      {
        id: uid(),
        client_id: clientId,
        provider_id: providerIds[1],
        client_name: 'Client Demo',
        provider_name: 'Clarisse Mbuyi',
        service: 'Reportage mariage',
        date: '2026-06-12',
        lieu: 'Lubumbashi',
        budget: '500 USD',
        description: 'Couverture photo pour un mariage civil et réception.',
        at: nowIso()
      }
    );

    reviewSeed.forEach((comment, index) => {
      run(
        `INSERT INTO reviews (id, client_id, provider_id, client_name, note, comment, at)
         VALUES (@id, @client_id, @provider_id, @client_name, @note, @comment, @at)`,
        {
          id: uid(),
          client_id: clientId,
          provider_id: providerIds[index % providerIds.length],
          client_name: 'Client Demo',
          note: 4 + (index % 2),
          comment,
          at: nowIso()
        }
      );
    });

    run(`INSERT OR REPLACE INTO meta (key, value) VALUES ('seeded', '1')`);
  });

  insert();
}

export function isSeeded() {
  const row = get(`SELECT value FROM meta WHERE key = 'seeded'`);
  return row?.value === '1';
}

export function resetDemoData() {
  run(`DELETE FROM messages`);
  run(`DELETE FROM demandes`);
  run(`DELETE FROM reviews`);
  run(`DELETE FROM user_photos`);
  run(`DELETE FROM services`);
  run(`DELETE FROM users`);
  run(`DELETE FROM meta`);
  seedDatabase();
}
