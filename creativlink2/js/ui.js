/* ══════════════════════════════════════════
   NAVBAR
══════════════════════════════════════════ */
function renderNavbar(){
  const u=getUser();
  const nav=document.getElementById('navbar');
  if(!u){nav.innerHTML='';return}
  const init=(u.firstName[0]+(u.lastName[0]||'')).toUpperCase();
  const unread=countUnread(u.id);
  nav.innerHTML=`
    <nav class="navbar">
      <span class="navbar-brand" id="nb-brand">Creative<span>Link</span></span>
      ${u.role==='client'?`
        <button class="navbar-link" id="nb-home">🏠 Accueil</button>
        <button class="navbar-link" id="nb-demandes">📋 Mes demandes</button>
        <button class="navbar-link" id="nb-msgs">
          ✉ Messages${unread>0?` <span class="badge-dot"></span>`:''}
        </button>
      `:u.role==='prestataire'?`
        <button class="navbar-link" id="nb-dash">◈ Tableau de bord</button>
        <button class="navbar-link" id="nb-msgs">
          ✉ Messages${unread>0?` <span class="badge-dot"></span>`:''}
        </button>
      `:''}
      <div style="margin-left:auto;display:flex;align-items:center;gap:10px">
        <div class="user-pill" id="nb-pill">
          <div class="u-avatar">${u.mainPhoto?`<img src="${u.mainPhoto}" alt="">`:`<span>${init}</span>`}</div>
          <span class="u-name">${u.firstName}</span>
          <span style="color:var(--text3);font-size:.78rem">▾</span>
        </div>
        <button class="btn btn-ghost" style="font-size:.8rem" id="nb-logout">Déconnexion</button>
      </div>
    </nav>`;

  document.getElementById('nb-brand').onclick=()=>{
    if(u.role==='client')Router.go('client-home');
    else if(u.role==='prestataire')Router.go('dashboard');
    else Router.go('role-select');
  };
  document.getElementById('nb-logout').onclick=authLogout;
  document.getElementById('nb-msgs')?.addEventListener('click',()=>Router.go('messaging'));
  document.getElementById('nb-home')?.addEventListener('click',()=>Router.go('client-home'));
  document.getElementById('nb-demandes')?.addEventListener('click',()=>Router.go('demandes'));
  document.getElementById('nb-dash')?.addEventListener('click',()=>Router.go('dashboard'));
  document.getElementById('nb-pill')?.addEventListener('click',()=>{
    if(u.role==='client')Router.go('client-home');
    else Router.go('dashboard');
  });
}

