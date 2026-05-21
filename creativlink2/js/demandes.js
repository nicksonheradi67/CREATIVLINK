/* ══════════════════════════════════════════
   PAGE — MES DEMANDES (CLIENT)
══════════════════════════════════════════ */
Router.reg('demandes',()=>{
  const u=getUser();
  const list=getDemandesForClient(u.id);

  const statusLabel={pending:'En attente',accepted:'Acceptée',declined:'Refusée',done:'Terminée'};
  const statusClass={pending:'status-pending',accepted:'status-accepted',declined:'status-declined',done:'status-done'};

  const itemsHTML=list.length?list.map(d=>`
    <div class="demande-item">
      <div class="demande-info">
        <h4>${esc(d.service)}</h4>
        <p style="margin-bottom:6px">
          <strong style="color:#fff">Photographe :</strong> ${esc(d.providerName)}
        </p>
        ${d.date?`<p><strong style="color:#fff">Date :</strong> ${esc(d.date)}</p>`:''}
        ${d.lieu?`<p><strong style="color:#fff">Lieu :</strong> ${esc(d.lieu)}</p>`:''}
        ${d.budget?`<p><strong style="color:#fff">Budget :</strong> ${esc(d.budget)}</p>`:''}
        <p style="margin-top:8px;font-style:italic">${esc(d.description)}</p>
        <p style="font-size:.74rem;color:var(--text3);margin-top:8px">Envoyée le ${fmtDate(d.at)}</p>
      </div>
      <div class="demande-actions">
        <span class="status-badge ${statusClass[d.status]||'status-pending'}">${statusLabel[d.status]||'En attente'}</span>
        ${d.status==='done'&&!hasReviewed(u.id,d.providerId)?`
          <button class="btn btn-outline btn-sm" data-pid="${d.providerId}" data-pname="${esc(d.providerName)}" id="rv-btn-${d.id}">⭐ Évaluer</button>
        `:''}
        ${d.status==='accepted'?`<span class="badge badge-green" style="font-size:.74rem">✓ Votre demande a été acceptée</span>`:''}
      </div>
    </div>`).join(''):`
    <div class="empty">
      <span class="empty-icon">📋</span>
      <h4>Aucune demande</h4>
      <p>Visitez le profil d'un photographe pour faire votre première demande</p>
      <button class="btn btn-gold" style="margin-top:18px" id="btn-go-home">Trouver un photographe</button>
    </div>`;

  document.getElementById('page-demandes').innerHTML=`
    <div class="container" style="padding:40px 24px 60px">
      <span class="label">Espace client</span>
      <h2 style="margin:8px 0 6px;color:#fff">Mes demandes de services</h2>
      <p style="color:var(--text2);margin-bottom:32px">${list.length} demande${list.length>1?'s':''} au total</p>
      <div class="demande-list">${itemsHTML}</div>
    </div>`;

  document.getElementById('btn-go-home')?.addEventListener('click',()=>Router.go('client-home'));

  // Bind review buttons
  list.forEach(d=>{
    const btn=document.getElementById(`rv-btn-${d.id}`);
    if(btn){
      btn.onclick=()=>{
        const p=findUser(d.providerId);
        if(p)openReviewModal(p,()=>Router.go('demandes'));
      };
    }
  });
});
