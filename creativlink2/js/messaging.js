/* ══════════════════════════════════════════
   MESSAGERIE
══════════════════════════════════════════ */
let _activeConv=null;

Router.reg('messaging',({targetId}={})=>{
  const u=getUser();
  if(targetId&&targetId!==u.id){
    const ex=getMessages(u.id,targetId);
    if(!ex.length){
      const other=findUser(targetId);
      if(other)sendMsg(u.id,targetId,`Bonjour ${other.firstName}, je suis intéressé(e) par vos services !`);
    }
    _activeConv=targetId;
  }
  renderMsgPage();
});

function renderMsgPage(){
  const u=getUser();
  const convs=getConversations(u.id);

  const convListHTML=convs.length?convs.map(c=>{
    const other=findUser(c.otherId);
    if(!other)return'';
    const init=(other.firstName[0]+(other.lastName[0]||'')).toUpperCase();
    const last=c.messages[c.messages.length-1];
    const unread=c.messages.filter(m=>m.to===u.id&&!m.read).length;
    return`<div class="conv-item${_activeConv===c.otherId?' active':''}" data-id="${c.otherId}">
      <div class="avatar av-md">${other.mainPhoto?`<img src="${other.mainPhoto}" alt="">`:`<span>${init}</span>`}</div>
      <div class="conv-info">
        <div class="conv-name">${esc(other.firstName)} ${esc(other.lastName)}</div>
        <div class="conv-preview">${last?esc(last.text.substring(0,40))+(last.text.length>40?'...':''):'Démarrez la conversation'}</div>
      </div>
      <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px">
        <span class="conv-time">${last?fmtTime(last.at):''}</span>
        ${unread?`<span class="unread-dot"></span>`:''}
      </div>
    </div>`;
  }).join(''):`<div class="empty" style="padding:40px 20px"><span class="empty-icon">✉</span><h4>Aucune conversation</h4><p>Contactez un photographe depuis son profil</p></div>`;

  document.getElementById('page-messaging').innerHTML=`
    <div class="msg-layout">
      <div class="conv-list">
        <div class="conv-list-head">
          <span>Messages</span>
          <button class="btn btn-ghost btn-sm" id="msg-back">←</button>
        </div>
        ${convListHTML}
      </div>
      <div class="chat-wrap" id="chat-wrap">
        ${_activeConv?'':`<div class="chat-empty"><span class="chat-empty-icon">💬</span><p style="font-size:.88rem">Sélectionnez une conversation</p></div>`}
      </div>
    </div>`;

  document.getElementById('msg-back').onclick=()=>{
    _activeConv=null;
    const u2=getUser();
    if(u2.role==='client')Router.go('client-home');
    else Router.go('dashboard');
  };

  document.querySelectorAll('.conv-item').forEach(item=>{
    item.onclick=()=>{
      _activeConv=item.dataset.id;
      document.querySelectorAll('.conv-item').forEach(x=>x.classList.toggle('active',x.dataset.id===_activeConv));
      renderChat(_activeConv,'chat-wrap');
      renderNavbar();
    };
  });

  if(_activeConv)renderChat(_activeConv,'chat-wrap');
}

function renderChat(otherId,containerId){
  const u=getUser();
  const other=findUser(otherId);
  if(!other)return;
  markRead(otherId,u.id);

  const msgs=getMessages(u.id,otherId);
  const init=(other.firstName[0]+(other.lastName[0]||'')).toUpperCase();
  const container=document.getElementById(containerId);
  if(!container)return;

  const msgsHTML=msgs.length?msgs.map(m=>{
    const mine=m.from===u.id;
    return`<div class="msg-group ${mine?'mine':'theirs'}">
      ${!mine?`<div class="avatar av-sm">${other.mainPhoto?`<img src="${other.mainPhoto}" alt="">`:`<span>${init}</span>`}</div>`:''}
      <div class="msg-text"><div class="bubble">${esc(m.text)}</div><div class="msg-time">${fmtTime(m.at)}</div></div>
    </div>`;
  }).join(''):`<div class="chat-empty" style="flex:1"><span class="chat-empty-icon">👋</span><p style="font-size:.86rem">Démarrez la conversation</p></div>`;

  container.innerHTML=`
    <div class="chat-head">
      <div class="avatar av-md">${other.mainPhoto?`<img src="${other.mainPhoto}" alt="">`:`<span>${init}</span>`}</div>
      <div class="chat-head-info">
        <h4>${esc(other.firstName)} ${esc(other.lastName)}</h4>
        <p>${esc(other.specialty||'')}${other.city?' · '+esc(other.city):''}</p>
      </div>
      ${other.role==='prestataire'?`<button class="btn btn-outline btn-sm" style="margin-left:auto" id="ch-view">Voir profil</button>`:''}
    </div>
    <div class="chat-msgs" id="cmessages" style="flex:1;min-height:0;overflow-y:auto;padding:20px;display:flex;flex-direction:column;gap:12px">${msgsHTML}</div>
    <div class="chat-input-row">
      <textarea class="chat-ta" id="chat-ta" placeholder="Écrivez votre message..." rows="1"></textarea>
      <button class="btn btn-gold" id="ch-send" type="button">Envoyer ↑</button>
    </div>`;

  container.querySelector('#ch-view')?.addEventListener('click',()=>Router.go('provider-profile',{id:otherId}));

  const ta=container.querySelector('#chat-ta');
  ta.addEventListener('input',()=>{ta.style.height='auto';ta.style.height=Math.min(ta.scrollHeight,110)+'px'});

  const doSend=()=>{
    const txt=ta.value.trim();
    if(!txt)return;
    sendMsg(u.id,otherId,txt);
    ta.value='';ta.style.height='auto';
    renderChat(otherId,containerId);
    renderNavbar();
  };
  container.querySelector('#ch-send').onclick=doSend;
  ta.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();doSend()}};

  const cm=container.querySelector('#cmessages');
  if(cm)cm.scrollTop=cm.scrollHeight;
}
