/* ══════════════════════════════════════════
   CLIENT — ACCUEIL
══════════════════════════════════════════ */
Router.reg('client-home',()=>{
  const u=getUser();
  const providers=getProviders();
  const cities=[...new Set(providers.map(p=>p.city).filter(Boolean))].sort();

  const renderCards=(list)=>list.length?list.map(p=>{
    const init=(p.firstName[0]+(p.lastName[0]||'')).toUpperCase();
    const avg=avgRating(p.id);
    const rCount=getReviewsForProvider(p.id).length;
    return`<div class="pcard" data-id="${p.id}">
      ${p.mainPhoto?`<img class="pcard-img" src="${p.mainPhoto}" alt="${esc(p.firstName)}" loading="lazy">`:`<div class="pcard-ph">📷</div>`}
      <div class="pcard-body">
        <div class="pcard-name">${esc(p.firstName)} ${esc(p.lastName)}</div>
        <div class="pcard-meta">
          ${p.specialty?`<span>✦ ${esc(p.specialty)}</span>`:''}
          ${p.city?`<span>📍 ${esc(p.city)}</span>`:''}
          ${p.experience?`<span>⏱ ${esc(p.experience)}</span>`:''}
        </div>
        <div class="pcard-footer">
          <div class="rating-row">
            ${avg?`<span style="color:var(--gold)">★</span><strong style="color:#fff">${avg}</strong><span>(${rCount})</span>`:`<span>Pas encore noté</span>`}
          </div>
          <button class="btn btn-gold btn-sm">Voir profil →</button>
        </div>
      </div>
    </div>`;
  }).join(''):`<div class="empty" style="grid-column:1/-1"><span class="empty-icon">🔍</span><h4>Aucun résultat</h4><p>Modifiez vos critères de recherche</p></div>`;

  document.getElementById('page-client-home').innerHTML=`
    <div class="hero">
      <div class="container">
        <span class="label">Bonjour, ${esc(u.firstName)}</span>
        <h2 style="margin-top:8px">Trouvez votre photographe idéal</h2>
        <p style="color:var(--text2)">Découvrez des professionnels créatifs disponibles près de chez vous</p>
        <div class="search-row">
          <input class="input" id="s-name" placeholder="🔍  Rechercher par nom...">
          <select class="select" id="s-city">
            <option value="">Toutes les villes</option>
            ${cities.map(c=>`<option value="${c}">${c}</option>`).join('')}
          </select>
          <select class="select" id="s-spec">
            <option value="">Toutes les spécialités</option>
            ${['Portrait','Mariage','Événement','Mode','Nature','Produit'].map(s=>`<option value="${s}">${s}</option>`).join('')}
          </select>
          <button class="btn btn-gold" id="btn-search">Rechercher</button>
          <button class="btn btn-outline" id="btn-reset">Réinitialiser</button>
        </div>
      </div>
    </div>
    <div class="container">
      <div class="grid-header">
        <div><span class="label">Prestataires disponibles</span><h3 id="res-count" style="margin-top:4px;color:var(--text);font-family:var(--ff-body);font-size:1rem;font-weight:400">${providers.length} photographe${providers.length>1?'s':''}</h3></div>
      </div>
      <div class="providers-grid" id="pgrid">${renderCards(providers)}</div>
    </div>`;

  const filter=()=>{
    const name=document.getElementById('s-name').value.toLowerCase();
    const city=document.getElementById('s-city').value;
    const spec=document.getElementById('s-spec').value;
    const filtered=providers.filter(p=>{
      const full=`${p.firstName} ${p.lastName}`.toLowerCase();
      return(!name||full.includes(name))&&(!city||p.city===city)&&(!spec||p.specialty===spec);
    });
    document.getElementById('pgrid').innerHTML=renderCards(filtered);
    document.getElementById('res-count').textContent=`${filtered.length} photographe${filtered.length>1?'s':''} trouvé${filtered.length>1?'s':''}`;
    bindCards();
  };

  const bindCards=()=>{
    document.querySelectorAll('.pcard').forEach(c=>{
      c.onclick=()=>{incrementVisit(c.dataset.id);Router.go('provider-profile',{id:c.dataset.id})};
    });
  };

  document.getElementById('btn-search').onclick=filter;
  document.getElementById('s-name').onkeydown=e=>e.key==='Enter'&&filter();
  document.getElementById('btn-reset').onclick=()=>{
    document.getElementById('s-name').value='';
    document.getElementById('s-city').value='';
    document.getElementById('s-spec').value='';
    filter();
  };
  bindCards();
});

