/* ══════════════════════════════════════════
   DASHBOARD PRESTATAIRE
══════════════════════════════════════════ */
Router.reg('dashboard',()=>{
  const u=getUser();
  const unread=countUnread(u.id);
  const init=(u.firstName[0]+(u.lastName[0]||'')).toUpperCase();

  document.getElementById('page-dashboard').innerHTML=`
    <div class="dash-layout">
      <div class="sidebar">
        <div style="padding:0 18px 18px;border-bottom:1px solid var(--border);margin-bottom:4px">
          <div class="avatar av-lg" style="margin-bottom:11px">${u.mainPhoto?`<img src="${u.mainPhoto}" alt="">`:`<span>${init}</span>`}</div>
          <div style="font-weight:500;font-size:.88rem;color:#fff">${esc(u.firstName)} ${esc(u.lastName)}</div>
          <div style="font-size:.76rem;color:var(--text2)">${esc(u.specialty||'Photographe')}</div>
        </div>
        <div class="sb-label">Navigation</div>
        <button class="sb-item active" data-s="overview"><span class="sb-item-icon">◈</span>Vue d'ensemble</button>
        <button class="sb-item" data-s="profile"><span class="sb-item-icon">◉</span>Mon profil</button>
        <button class="sb-item" data-s="portfolio"><span class="sb-item-icon">◫</span>Portfolio</button>
        <button class="sb-item" data-s="services"><span class="sb-item-icon">📋</span>Mes services</button>
        <button class="sb-item" data-s="demandes"><span class="sb-item-icon">📩</span>Demandes reçues</button>
        <button class="sb-item" data-s="messages"><span class="sb-item-icon">✉</span>Messages${unread>0?`<span class="sb-badge">${unread}</span>`:''}</button>
        <button class="sb-item" data-s="avis"><span class="sb-item-icon">⭐</span>Mes avis</button>
      </div>
      <div class="dash-main">
        <div class="dash-sec active" id="ds-overview"></div>
        <div class="dash-sec" id="ds-profile"></div>
        <div class="dash-sec" id="ds-portfolio"></div>
        <div class="dash-sec" id="ds-services"></div>
        <div class="dash-sec" id="ds-demandes"></div>
        <div class="dash-sec" id="ds-messages"></div>
        <div class="dash-sec" id="ds-avis"></div>
      </div>
    </div>`;

  document.querySelectorAll('.sb-item').forEach(btn=>{
    btn.onclick=()=>{
      document.querySelectorAll('.sb-item').forEach(b=>b.classList.toggle('active',b===btn));
      document.querySelectorAll('.dash-sec').forEach(s=>s.classList.toggle('active',s.id==='ds-'+btn.dataset.s));
      renderDS(btn.dataset.s);
    };
  });
  renderDS('overview');
});

