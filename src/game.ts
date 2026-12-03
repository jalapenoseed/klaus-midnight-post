namespace MidnightPost {
  const byId=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
  const canvas=byId<HTMLCanvasElement>('field'),painter=new Post.Painter(canvas);
  const modal=byId<HTMLDialogElement>('modal'),content=byId('modalMain');
  const keySet=new Set<string>(),touch=new Map<number,number>();
  const symbols:Record<string,string[]>={
    sound:['......w....','.ww.ww..w.','.wwwww...w','.wwwww.w.w','.wwwww.w.w','.wwwww...w','.ww.ww..w.','......w....'],
    muted:['......w....','.ww.ww.....','.wwwww..r.r','.wwwww...r.','.wwwww..r.r','.wwwww.....','.ww.ww.....','......w....'],
    pause:['.www..www.','.www..www.','.www..www.','.www..www.','.www..www.','.www..www.','.www..www.','.www..www.'],
    help:['...www....','..w...w...','......w...','.....w....','....w.....','....w.....','..........','....w.....'],
    pin:['...yyyy...','..ywwwwy..','.ywwyywwy.','.ywy..ywy.','.ywwyywwy.','..ywwwwy..','...yyyy...','....yy....','....yy....'],
    camera:['...www....','..w...w...','wwwwwwwwww','w...ww...w','w..w..w..w','w...ww...w','wwwwwwwwww'],
    heart:['.rr.rr.','rwwrrrr','rwrcccr','rrccccc','.rcccc.','..rcc..','...r...'],
    cold:['.bb.bb.','b..b..b','b.....b','b.....b','.b...b.','..b.b..','...b...']
  };
  function icon(name:string){
    const rows=symbols[name],a=Ink.canvas(name==='heart'||name==='cold'?7:11,name==='heart'||name==='cold'?7:11),c=a.getContext('2d')!;
    const colors:Record<string,string>={w:'#e6e3cd',y:'#e7bd79',r:'#f8a18d',c:'#df686f',b:'#6d7788'};
    rows.forEach((row,y)=>Array.from(row).forEach((p,x)=>{if(colors[p]){c.fillStyle=colors[p];c.fillRect(x,y+(!['heart','cold'].includes(name)?1:0),1,1);}}));return a;
  }
  function bootArt(){
    document.querySelectorAll<HTMLElement>('[data-icon]').forEach(i=>i.replaceChildren(icon(i.dataset.icon!)));
    Ink.lettering(byId('titleArt'),'MIDNIGHT POST',4);
    const c=byId<HTMLCanvasElement>('crest').getContext('2d')!;
    Ink.poly(c,[[1,7],[19,9],[24,13],[20,16],[7,13]],'#e7b871');Ink.poly(c,[[4,15],[20,17],[20,21],[11,20]],'#cb855e');Ink.poly(c,[[11,22],[21,22],[24,26],[16,26]],'#c2705e');
    Ink.poly(c,[[17,9],[43,4],[47,7],[45,25],[19,30],[14,27]],'#0e172a');Ink.poly(c,[[18,10],[43,6],[44,8],[42,24],[18,28],[16,26]],'#dfac70');Ink.poly(c,[[19,10],[42,7],[32,19],[28,20]],'#ffdf99');Ink.poly(c,[[17,25],[26,16],[29,20],[33,20],[42,10],[42,23]],'#efc488');Ink.line(c,17,25,26,17,'#ad725c');Ink.line(c,34,17,41,22,'#b47d62');c.fillStyle='#dc7067';c.fillRect(28,17,5,4);c.fillStyle='#ffad84';c.fillRect(29,17,2,1);
    byId<HTMLCanvasElement>('portrait').getContext('2d')!.drawImage(WinterCast.portrait(),0,0);
    byId<HTMLCanvasElement>('envelopeIcon').getContext('2d')!.drawImage(WinterCast.postage('letter',.7),0,0);
    byId<HTMLCanvasElement>('stampIcon').getContext('2d')!.drawImage(WinterCast.postage('stamp',.7),0,0);
  }

  const prefKey='smeerensburg-racing-prefs-v2';
  let prefs:{level?:number;hard?:boolean;camera?:number;mode?:Controls.Mode;deliver?:string;muted?:boolean}={};
  try{prefs=JSON.parse(localStorage.getItem(prefKey)||'null')||{};
    if(!Object.keys(prefs).length){const old=JSON.parse(localStorage.getItem('smeerensburg-midnight-post-v1')||'{}')||{};prefs={level:old.level,camera:old.camera,muted:old.muted};}
  }catch{}
  const idx=(v:unknown,max:number)=>Number.isInteger(v)&&Number(v)>=0&&Number(v)<=max?Number(v):0;
  let challenge=Race.parse(location.hash),run=new Post.Run(challenge?.course??idx(prefs.level,2),challenge?.hard??prefs.hard===true);
  let muted=prefs.muted===true,selectedHard=run.hard,pendingWin=0,noticeUntil=0,modalKind='',prevHint='',clock=0,realTime=0,acc=0,splitUntil=0,splitLabel='';
  let rival:Race.Entry|undefined,personal:Race.Entry|undefined,ownResult:Race.Entry|undefined,isChallenge=false,staffOnly=false;
  let mode=Controls.initial(prefs.mode),mouseArmed=false,mouseX:number|null=null,mouseJump=false,suspended=false;
  let deliverCode=Controls.bindingName(prefs.deliver)?prefs.deliver!:'KeyE';
  const pad=new Controls.Pad();
  painter.view=idx(prefs.camera,1);
  const setText=(id:string,value:string)=>{const a=byId(id);if(a.textContent!==value)a.textContent=value;};
  function save(){try{localStorage.setItem(prefKey,JSON.stringify({level:run.level.n,hard:run.hard,camera:painter.view,mode,deliver:deliverCode,muted}));}catch{}}
  function notice(msg:string,duration=1.4){setText('notice',msg);byId('notice').classList.add('show');noticeUntil=realTime+duration;setText('sr',msg);}
  function connect(){
    const L=run.level;
    personal=Race.board(L.n,run.hard)[0];isChallenge=!!challenge&&challenge.course===L.n&&challenge.hard===run.hard;
    rival=isChallenge?challenge!.entry:!staffOnly&&personal?personal:Race.staff[L.n+(run.hard?3:0)];run.rival=Race.decode(rival?.ghost||'');ownResult=undefined;
    run.onHit=()=>notice('Clipped! +1.00 s');run.onFall=()=>notice('Back to checkpoint · +2.00 s',2);run.onBlock=()=>notice('Bonus stamp!',.75);
    run.onDelivery=s=>{
      const i=L.stops.indexOf(s),ms=run.splits[i];splitLabel=rival?'Split '+Race.delta(ms-rival.splits[i]):'Split '+Race.clock(ms);splitUntil=realTime+2.8;
      notice(s.kid+' · '+splitLabel,1.45);
    };
    run.onFinish=()=>{ownResult=Race.record(run);pendingWin=.36;};
    byId('progress').replaceChildren(...L.stops.map(()=>document.createElement('i')));
    byId('hearts').replaceChildren(...[0,1,2,3].map(()=>document.createElement('i')));
    setText('routeNo','COURSE 0'+(L.n+1)+' / 03');setText('routeName',L.name);setText('raceClass',run.hard?'EXPERT':'STANDARD');
    prevHint='';splitUntil=0;splitLabel='';painter.tracking=run.x;updateDash();
  }
  function updateDash(){
    const L=run.level,s=run.nearest(),ready=run.canSend(s);
    setText('raceTime',Race.clock(Math.round(run.elapsed*1000)));
    setText('pace',realTime<splitUntil?splitLabel:rival?(isChallenge?'Ghost ':rival===personal?'PB ':'Pace ')+Race.clock(rival.ms):'Set a time');
    setText('stampCount',String(run.stampCount).padStart(2,'0'));setText('deliveryCount',run.delivered+' / 5');
    setText('nextTitle',run.next?run.next.kid+'’s '+(run.next.high?'attic':'window'):'Finish gate');
    setText('nextNote',run.next?.note||'Cross the checkered line.');
    Array.from(byId('hearts').children).forEach((b,i)=>b.className=Math.abs(run.speed)>(i===3?218:22+i*60)?(i===3?'hot':'lit'):'');
    Array.from(byId('progress').children).forEach((d,i)=>d.className=L.stops[i].done?'done':L.stops[i]===run.next?'next':'');
    byId('railProgress').style.width=Ink.clamp(run.x/Post.finishX(L)*100,0,100).toFixed(1)+'%';
    let key='',label='';
    if(mode==='controller'&&pad.index<0){key='Pad';label=pad.status;}
    else if(mode==='mouse'&&!mouseArmed&&!run.finished){key='Click';label='Click the course, then point where to run';}
    else if(!run.active){key={keyboard:'→',mouse:'Mouse',controller:'Stick',touch:'▶'}[mode];label='Move to start the clock';}
    else if(!run.finished&&!run.flight){
      if(ready&&s){key={keyboard:Controls.bindingName(deliverCode),mouse:'Right click',controller:'RT / R2',touch:'Deliver'}[mode];label='Deliver to '+s.kid;}
      else if(s&&run.x>s.x+77){key='◀';label='Missed '+s.kid+'’s window';}
      else if(s?.high&&Math.abs(run.x-s.x)<85){key={keyboard:'Space',mouse:'Left click',controller:'A / ×',touch:'Jump'}[mode];label='Jump to the attic';}
      else if(!s){key='⚑';label='Sprint to the finish';}
    }
    if(key+label!==prevHint){prevHint=key+label;setText('hintKey',key);setText('hintText',label);byId('actionHint').classList.toggle('show',!!label);}
  }
  function wake(){WinterAudio.unlock();}
  function setMuted(value:boolean){muted=value;WinterAudio.mute(value);const b=byId('audio');b.querySelector('i')!.replaceChildren(icon(value?'muted':'sound'));b.querySelector('span')!.textContent=value?'Sound off':'Sound on';b.setAttribute('aria-label',value?'Enable sound':'Mute sound');b.setAttribute('aria-pressed',String(!value));}
  function view(n:number,sound=true){painter.view=n===1?1:0;document.querySelectorAll<HTMLButtonElement>('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.view)===n)));if(sound){wake();WinterAudio.play('click');save();canvas.focus({preventScroll:true});}}
  function clearInputs(){
    keySet.clear();touch.clear();mouseX=null;mouseArmed=false;mouseJump=false;pad.reset();
    if(run.jumpHeld)run.releaseJump();
    run.buffer=run.tossBuffer=0;
    document.querySelectorAll('.down').forEach(e=>e.classList.remove('down'));
  }
  function currentBindings():readonly Controls.Binding[]{
    return Controls.bindings[mode].map(([key,act])=>[mode==='keyboard'&&act==='Deliver'?Controls.bindingName(deliverCode):key,act] as const);
  }
  function selectMode(next:Controls.Mode,persist=true){
    clearInputs();mode=next;prevHint='';byId('cabinet').dataset.mode=mode;byId<HTMLSelectElement>('controlMode').value=mode;
    const bindings=currentBindings();
    byId('bindingLegend').replaceChildren(...bindings.map(([input,action])=>{
      const rebind=mode==='keyboard'&&action==='Deliver',item=document.createElement(rebind?'button':'span'),key=document.createElement('kbd');
      key.textContent=input;item.append(key,document.createTextNode(' '+action));
      if(rebind){item.className='binding-remap';item.title='Change delivery key';item.setAttribute('aria-label','Change delivery key, currently '+input);item.onclick=()=>page('bind');}
      return item;
    }));
    canvas.setAttribute('aria-label','Smeerensburg delivery game. '+bindings.map(([input,action])=>action+' with '+input).join('. '));
    if(persist){wake();save();canvas.focus({preventScroll:true});}
    updateDash();
  }
  function direction(){
    if(mode==='controller')return pad.direction;
    if(mode==='touch')return Ink.clamp(Array.from(touch.values()).reduce((a,b)=>a+b,0),-1,1);
    if(mode==='keyboard')return Number(keySet.has('ArrowRight')||keySet.has('KeyD'))-Number(keySet.has('ArrowLeft')||keySet.has('KeyA'));
    if(!mouseArmed||mouseX===null)return 0;
    const rect=canvas.getBoundingClientRect(),hero=painter.point(run.x,run.y,0);
    const offset=mouseX-(rect.left+hero.x*rect.width/canvas.width);
    return Math.abs(offset)>Math.max(14,rect.width*.025)?Math.sign(offset):0;
  }
  function closeDialog(){if(modal.open)modal.close();modalKind='';clearInputs();canvas.focus({preventScroll:true});}
  function action(id:string,fn:()=>void){byId(id).addEventListener('click',()=>{wake();WinterAudio.play('click');fn();});}
  function button(id:string,title:string,primary=false){return '<button id="'+id+'" class="'+(primary?'primary':'')+'">'+title+'</button>';}
  function newRoute(n:number,hard:boolean=run.hard,pace=false){
    staffOnly=pace;
    closeDialog();if(challenge&&(challenge.course!==n||challenge.hard!==hard)){challenge=null;try{history.replaceState(null,'',location.href.split('#')[0]);}catch{}}
    run=new Post.Run(n,hard);acc=0;clock=0;pendingWin=0;noticeUntil=0;byId('notice').classList.remove('show');connect();save();
  }
  const row=(label:string,value:string)=>'<div class="row"><span>'+label+'</span><strong>'+value+'</strong></div>';
  const klass=(hard:boolean)=>hard?'Expert':'Standard';
  function page(kind:string){
    clearInputs();modalKind=kind;const L=run.level,spec=Post.courses[L.n];
    let title='',desc='',body='',buttons='';
    if(kind==='courses'){
      title='Choose a course';desc='Five deliveries, then the checkered gate. Picking a course starts a fresh attempt.';
      body='<div class="mode-tabs">'+[false,true].map((h,i)=>'<button id="class'+i+'" aria-pressed="'+(selectedHard===h)+'">'+klass(h)+'</button>').join('')+'</div><p>'+(selectedHard?'Extra patrols, quicker enemies, and stacked crates.':'Full course, regular patrols, and room to learn the jumps.')+'</p>';
      body+=Post.names.map((name,i)=>{const best=Race.board(i,selectedHard)[0];return '<button class="course-pick" id="course'+i+'"><b>0'+(i+1)+' · '+name+'</b><strong>'+(best?Race.clock(best.ms):'Race')+'</strong><small>'+Post.courses[i].brief+'</small></button>';}).join('');
      buttons=button('go',run.finished?'Results':'Back to route');
    }else if(kind==='bind'){
      title='Choose your delivery key';desc='Press a letter, number, Shift, Enter, or punctuation key. Movement and menu shortcuts are reserved.';
      body=row('Current key',Controls.bindingName(deliverCode))+'<p id="bindMessage" tabindex="-1" aria-live="polite"></p>';
      buttons=button('bindBack','Cancel')+button('bindReset','Use E');
    }else if(kind==='help'){
      title='Race the midnight post';desc='Momentum builds while you run. Tap Jump for a low hop, hold for a full arc. Toss the post as you pass each window.';
      body=currentBindings().map(([input,action])=>row(action,input)).join('')+(mode==='mouse'?row('Stop','Point at Jesper or leave the course'):mode==='controller'?row('Pause / options','Start'):'')+row('Gold chevrons','Speed boost')+row('Jump on a mint spring','High vault')+row('Enemies','Bounce on top')+row('Ice / stamp blocks','Smash / bump below');
      buttons=button('go','Back to route',true)+(mode==='keyboard'?button('rebind','Change delivery key'):'');
    }else if(kind==='ledger'){
      title=L.name;desc=klass(run.hard)+' · '+spec.brief;
      body=L.stops.map((s,i)=>row(s.kid+' · '+(s.high?'attic':'window'),s.done?Race.clock(run.splits[i]):'—')).join('');
      body+='<div class="modal-sub">FASTEST ON THIS DEVICE</div>';
      const local=Race.board(L.n,run.hard);body+=local.length?local.map((e,i)=>row('#'+(i+1),Race.clock(e.ms))).join(''):'<p>Finish this course to set the first time.</p>';
      buttons=button('go','Back to route',true)+button('choose','Courses')+(!isChallenge?button('staff','Race pace ghost'):'');
    }else if(kind==='finish'&&ownResult){
      const e=ownResult,par=spec.par.map(x=>x*(run.hard?1.09:1)*1000),rank=e.ms<=par[0]?'Gold':e.ms<=par[1]?'Silver':e.ms<=par[2]?'Bronze':'Finisher';
      title=L.name;desc=klass(run.hard)+' · All five delivered';
      const newBest=!personal||e.ms<personal.ms;
      body='<div class="big-time">'+Race.clock(e.ms)+'</div><div class="race-result">'+rank+' postmark'+(newBest?' · Personal best':'')+'</div>';
      body+=rival?row(isChallenge?'Versus challenge':rival===personal?'Versus previous best':'Versus pace ghost',Race.delta(e.ms-rival.ms)+' s'):'';
      body+=row('Gold target',Race.clock(par[0]))+row('Penalties',e.knocks+' hits · '+e.falls+' falls')+'<div class="modal-sub">DELIVERY SPLITS</div>';
      body+=L.stops.map((s,i)=>row(s.kid,Race.clock(e.splits[i]))).join('');
      buttons=button('again','Race again',true)+button('advance',L.n===2?'First course':'Next course')+button('share','Share ghost')+button('choose','Courses');
    }else{
      title='Race paused';desc=run.active?'The race clock keeps running until the finish.':'The clock starts on your first move.';
      body=row(L.name,klass(run.hard))+row('Course time',Race.clock(run.elapsed*1000));
      buttons=button('go','Resume',true)+button('again','Retry')+button('choose','Courses')+button('how','How to play')+button('switchView',painter.view===0?'Use Iso view':'Use Side view');
    }
    content.innerHTML='<h2 id="dialogTitle">'+title+'</h2><p>'+desc+'</p><div class="sheet-list">'+body+'</div><div class="sheet-actions">'+buttons+'</div><div id="shareStatus" role="status"></div>';
    byId('close').style.visibility=kind==='finish'?'hidden':'visible';
    if(!modal.open)modal.showModal();if(kind==='finish')WinterAudio.play('finish');
    const bind=(id:string,f:()=>void)=>{if(document.getElementById(id))action(id,f);};
    bind('go',()=>run.finished?page('finish'):closeDialog());bind('how',()=>page('help'));bind('choose',()=>{selectedHard=run.hard;page('courses');});
    bind('rebind',()=>page('bind'));bind('bindBack',()=>page('help'));bind('bindReset',()=>setDelivery('KeyE'));
    bind('switchView',()=>{view(1-painter.view,false);save();closeDialog();});
    bind('again',()=>newRoute(L.n));bind('staff',()=>newRoute(L.n,run.hard,true));bind('advance',()=>newRoute((L.n+1)%3));bind('share',share);
    for(let i=0;i<2;i++)bind('class'+i,()=>{selectedHard=!!i;page('courses');});
    for(let i=0;i<3;i++)bind('course'+i,()=>newRoute(i,selectedHard));
    if(kind==='bind')byId('bindMessage').focus();else content.querySelector<HTMLButtonElement>('.primary')?.focus();
  }
  function setDelivery(code:string){
    deliverCode=code;selectMode('keyboard',false);save();closeDialog();notice('Deliver with '+Controls.bindingName(code),1.5);
  }
  async function share(){
    if(!ownResult)return;const url=Race.link(run.level.n,run.hard,ownResult),msg=run.level.name+' · '+klass(run.hard)+' · '+Race.clock(ownResult.ms);
    if(navigator.share)try{await navigator.share({title:'Midnight Post ghost race',text:msg,url});return;}catch(e){if(e instanceof Error&&e.name==='AbortError')return;}
    try{await navigator.clipboard.writeText(url);setText('shareStatus','Ghost challenge link copied.');}catch{
      const target=byId('shareStatus');target.textContent='Copy this ghost challenge link';const field=document.createElement('textarea');field.readOnly=true;field.value=url;field.setAttribute('aria-label','Ghost challenge link');target.appendChild(field);field.focus();field.select();
    }
  }
  function inputs(){
    action('audio',()=>{setMuted(!muted);save();canvas.focus({preventScroll:true});});action('retry',()=>newRoute(run.level.n));
    action('courses',()=>{selectedHard=run.hard;page('courses');});action('pause',()=>page(run.finished?'finish':'pause'));action('help',()=>page(run.finished?'finish':'help'));action('ledger',()=>page(run.finished?'finish':'ledger'));
    action('close',()=>run.finished?page('finish'):closeDialog());
    document.querySelectorAll<HTMLButtonElement>('[data-view]').forEach(b=>b.onclick=()=>view(+b.dataset.view!));
    modal.addEventListener('cancel',e=>{e.preventDefault();if(run.finished)page('finish');else closeDialog();});
    modal.addEventListener('click',e=>{if(e.target===modal){if(run.finished)page('finish');else closeDialog();}});
    const picker=byId<HTMLSelectElement>('controlMode');
    picker.onchange=()=>selectMode(Controls.initial(picker.value));
    const jumps=['ArrowUp','Space','KeyW','KeyZ'];
    window.addEventListener('keydown',e=>{
      if(mode!=='keyboard'||e.ctrlKey||e.metaKey||e.altKey||e.target instanceof HTMLTextAreaElement||e.target instanceof HTMLSelectElement)return;
      const k=e.code;
      if(modal.open&&modalKind==='bind'){
        if(k==='Tab'||(e.target instanceof HTMLButtonElement&&['Space','Enter'].includes(k)))return;
        e.preventDefault();if(e.repeat)return;
        if(k==='Escape'){page('help');return;}
        if(Controls.bindingName(k)){setDelivery(k);return;}
        setText('bindMessage','That key is reserved. Try another key.');return;
      }
      if(k==='KeyR'&&!e.repeat){e.preventDefault();wake();newRoute(run.level.n);return;}
      if(modal.open){if(k==='KeyL'&&modalKind==='ledger'){e.preventDefault();closeDialog();}return;}
      if(e.target instanceof HTMLButtonElement&&['Space','Enter'].includes(k))return;
      if(!['ArrowLeft','ArrowRight',...jumps,'KeyD','KeyA',deliverCode,'KeyL','Escape','KeyP','KeyH','KeyM'].includes(k))return;
      e.preventDefault();if(e.repeat)return;wake();keySet.add(k);
      if(jumps.includes(k))run.jump();if(k===deliverCode)run.send();
      if(k==='KeyM'){setMuted(!muted);save();}if(k==='KeyP'||k==='Escape')page(run.finished?'finish':'pause');if(k==='KeyH')page('help');if(k==='KeyL')page('ledger');
    });
    window.addEventListener('keyup',e=>{if(mode!=='keyboard'||!keySet.delete(e.code))return;if(jumps.includes(e.code)&&!jumps.some(j=>keySet.has(j)))run.releaseJump();});
    document.querySelectorAll<HTMLButtonElement>('.touchbar button').forEach(b=>{
      b.onpointerdown=e=>{if(mode!=='touch'||modal.open||!['touch','pen'].includes(e.pointerType))return;e.preventDefault();wake();b.setPointerCapture(e.pointerId);b.classList.add('down');if(b.dataset.hold)touch.set(e.pointerId,+b.dataset.hold);else if(b.id==='touchJump')run.jump();else run.send();};
      const release=(e:PointerEvent)=>{if(b.classList.contains('down')&&b.id==='touchJump')run.releaseJump();touch.delete(e.pointerId);b.classList.remove('down');};
      b.onpointerup=release;b.onpointercancel=release;b.onlostpointercapture=release;
    });
    let pointerKind='mouse';
    canvas.addEventListener('pointerdown',e=>{
      pointerKind=e.pointerType;
      if(e.pointerType!=='mouse'&&mode==='mouse')e.preventDefault();
      wake();canvas.focus({preventScroll:true});
    });
    canvas.onpointermove=e=>{pointerKind=e.pointerType;if(mode==='mouse'&&e.pointerType==='mouse'&&mouseArmed&&!modal.open)mouseX=e.clientX;};
    canvas.onpointerleave=()=>{mouseX=null;};
    canvas.onmousedown=e=>{
      if(mode!=='mouse'||pointerKind!=='mouse'||modal.open||run.finished||e.button>2||e.button===1)return;
      e.preventDefault();wake();canvas.focus({preventScroll:true});mouseX=e.clientX;
      if(!mouseArmed){mouseArmed=true;return;}
      if(e.button===0&&!mouseJump){mouseJump=true;run.jump();}
      if(e.button===2)run.send();
    };
    window.addEventListener('mouseup',e=>{if(mode==='mouse'&&e.button===0&&mouseJump){mouseJump=false;run.releaseJump();}});
    canvas.oncontextmenu=e=>{if(mode==='mouse')e.preventDefault();};
    canvas.ondblclick=e=>{if(mode==='mouse')e.preventDefault();};
    window.addEventListener('blur',()=>{suspended=true;clearInputs();});window.addEventListener('focus',()=>{suspended=false;});
    document.addEventListener('visibilitychange',()=>{if(document.hidden){clearInputs();if(run.active&&!modal.open&&!run.finished)page('pause');WinterAudio.tick(0,false);}});
    window.addEventListener('hashchange',()=>{const c=Race.parse(location.hash);if(c){challenge=c;newRoute(c.course,c.hard);}});
  }
  function gamepadAction(action:string){
    if(action==='disconnect'){
      clearInputs();if(run.active&&!modal.open&&!run.finished){page('pause');notice('Controller disconnected');}
      return;
    }
    if(modal.open){
      if(action==='back'){if(!run.finished)closeDialog();else if(modalKind!=='finish')page('finish');return;}
      const options=Array.from(content.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'));
      if(!options.length)return;
      const at=options.indexOf(document.activeElement as HTMLButtonElement);
      if(action==='confirm'){(options[at]||options[0]).click();return;}
      if(action==='next'||action==='previous'){const index=at<0?(action==='next'?0:options.length-1):(at+(action==='next'?1:-1)+options.length)%options.length;options[index].focus();}
      return;
    }
    switch(action){
      case 'jump': wake();run.jump();break;
      case 'release':run.releaseJump();break;
      case 'deliver':wake();run.send();break;
      case 'retry':newRoute(run.level.n);break;
      case 'pause':page(run.finished?'finish':'pause');break;
    }
  }
  bootArt();connect();selectMode(mode,false);view(painter.view,false);setMuted(muted);inputs();
  let last=performance.now();
  function frame(now:number){
    const wall=Math.max(0,(now-last)/1000),dt=Math.min(.075,wall);last=now;realTime+=wall;
    if(mode==='controller'&&!suspended&&!document.hidden)pad.poll(realTime,modal.open,gamepadAction);
    if(!modal.open){
      clock+=dt;run.wait(wall-dt);acc+=dt;
      const dir=suspended?0:direction();
      while(acc>=1/120){run.step(1/120,dir);acc-=1/120;}
      if(pendingWin>0){pendingWin-=dt;if(pendingWin<=0){pendingWin=0;page('finish');}}
    }else {run.wait(wall);acc=0;}
    painter.draw(run,dt,clock);updateDash();if(realTime>=noticeUntil)byId('notice').classList.remove('show');
    WinterAudio.tick(dt,!modal.open&&run.active&&!document.hidden);requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