/* ══════════════════════════════════════════
   AUTH
══════════════════════════════════════════ */
Router.reg('auth',()=>{
  document.getElementById('page-auth').innerHTML=`
    <div class="auth-wrap">
      <div class="auth-box">
        <div class="auth-logo">
          <h1>Creative<span>Link</span></h1>
          <p>La plateforme des professionnels créatifs</p>
        </div>
        <div class="auth-tabs">
          <button class="auth-tab active" id="tab-in">Connexion</button>
          <button class="auth-tab" id="tab-up">Inscription</button>
        </div>

        <div id="form-login">
          <div class="field"><label>Email</label><input class="input" id="li-email" type="email" placeholder="votre@email.com" autocomplete="email"></div>
          <div class="field"><label>Mot de passe</label>
            <div style="position:relative">
              <input class="input" id="li-pw" type="password" placeholder="••••••••" style="padding-right:46px" autocomplete="off" readonly onfocus="this.removeAttribute('readonly')">
              <button type="button" id="toggle-pw" style="position:absolute;right:12px;top:50%;transform:translateY(-50%);background:none;border:none;color:var(--text2);cursor:pointer;font-size:1rem;padding:4px">👁</button>
            </div>
          </div>
          <button class="btn btn-gold btn-full" id="btn-li">Se connecter</button>
          <div style="text-align:center;margin-top:14px;font-size:.78rem;color:var(--text3);line-height:1.7">
            <div style="color:var(--gold);font-weight:600;margin-bottom:6px">Comptes de démo</div>
            <div><strong style="color:var(--gold)">client@demo.com</strong></div>
            <div><strong style="color:var(--gold)">BellangeMuyumba@gmail.com</strong></div>
            <div>Mot de passe : <strong style="color:var(--gold)">demo123</strong></div>
          </div>
        </div>

        <div id="form-reg" class="hidden">
          <div class="input-row">
            <div class="field"><label>Prénom</label><input class="input" id="rg-fn" placeholder="Prénom"></div>
            <div class="field"><label>Nom</label><input class="input" id="rg-ln" placeholder="Nom"></div>
          </div>
          <div class="field"><label>Email</label><input class="input" id="rg-em" type="email" placeholder="votre@email.com" autocomplete="email"></div>
          <div class="field"><label>Mot de passe</label><input class="input" id="rg-pw" type="password" placeholder="Min. 6 caractères" autocomplete="new-password"></div>
          <div class="field"><label>Confirmer</label><input class="input" id="rg-pw2" type="password" placeholder="••••••••"></div>
          <button class="btn btn-gold btn-full" id="btn-rg">Créer mon compte</button>
        </div>
      </div>
    </div>`;

  const showTab=(tab)=>{
    document.getElementById('tab-in').classList.toggle('active',tab==='in');
    document.getElementById('tab-up').classList.toggle('active',tab==='up');
    document.getElementById('form-login').classList.toggle('hidden',tab!=='in');
    document.getElementById('form-reg').classList.toggle('hidden',tab!=='up');
  };
  document.getElementById('tab-in').onclick=()=>showTab('in');
  document.getElementById('tab-up').onclick=()=>showTab('up');

  // Toggle visibilité mot de passe connexion
  document.getElementById('toggle-pw').onclick=()=>{
    const inp=document.getElementById('li-pw');
    const btn=document.getElementById('toggle-pw');
    if(inp.type==='password'){inp.type='text';btn.textContent='🙈';}
    else{inp.type='password';btn.textContent='👁';}
    inp.focus();
  };

  const doLogin=async()=>{
    const email=document.getElementById('li-email').value.trim();
    const pw=document.getElementById('li-pw').value;
    if(!email||!pw)return toast('Remplissez tous les champs.','err');
    const r=await authLogin({email,password:pw});
    if(!r.ok)return toast(r.error,'err');
    toast(`Bienvenue, ${r.user.firstName} !`,'ok');
    renderNavbar();afterAuth(r.user);
  };
  document.getElementById('btn-li').onclick=doLogin;
  document.getElementById('li-pw').onkeydown=e=>{if(e.key==='Enter')doLogin()};
  document.getElementById('li-email').onkeydown=e=>{if(e.key==='Enter')doLogin()};

  document.getElementById('btn-rg').onclick=async()=>{
    const fn=document.getElementById('rg-fn').value.trim();
    const ln=document.getElementById('rg-ln').value.trim();
    const em=document.getElementById('rg-em').value.trim();
    const pw=document.getElementById('rg-pw').value;
    const pw2=document.getElementById('rg-pw2').value;
    if(!fn||!ln||!em||!pw)return toast('Remplissez tous les champs.','err');
    if(pw.length<6)return toast('Mot de passe trop court (min. 6 caractères).','err');
    if(pw!==pw2)return toast('Les mots de passe ne correspondent pas.','err');
    const r=await authRegister({firstName:fn,lastName:ln,email:em,password:pw});
    if(!r.ok)return toast(r.error,'err');
    toast('Compte créé avec succès !','ok');
    renderNavbar();afterAuth(r.user);
  };
});

function afterAuth(u){
  if(u.role==='client')Router.go('client-home');
  else if(u.role==='prestataire')Router.go('dashboard');
  else Router.go('role-select');
}

/* ══════════════════════════════════════════
   ROLE SELECT
══════════════════════════════════════════ */
Router.reg('role-select',()=>{
  document.getElementById('page-role-select').innerHTML=`
    <div class="role-wrap">
      <div style="text-align:center">
        <span class="label">Bienvenue</span>
        <h2 style="margin-top:10px;color:#fff">Comment souhaitez-vous utiliser CreativeLink ?</h2>
        <p style="color:var(--text2);margin-top:8px">Choisissez votre profil pour personnaliser votre expérience</p>
      </div>
      <div class="role-cards">
        <div class="role-card" id="rc-client">
          <span class="role-icon">🔍</span>
          <h3>Client</h3>
          <p>Recherchez des photographes, consultez leurs portfolios, faites des demandes de services et évaluez les prestataires.</p>
          <button class="btn btn-outline btn-full">Choisir ce profil</button>
        </div>
        <div class="role-card" id="rc-provider">
          <span class="role-icon">📷</span>
          <h3>Photographe</h3>
          <p>Publiez vos services, gérez votre portfolio, recevez des demandes clients et développez votre activité.</p>
          <button class="btn btn-gold btn-full">Choisir ce profil</button>
        </div>
      </div>
    </div>`;

  document.getElementById('rc-client').onclick=()=>{
    updateUser({role:'client'});renderNavbar();
    toast('Profil Client activé !','ok');Router.go('client-home');
  };
  document.getElementById('rc-provider').onclick=()=>{
    updateUser({role:'prestataire'});renderNavbar();
    toast('Profil Photographe activé !','ok');Router.go('dashboard');
  };
});