function renderDS(name){
  const el=document.getElementById('ds-'+name);
  if(!el)return;
  const u=getUser();

  /* ─── OVERVIEW ─── */
  if(name==='overview'){
    const convs=getConversations(u.id);
    const unread=countUnread(u.id);
    const demandes=getDemandesForProvider(u.id);
    const reviews=getReviewsForProvider(u.id);
    const avg=avgRating(u.id);
    const pending=demandes.filter(d=>d.status==='pending').length;

    el.innerHTML=`
      <span class="label">Tableau de bord</span>
      <h2 style="margin:8px 0 28px;color:#fff">Bonjour, ${esc(u.firstName)} 👋</h2>
      <div class="stats-grid">
        <div class="stat-card"><div class="stat-icon">👁</div><div class="stat-val">${u.visits||0}</div><div class="stat-lbl">Visites du profil</div></div>
        <div class="stat-card"><div class="stat-icon">📩</div><div class="stat-val">${demandes.length}</div><div class="stat-lbl">Demandes reçues</div></div>
        <div class="stat-card"><div class="stat-icon">⏳</div><div class="stat-val">${pending}</div><div class="stat-lbl">En attente</div></div>
        <div class="stat-card"><div class="stat-icon">✉</div><div class="stat-val">${unread}</div><div class="stat-lbl">Messages non lus</div></div>
        <div class="stat-card"><div class="stat-icon">⭐</div><div class="stat-val">${avg||'—'}</div><div class="stat-lbl">Note moyenne (${reviews.length} avis)</div></div>
        <div class="stat-card"><div class="stat-icon">📷</div><div class="stat-val">${(u.photos||[]).length}</div><div class="stat-lbl">Photos publiées</div></div>
      </div>
      ${pending>0?`<div style="background:var(--gold-dim);border:1px solid rgba(201,168,76,.2);border-radius:var(--radius);padding:16px 20px;display:flex;align-items:center;justify-content:space-between;gap:14px;margin-bottom:24px">
        <div><strong style="color:var(--gold)">${pending} demande${pending>1?'s':''} en attente</strong><div style="font-size:.82rem;color:var(--text2);margin-top:3px">Des clients attendent votre réponse</div></div>
        <button class="btn btn-gold btn-sm" onclick="switchDS('demandes')">Voir les demandes</button>
      </div>`:''}
      ${unread>0?`<div style="background:rgba(74,158,222,.08);border:1px solid rgba(74,158,222,.2);border-radius:var(--radius);padding:16px 20px;display:flex;align-items:center;justify-content:space-between;gap:14px">
        <div><strong style="color:var(--info)">${unread} message${unread>1?'s':''} non lu${unread>1?'s':''}</strong><div style="font-size:.82rem;color:var(--text2);margin-top:3px">Répondez à vos clients</div></div>
        <button class="btn btn-outline btn-sm" onclick="switchDS('messages')">Voir les messages</button>
      </div>`:''}`;
  }

  /* ─── PROFIL ─── */
  else if(name==='profile'){
    const init=(u.firstName[0]+(u.lastName[0]||'')).toUpperCase();
    el.innerHTML=`
      <span class="label">Paramètres</span>
      <h2 style="margin:8px 0 28px;color:#fff">Mon profil</h2>
      <div style="max-width:560px">
        <div style="text-align:center;margin-bottom:26px">
          <div class="avatar av-xl" style="margin:0 auto 14px" id="pa-preview">${u.mainPhoto?`<img src="${u.mainPhoto}" alt="">`:`<span>${init}</span>`}</div>
          <div style="font-size:.8rem;color:var(--text2);margin-bottom:10px">Photo principale — visible par les clients</div>
          <label class="btn btn-outline btn-sm" style="cursor:pointer">
            📷 Changer la photo<input type="file" id="mp-input" accept="image/*" style="display:none">
          </label>
        </div>
        <div class="input-row">
          <div class="field"><label>Prénom</label><input class="input" id="pf-fn" value="${esc(u.firstName)}"></div>
          <div class="field"><label>Nom</label><input class="input" id="pf-ln" value="${esc(u.lastName)}"></div>
        </div>
        <div class="field"><label>Spécialité</label>
          <select class="select" id="pf-spec">${['Portrait','Mariage','Événement','Mode','Nature','Produit','Sport','Autre'].map(s=>`<option${u.specialty===s?' selected':''}>${s}</option>`).join('')}</select>
        </div>
        <div class="input-row">
          <div class="field"><label>Ville</label><input class="input" id="pf-city" value="${esc(u.city||'')}" placeholder="Ex: Kinshasa"></div>
          <div class="field"><label>Expérience</label><input class="input" id="pf-exp" value="${esc(u.experience||'')}" placeholder="Ex: 3 ans"></div>
        </div>
        <div class="field"><label>Bio</label><textarea class="textarea" id="pf-bio" rows="4" placeholder="Présentez votre activité...">${esc(u.bio||'')}</textarea></div>
        <button class="btn btn-gold btn-full" id="btn-save-pf">Enregistrer les modifications</button>
      </div>`;

    document.getElementById('mp-input').onchange=(e)=>{
      const f=e.target.files[0];if(!f)return;
      const r=new FileReader();
      r.onload=ev=>{
        updateUser({mainPhoto:ev.target.result});
        renderNavbar();
        document.getElementById('pa-preview').innerHTML=`<img src="${ev.target.result}" alt="" style="width:100%;height:100%;object-fit:cover">`;
        toast('Photo principale mise à jour !','ok');
      };
      r.readAsDataURL(f);
    };
    document.getElementById('btn-save-pf').onclick=()=>{
      updateUser({
        firstName:document.getElementById('pf-fn').value.trim(),
        lastName:document.getElementById('pf-ln').value.trim(),
        specialty:document.getElementById('pf-spec').value,
        city:document.getElementById('pf-city').value.trim(),
        experience:document.getElementById('pf-exp').value.trim(),
        bio:document.getElementById('pf-bio').value.trim(),
      });
      renderNavbar();toast('Profil mis à jour !','ok');
    };
  }

  /* ─── PORTFOLIO ─── */
  else if(name==='portfolio'){
    const photos=getUser().photos||[];
    el.innerHTML=`
      <span class="label">Galerie</span>
      <h2 style="margin:8px 0 28px;color:#fff">Mon portfolio</h2>
      <label class="upload-zone" style="margin-bottom:24px;display:block">
        <input type="file" id="ph-input" accept="image/*" multiple style="display:none">
        <div class="upload-icon">📸</div>
        <p><strong>Cliquez pour ajouter des photos</strong> ou glissez-déposez</p>
        <p style="margin-top:6px;font-size:.76rem">JPG, PNG, WEBP</p>
      </label>
      <div class="photo-grid" id="pgrid-dash">
        ${photos.length?photos.map((src,i)=>`
          <div class="pg-item">
            <img src="${src}" alt="" loading="lazy">
            <div class="pg-overlay" style="flex-direction:column;gap:6px">
              <button class="btn btn-xs btn-gold" onclick="viewPh('${src}')">⊕ Voir</button>
              <button class="btn btn-xs btn-danger" onclick="delPh(${i})">✕ Supprimer</button>
            </div>
          </div>`).join(''):`<div class="empty" style="grid-column:1/-1"><span class="empty-icon">🖼</span><h4>Aucune photo</h4><p>Ajoutez vos meilleures réalisations</p></div>`}
      </div>`;

    document.getElementById('ph-input').onchange=(e)=>uploadPhotos(Array.from(e.target.files));

    const zone=el.querySelector('.upload-zone');
    zone.addEventListener('dragover',e=>{e.preventDefault();zone.classList.add('drag')});
    zone.addEventListener('dragleave',()=>zone.classList.remove('drag'));
    zone.addEventListener('drop',e=>{
      e.preventDefault();zone.classList.remove('drag');
      const files=Array.from(e.dataTransfer.files).filter(f=>f.type.startsWith('image/'));
      if(files.length)uploadPhotos(files);
    });
  }

  /* ─── SERVICES ─── */
  else if(name==='services'){
    const svcs=getUser().services||[];
    el.innerHTML=`
      <span class="label">Prestations</span>
      <h2 style="margin:8px 0 28px;color:#fff">Mes services</h2>
      <div style="max-width:580px">
        <div style="background:var(--bg2);border:1px solid var(--border);border-radius:var(--radius);padding:22px;margin-bottom:24px">
          <h3 style="font-family:var(--ff-title);color:#fff;margin-bottom:18px;font-size:1.1rem">+ Ajouter un service</h3>
          <div class="field"><label>Nom du service</label><input class="input" id="sv-name" placeholder="Ex: Séance portrait"></div>
          <div class="field"><label>Description</label><textarea class="textarea" id="sv-desc" rows="2" placeholder="Décrivez ce service..."></textarea></div>
          <div class="field"><label>Tarif</label><input class="input" id="sv-price" placeholder="Ex: 150 USD"></div>
          <button class="btn btn-gold btn-full" id="btn-add-sv">Ajouter</button>
        </div>
        <div class="svc-list" id="svc-list-dash">
          ${svcs.length?svcs.map((s,i)=>`
            <div class="svc-item">
              <div class="svc-info"><h4>${esc(s.name)}</h4><p>${esc(s.desc||'')}</p></div>
              <div style="display:flex;flex-direction:column;align-items:flex-end;gap:8px">
                <span class="svc-price">${esc(s.price||'')}</span>
                <button class="btn btn-danger btn-xs" onclick="delSvc(${i})">✕</button>
              </div>
            </div>`).join(''):`<div class="empty"><span class="empty-icon">📋</span><h4>Aucun service</h4><p>Ajoutez vos prestations</p></div>`}
        </div>
      </div>`;

    document.getElementById('btn-add-sv').onclick=()=>{
      const name=document.getElementById('sv-name').value.trim();
      const desc=document.getElementById('sv-desc').value.trim();
      const price=document.getElementById('sv-price').value.trim();
      if(!name)return toast('Le nom du service est requis.','err');
      const svcs2=getUser().services||[];
      svcs2.push({id:uid(),name,desc,price});
      updateUser({services:svcs2});
      toast('Service ajouté !','ok');renderDS('services');
    };
  }

  /* ─── DEMANDES REÇUES ─── */
  else if(name==='demandes'){
    const demandes=getDemandesForProvider(u.id);
    const statusLabel={pending:'En attente',accepted:'Acceptée',declined:'Refusée',done:'Terminée'};
    const statusClass={pending:'status-pending',accepted:'status-accepted',declined:'status-declined',done:'status-done'};

    el.innerHTML=`
      <span class="label">Demandes</span>
      <h2 style="margin:8px 0 28px;color:#fff">Demandes reçues</h2>
      <div class="demande-list">
        ${demandes.length?demandes.map(d=>`
          <div class="demande-item">
            <div class="demande-info">
              <h4>${esc(d.service)}</h4>
              <p style="margin-bottom:5px"><strong style="color:#fff">Client :</strong> ${esc(d.clientName)}</p>
              ${d.date?`<p><strong style="color:#fff">Date :</strong> ${esc(d.date)}</p>`:''}
              ${d.lieu?`<p><strong style="color:#fff">Lieu :</strong> ${esc(d.lieu)}</p>`:''}
              ${d.budget?`<p><strong style="color:#fff">Budget :</strong> ${esc(d.budget)}</p>`:''}
              <p style="margin-top:8px;font-style:italic">${esc(d.description)}</p>
              <p style="font-size:.74rem;color:var(--text3);margin-top:8px">Reçue le ${fmtDate(d.at)}</p>
            </div>
            <div class="demande-actions">
              <span class="status-badge ${statusClass[d.status]||'status-pending'}">${statusLabel[d.status]||'En attente'}</span>
              ${d.status==='pending'?`
                <button class="btn btn-success btn-sm" onclick="updateDemandeStatus('${d.id}','accepted')">✓ Accepter</button>
                <button class="btn btn-danger btn-sm" onclick="updateDemandeStatus('${d.id}','declined')">✕ Refuser</button>
              `:''}
              ${d.status==='accepted'?`<button class="btn btn-outline btn-sm" onclick="updateDemandeStatus('${d.id}','done')">✓ Marquer terminée</button>`:''}
            </div>
          </div>`).join(''):`<div class="empty"><span class="empty-icon">📩</span><h4>Aucune demande reçue</h4><p>Les demandes de vos clients apparaîtront ici</p></div>`}
      </div>`;
  }

  /* ─── MESSAGES ─── */
  else if(name==='messages'){
    const convs=getConversations(u.id);
    el.innerHTML=`
      <span class="label">Messagerie</span>
      <h2 style="margin:8px 0 28px;color:#fff">Messages</h2>
      <div style="display:grid;grid-template-columns:250px 1fr;border:1px solid var(--border);border-radius:var(--radius);overflow:hidden;height:520px;background:var(--bg2)">
        <div style="border-right:1px solid var(--border);overflow-y:auto">
          ${convs.length?convs.map(c=>{
            const other=findUser(c.otherId);if(!other)return'';
            const init=(other.firstName[0]+(other.lastName[0]||'')).toUpperCase();
            const last=c.messages[c.messages.length-1];
            const unread=c.messages.filter(m=>m.to===u.id&&!m.read).length;
            return`<div class="conv-item" data-id="${c.otherId}">
              <div class="avatar av-md">${other.mainPhoto?`<img src="${other.mainPhoto}" alt="">`:`<span>${init}</span>`}</div>
              <div class="conv-info">
                <div class="conv-name">${esc(other.firstName)} ${esc(other.lastName)}</div>
                <div class="conv-preview">${last?esc(last.text.substring(0,35)):'—'}</div>
              </div>
              ${unread?`<span class="unread-dot"></span>`:''}
            </div>`;
          }).join(''):`<div class="empty" style="padding:40px 20px"><span class="empty-icon">✉</span><p>Aucune conversation</p></div>`}
        </div>
        <div id="db-chat" style="display:flex;flex-direction:column;height:100%;min-height:0;overflow:hidden;background:var(--bg)">
          <div class="chat-empty" style="flex:1"><span class="chat-empty-icon">💬</span><p style="font-size:.86rem">Sélectionnez une conversation</p></div>
        </div>
      </div>`;

    document.querySelectorAll('#ds-messages .conv-item').forEach(item=>{
      item.onclick=()=>{
        document.querySelectorAll('#ds-messages .conv-item').forEach(x=>x.classList.toggle('active',x===item));
        renderChat(item.dataset.id,'db-chat');
        updateUnreadSB();
      };
    });
  }

  /* ─── AVIS ─── */
  else if(name==='avis'){
    const reviews=getReviewsForProvider(u.id);
    const avg=avgRating(u.id);
    el.innerHTML=`
      <span class="label">Réputation</span>
      <h2 style="margin:8px 0 28px;color:#fff">Mes avis clients</h2>
      ${avg?`<div style="display:flex;align-items:center;gap:18px;margin-bottom:28px;background:var(--bg2);border:1px solid var(--border);border-radius:var(--radius);padding:22px">
        <div style="text-align:center">
          <div style="font-family:var(--ff-title);font-size:3rem;color:#fff;line-height:1">${avg}</div>
          <div style="margin-top:6px">${starsDisplay(Math.round(avg))}</div>
          <div style="font-size:.78rem;color:var(--text2);margin-top:5px">${reviews.length} avis</div>
        </div>
      </div>`:''}
      <div class="review-list">
        ${reviews.length?reviews.map(r=>`
          <div class="review-item">
            <div class="review-head">
              <div><div class="reviewer-name">${esc(r.clientName)}</div><div class="review-date">${fmtDate(r.at)}</div></div>
              ${starsDisplay(r.note)}
            </div>
            <p class="review-text">${esc(r.comment)}</p>
          </div>`).join(''):`<div class="empty"><span class="empty-icon">⭐</span><h4>Aucun avis</h4><p>Les évaluations de vos clients apparaîtront ici</p></div>`}
      </div>`;
  }
}