/* ══════════════════════════════════════════
   CLIENT — PROFIL PRESTATAIRE
══════════════════════════════════════════ */
Router.reg('provider-profile',({id})=>{
  const p=findUser(id);
  const u=getUser();
  if(!p)return Router.go('client-home');

  const init=(p.firstName[0]+(p.lastName[0]||'')).toUpperCase();
  const reviews=getReviewsForProvider(p.id);
  const avg=avgRating(p.id);
  const already=u?hasReviewed(u.id,p.id):false;

  const svcsHTML=(p.services||[]).length?p.services.map(s=>`
    <div class="svc-item">
      <div class="svc-info"><h4>${esc(s.name)}</h4><p>${esc(s.desc)}</p></div>
      <span class="svc-price">${esc(s.price)}</span>
    </div>`).join(''):`<div class="empty"><span class="empty-icon">📋</span><p>Aucun service publié</p></div>`;

  const photosHTML=(p.photos||[]).length?p.photos.map(src=>`
    <div class="pg-item" data-src="${src}">
      <img src="${src}" alt="portfolio" loading="lazy">
      <div class="pg-overlay"><span style="color:#fff;font-size:1.4rem">⊕</span></div>
    </div>`).join(''):`<div class="empty" style="grid-column:1/-1"><span class="empty-icon">🖼</span><p>Portfolio vide</p></div>`;

  const reviewsHTML=reviews.length?reviews.map(r=>`
    <div class="review-item">
      <div class="review-head">
        <div>
          <div class="reviewer-name">${esc(r.clientName)}</div>
          <div class="review-date">${fmtDate(r.at)}</div>
        </div>
        ${starsDisplay(r.note)}
      </div>
      <p class="review-text">${esc(r.comment)}</p>
    </div>`).join(''):`<div class="empty"><span class="empty-icon">⭐</span><h4>Aucun avis</h4><p>Soyez le premier à évaluer ce photographe</p></div>`;

  document.getElementById('page-provider-profile').innerHTML=`
    <div class="profile-hero">
      <div class="container">
        <button class="btn btn-ghost btn-sm" id="btn-back" style="margin-bottom:18px">← Retour</button>
        <div class="profile-hero-inner">
          <div class="avatar av-xl">${p.mainPhoto?`<img src="${p.mainPhoto}" alt="">`:`<span>${init}</span>`}</div>
          <div class="profile-info">
            <h2>${esc(p.firstName)} ${esc(p.lastName)}</h2>
            <div class="profile-meta">
              ${p.specialty?`<span>✦ ${esc(p.specialty)}</span>`:''}
              ${p.city?`<span>📍 ${esc(p.city)}</span>`:''}
              ${p.experience?`<span>⏱ ${esc(p.experience)} d'expérience</span>`:''}
              <span>👁 ${p.visits||0} visites</span>
              ${avg?`<span style="color:var(--gold)">★ ${avg} (${reviews.length} avis)</span>`:''}
            </div>
            ${p.bio?`<p style="color:var(--text2);font-size:.88rem;max-width:560px;line-height:1.7">${esc(p.bio)}</p>`:''}
            <div class="profile-actions" style="margin-top:18px">
              ${u&&u.id!==p.id?`
                <button class="btn btn-gold" id="btn-contact">✉ Contacter</button>
                <button class="btn btn-outline" id="btn-demande">📋 Faire une demande</button>
                ${!already?`<button class="btn btn-outline" id="btn-review">⭐ Laisser un avis</button>`:`<span class="badge badge-green">✓ Avis donné</span>`}
              `:''}
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="container" style="padding-bottom:60px">
      <div class="profile-section">
        <div class="section-title">Services proposés <span class="badge badge-gold">${(p.services||[]).length}</span></div>
        <div class="svc-list">${svcsHTML}</div>
      </div>
      <div class="profile-section">
        <div class="section-title">Portfolio <span class="badge badge-gold">${(p.photos||[]).length} photo${(p.photos||[]).length>1?'s':''}</span></div>
        <div class="photo-grid">${photosHTML}</div>
      </div>
      <div class="profile-section">
        <div class="section-title">
          Avis clients
          ${avg?`<div class="review-avg"><span class="avg-score">${avg}</span><div><div style="display:flex;gap:2px">${starsDisplay(Math.round(avg))}</div><div class="avg-label">${reviews.length} avis</div></div></div>`:''}
        </div>
        <div class="review-list">${reviewsHTML}</div>
      </div>
    </div>`;

  document.getElementById('btn-back').onclick=()=>Router.go('client-home');

  document.getElementById('btn-contact')?.addEventListener('click',()=>Router.go('messaging',{targetId:p.id}));

  document.getElementById('btn-demande')?.addEventListener('click',()=>openDemandeModal(p));

  document.getElementById('btn-review')?.addEventListener('click',()=>openReviewModal(p,()=>{
    Router.go('provider-profile',{id:p.id});
  }));

  document.querySelectorAll('.pg-item').forEach(item=>{
    item.onclick=()=>lightbox(item.dataset.src);
  });
});

/* ── MODAL DEMANDE ── */
function openDemandeModal(p){
  openModal(`
    <div class="modal-head">
      <h3>Demande de service</h3>
      <button class="modal-close">✕</button>
    </div>
    <p style="color:var(--text2);font-size:.86rem;margin-bottom:22px">à <strong style="color:#fff">${esc(p.firstName)} ${esc(p.lastName)}</strong></p>
    <div class="field"><label>Service souhaité</label>
      <select class="select" id="dm-svc">
        <option value="">Choisir un service...</option>
        ${(p.services||[]).map(s=>`<option value="${s.name}">${s.name} — ${s.price}</option>`).join('')}
        <option value="Autre">Autre demande personnalisée</option>
      </select>
    </div>
    <div class="field"><label>Date souhaitée</label><input class="input" id="dm-date" type="date"></div>
    <div class="field"><label>Lieu</label><input class="input" id="dm-lieu" placeholder="Ex : Kinshasa, Gombe"></div>
    <div class="field"><label>Budget estimé</label><input class="input" id="dm-budget" placeholder="Ex : 200 USD"></div>
    <div class="field"><label>Description du projet</label><textarea class="textarea" id="dm-desc" placeholder="Décrivez votre projet en détail..." rows="4"></textarea></div>
    <button class="btn btn-gold btn-full" id="btn-send-dm">Envoyer la demande</button>`,
  null);

  document.getElementById('btn-send-dm').onclick=()=>{
    const u=getUser();
    const svc=document.getElementById('dm-svc').value;
    const date=document.getElementById('dm-date').value;
    const lieu=document.getElementById('dm-lieu').value.trim();
    const budget=document.getElementById('dm-budget').value.trim();
    const desc=document.getElementById('dm-desc').value.trim();
    if(!svc||!desc)return toast('Service et description sont requis.','err');
    addDemande({clientId:u.id,clientName:`${u.firstName} ${u.lastName}`,providerId:p.id,providerName:`${p.firstName} ${p.lastName}`,service:svc,date,lieu,budget,description:desc});
    closeModal();
    toast('Demande envoyée avec succès !','ok');
  };
}

/* ── MODAL REVIEW ── */
function openReviewModal(p,onDone){
  let note=0;
  openModal(`
    <div class="modal-head">
      <h3>Laisser un avis</h3>
      <button class="modal-close">✕</button>
    </div>
    <p style="color:var(--text2);font-size:.86rem;margin-bottom:22px">Évaluer <strong style="color:#fff">${esc(p.firstName)} ${esc(p.lastName)}</strong></p>
    <div class="field">
      <label>Note</label>
      <div id="stars-input" style="margin-top:6px"></div>
    </div>
    <div class="field"><label>Commentaire</label><textarea class="textarea" id="rv-comment" placeholder="Partagez votre expérience..." rows="4"></textarea></div>
    <button class="btn btn-gold btn-full" id="btn-send-rv">Publier l'avis</button>`,
  null);

  starsInput('stars-input',(n)=>note=n);

  document.getElementById('btn-send-rv').onclick=()=>{
    const u=getUser();
    const comment=document.getElementById('rv-comment').value.trim();
    if(!note)return toast('Sélectionnez une note.','err');
    if(!comment)return toast('Ajoutez un commentaire.','err');
    addReview({clientId:u.id,clientName:`${u.firstName} ${u.lastName}`,providerId:p.id,note,comment});
    closeModal();
    toast('Avis publié, merci !','ok');
    onDone&&onDone();
  };
}
