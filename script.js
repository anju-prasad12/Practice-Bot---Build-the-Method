(function(){
  var KEY='practice-bot-build-method-v1';
  var $=function(s){return document.querySelector(s);};
  var $$=function(s){return [].slice.call(document.querySelectorAll(s));};

  var steps=[
    {k:'s1',label:'Task card',
      reply:function(a){return 'Good — "'+a+'" sounds like a strong fit, as long as it happens often and you can check the result against a standard. Keep it in mind as we build the rest of your method.';}},
    {k:'s2',label:'Manual baseline',
      reply:function(a){return 'Noted: "'+a+'". That is your manual baseline — the thing you will compare every AI output against. Save this note; you will need it to prove the method actually helps.';}},
    {k:'s3',label:'Instruction set',
      reply:function(a){return 'Got it — "'+a+'". A method needs the same instructions every time, so keep this sentence exactly as you wrote it. We will add rules and a stop condition to it later.';}},
    {k:'s4',label:'Reference pack',
      reply:function(a){return '"'+a+'" — good, as long as it is approved and has no private data in it. Remember: a weak reference pack means a weak output, however good the instructions are.';}},
    {k:'s5',label:'Checkpoint',
      reply:function(a){return 'You said: "'+a+'". Put a person\'s check right there — not only at the very end, and not at every single step either.';}},
    {k:'s6',label:'Output record',
      reply:function(a){return '"'+a+'" — perfect. An output record is what lets someone else trust your method without redoing your work.';}},
    {k:'s7',label:'Version history',
      reply:function(a){return 'Saved as "'+a+'". Every time you change the method, bump the version number and keep the old one — that is how you prove it is actually improving.';}}
  ];

  var data={};
  try{data=JSON.parse(localStorage.getItem(KEY))||{};}catch(e){data={};}
  var saveTimer;
  function save(){
    try{localStorage.setItem(KEY,JSON.stringify(data));}catch(e){}
  }

  function botAvatarSVG(){
    return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>';
  }
  function esc(s){
    var d=document.createElement('div');d.textContent=s;return d.innerHTML;
  }

  function renderAnswered(step){
    var chat=$('#chat'+step.num),input=$('#in'+step.num),btn=document.querySelector('.send[data-step="'+step.num+'"]');
    var userMsg=document.createElement('div');
    userMsg.className='msg user';
    userMsg.innerHTML='<span class="avatar"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg></span><div class="bubble">'+esc(data[step.k])+'</div>';
    var botMsg=document.createElement('div');
    botMsg.className='msg bot';
    botMsg.innerHTML='<span class="avatar">'+botAvatarSVG()+'</span><div class="bubble">'+esc(step.reply(data[step.k]))+'</div>';
    chat.appendChild(userMsg);
    chat.appendChild(botMsg);
    if(input){input.value=data[step.k];input.disabled=true;}
    if(btn){btn.disabled=true;}
    var note=document.createElement('p');
    note.className='sent-note';
    note.innerHTML='<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>Saved on this device';
    var hint=chat.parentNode.querySelector('.chat-hint');
    if(hint)hint.parentNode.insertBefore(note,hint);
  }

  steps.forEach(function(s,i){s.num=i+1;});

  function wireStep(s){
    var input=$('#in'+s.num),btn=document.querySelector('.send[data-step="'+s.num+'"]'),chat=$('#chat'+s.num);
    if(!input||!btn||!chat)return;
    if(data[s.k]){
      renderAnswered(s);
      updateNextGate(s.num,true);
      return;
    }
    updateNextGate(s.num,false);
    function send(){
      var v=input.value.trim();
      if(!v)return;
      input.disabled=true;btn.disabled=true;
      var userMsg=document.createElement('div');
      userMsg.className='msg user';
      userMsg.innerHTML='<span class="avatar"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg></span><div class="bubble">'+esc(v)+'</div>';
      chat.appendChild(userMsg);
      var typing=document.createElement('div');
      typing.className='msg bot typing';
      typing.innerHTML='<span class="avatar">'+botAvatarSVG()+'</span><div class="bubble"><span></span><span></span><span></span></div>';
      chat.appendChild(typing);
      window.scrollTo(0,document.body.scrollHeight);
      setTimeout(function(){
        typing.remove();
        var botMsg=document.createElement('div');
        botMsg.className='msg bot';
        botMsg.innerHTML='<span class="avatar">'+botAvatarSVG()+'</span><div class="bubble">'+esc(s.reply(v))+'</div>';
        chat.appendChild(botMsg);
        data[s.k]=v;save();
        var note=document.createElement('p');
        note.className='sent-note';
        note.innerHTML='<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>Saved on this device';
        var hint=chat.parentNode.querySelector('.chat-hint');
        if(hint)hint.parentNode.insertBefore(note,hint);
        updateNextGate(s.num,true);
      },650);
    }
    btn.addEventListener('click',send);
    input.addEventListener('keydown',function(ev){
      if(ev.key==='Enter'){ev.preventDefault();send();}
    });
  }

  var nextGates={};
  function updateNextGate(num,ok){nextGates[num]=ok;refreshNextState();}

  /* ---- slide deck: cover + Back / Next paging ---- */
  var cover=$('#cover'),deck=$('#deck'),deckFoot=$('#deckFoot');
  var pages=$$('#deck > .page');
  var backBtn=$('#backBtn'),nextBtn=$('#nextBtn'),deckCount=$('#deckCount'),deckFill=$('#deckFill');
  var progressFill=$('#progressFill');
  var cur=0;

  function refreshNextState(){
    var page=pages[cur];
    if(!page)return;
    var step=page.getAttribute('data-step');
    if(step&&nextGates[step]===false){
      nextBtn.disabled=true;
    }else{
      nextBtn.disabled=false;
    }
  }

  steps.forEach(wireStep);

  /* ---- recap ---- */
  function buildRecap(){
    var list=$('#recapList');if(!list)return;
    list.innerHTML='';
    var colors=['royal','teal','violet','pink','gold','green','blue'];
    steps.forEach(function(s,i){
      var li=document.createElement('li');
      var v=data[s.k]||'Not answered yet';
      li.innerHTML='<span class="badge" style="--rc:var(--'+colors[i]+')">'+s.num+'</span><div><b>'+esc(s.label)+'</b>'+esc(v)+'</div>';
      list.appendChild(li);
    });
    var evList=$('#evList'),n=0;
    evList.innerHTML='';
    steps.forEach(function(s){
      var ok=!!data[s.k];if(ok)n++;
      var li=document.createElement('li');
      li.innerHTML='<span class="st'+(ok?' done':'')+'">'+(ok?'Done':'To do')+'</span><span>'+esc(s.label)+'</span>';
      evList.appendChild(li);
    });
    var tl=$('#evTally');
    if(n===steps.length){tl.textContent='All 7 parts answered. Your method is ready to write up.';tl.className='tally ok';}
    else{tl.textContent=n+' of 7 answered';tl.className='tally';}
  }

  $('#printBtn').addEventListener('click',function(){window.print();});
  $('#clearBtn').addEventListener('click',function(){
    if(!confirm('Clear everything you told the coach?'))return;
    try{localStorage.removeItem(KEY);}catch(e){}
    location.reload();
  });

  function showPage(i){
    cur=Math.max(0,Math.min(pages.length-1,i));
    pages.forEach(function(p,idx){p.hidden=idx!==cur;});
    backBtn.disabled=cur===0;
    var last=cur===pages.length-1;
    nextBtn.hidden=last;
    deckCount.textContent=(cur+1)+' / '+pages.length;
    var pct=(cur+1)/pages.length*100;
    deckFill.style.width=pct+'%';
    if(progressFill)progressFill.style.width=pct+'%';
    if(last)buildRecap();
    refreshNextState();
    window.scrollTo(0,0);
  }

  function openDeck(i){
    cover.hidden=true;deck.hidden=false;deckFoot.hidden=false;
    showPage(i);
  }

  $('#startBtn').addEventListener('click',function(){openDeck(0);});
  backBtn.addEventListener('click',function(){showPage(cur-1);});
  nextBtn.addEventListener('click',function(){if(!nextBtn.disabled)showPage(cur+1);});

  var restartBtn=$('#restartBtn');
  if(restartBtn)restartBtn.addEventListener('click',function(){
    deck.hidden=true;deckFoot.hidden=true;cover.hidden=false;window.scrollTo(0,0);
  });

  document.addEventListener('keydown',function(ev){
    if(deck.hidden)return;
    if(document.activeElement&&(document.activeElement.tagName==='INPUT'||document.activeElement.tagName==='TEXTAREA'))return;
    if(ev.key==='ArrowRight'&&!nextBtn.hidden&&!nextBtn.disabled)showPage(cur+1);
    if(ev.key==='ArrowLeft'&&!backBtn.disabled)showPage(cur-1);
  });
})();