/* ── HELPERS ── */
function switchDS(name){
  document.querySelectorAll('.sb-item').forEach(b=>b.classList.toggle('active',b.dataset.s===name));
  document.querySelectorAll('.dash-sec').forEach(s=>s.classList.toggle('active',s.id==='ds-'+name));
  renderDS(name);
}

function updateUnreadSB(){
  const u=getUser();
  const unread=countUnread(u.id);
  document.querySelectorAll('.sb-item[data-s="messages"] .sb-badge').forEach(b=>{
    if(unread>0){b.textContent=unread;b.style.display=''}else b.style.display='none';
  });
  renderNavbar();
}

function uploadPhotos(files){
  const current=getUser().photos||[];let loaded=0;
  files.forEach(f=>{
    const r=new FileReader();
    r.onload=ev=>{current.push(ev.target.result);loaded++;
      if(loaded===files.length){updateUser({photos:current});toast(`${files.length} photo${files.length>1?'s':''} ajoutée${files.length>1?'s':''} !`,'ok');renderDS('portfolio')}
    };
    r.readAsDataURL(f);
  });
}

function viewPh(src){lightbox(src)}

function delPh(idx){
  if(!confirm('Supprimer cette photo ?'))return;
  const photos=getUser().photos||[];photos.splice(idx,1);
  updateUser({photos});toast('Photo supprimée.','info');renderDS('portfolio');
}

function delSvc(idx){
  if(!confirm('Supprimer ce service ?'))return;
  const svcs=getUser().services||[];svcs.splice(idx,1);
  updateUser({services:svcs});toast('Service supprimé.','info');renderDS('services');
}

function updateDemandeStatus(id,status){
  updateDemande(id,{status});
  toast(status==='accepted'?'Demande acceptée !':status==='declined'?'Demande refusée.':'Demande marquée comme terminée.','ok');
  renderDS('demandes');
  renderDS('overview');
}
