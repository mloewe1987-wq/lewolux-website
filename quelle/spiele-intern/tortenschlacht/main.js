/* Tortenschlacht durch die Zeit – Lewolux Kids */
'use strict';
const $=s=>document.querySelector(s);
const stage=$('#stage'),ui=$('#ui'),cv=$('#cv'),ctx=cv.getContext('2d');
const rnd=(a,b)=>a+Math.random()*(b-a),ri=(a,b)=>Math.floor(rnd(a,b+1)),pick=a=>a[Math.floor(Math.random()*a.length)],clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function mk(tag,cls,par,st){const e=document.createElement(tag);if(cls)e.className=cls;if(st)Object.assign(e.style,st);if(par)par.appendChild(e);return e}
/* ---------- Bühne skalieren ---------- */
let SC=1,OX=0,OY=0;
function fit(){const w=innerWidth,h=innerHeight;SC=Math.min(w/1920,h/1080);OX=(w-1920*SC)/2;OY=(h-1080*SC)/2;stage.style.transform=`translate(${OX}px,${OY}px) scale(${SC})`}
addEventListener('resize',fit);fit();
const toStage=e=>({x:(e.clientX-OX)/SC,y:(e.clientY-OY)/SC});
/* ---------- Speicherstand ---------- */
const KEY='tortenschlacht1';
const DEF={av:null,maxAge:0,lv:{},stars:0,bon:0,upg:{keks:0,burg:0,u0:0,u1:0,u1b:0,u2:0,spez:0},owned:{},outfit:{hat:null,brille:null,hals:null},st:{},ach:{},album:{},prestige:0,sound:1,intro:0,lastDate:null,streak:0,giftDay:null,tasks:null,wheelDay:null,curAge:0,tut:0};
let S;try{S=Object.assign({},DEF,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){S=Object.assign({},DEF)}
for(const k in DEF){const d=DEF[k];if(d&&typeof d==='object'&&!Array.isArray(d)){if(!S[k]||typeof S[k]!=='object')S[k]=JSON.parse(JSON.stringify(d));else for(const kk in d)if(!(kk in S[k]))S[k][kk]=d[kk]}else if(typeof d==='number'){S[k]=Number(S[k]);if(!isFinite(S[k]))S[k]=d}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
function stat(k,n=1){S.st[k]=(S.st[k]||0)+n;if(S.tasks&&S.tasks.day===today())S.tasks.list.forEach(t=>{if(t.st===k)t.have=Math.min(t.n,(t.have||0)+n)});checkAch()}
/* ---------- Bilder ---------- */
const IMG={};
function img(n){if(!IMG[n]){const i=new Image();i.src='img/'+n+'.webp';IMG[n]=i}return IMG[n]}
const ok=i=>i&&i.complete&&i.naturalWidth>0;
/* ---------- Ton ---------- */
let AC=null;const BUF={};
const SFX=['splat1','splat2','wurf','kicher1','kicher2','kicher3','wkicher1','wkicher2','jubel','burg','stern','keks','plopp','zeit','konfetti','boss','sieg','verloren','rad','geschenk','neu','boing','tipp','bonk','schritt'];
function initAudio(){if(AC)return;try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return}
 SFX.forEach(n=>fetch('sfx/'+n+'.mp3').then(r=>r.ok?r.arrayBuffer():null).then(b=>b&&AC.decodeAudioData(b,d=>BUF[n]=d,()=>{})).catch(()=>{}));hookMusic()}
const SACT={};
function sfx(n,vol=1,rate=1){if(!S.sound||!AC)return;if(AC.state==='suspended')AC.resume();const b=BUF[n];if(!b)return;SACT[n]=SACT[n]||0;if(SACT[n]>=3)return;SACT[n]++;
 const s=AC.createBufferSource();s.buffer=b;s.playbackRate.value=rate;const g=AC.createGain();g.gain.value=vol;s.connect(g).connect(AC.destination);s.onended=()=>SACT[n]--;s.start()}
const MUS={menu:new Audio('sfx/musik_menu.mp3'),kampf:new Audio('sfx/musik_kampf.mp3'),boss:new Audio('sfx/musik_boss.mp3')};
const MV={menu:.35,kampf:.3,boss:.32};
Object.values(MUS).forEach(a=>{a.loop=true;a.preload='none';a._v=0;a.volume=0});
function setV(a,v){a._v=v;if(a._g)a._g.gain.value=v;else a.volume=Math.max(0,Math.min(1,v))}
function hookMusic(){if(!AC||!AC.createMediaElementSource)return;Object.values(MUS).forEach(a=>{if(a._g)return;try{const s=AC.createMediaElementSource(a),g=AC.createGain();g.gain.value=a._v||0;s.connect(g).connect(AC.destination);a._g=g;a.volume=1}catch(e){}})}
let curMus=null,duck=false;
function fadeTo(a,v,ms=600){clearInterval(a._f);const st=a._v||0,t0=performance.now();a._f=setInterval(()=>{const k=Math.min(1,(performance.now()-t0)/ms);setV(a,st+(v-st)*k);if(k>=1){clearInterval(a._f);if(v===0)a.pause()}},40)}
function music(n){const a=MUS[n];if(curMus===a)return;if(curMus)fadeTo(curMus,0);curMus=a;if(!a||!S.sound)return;const p=a.play();if(p&&p.catch)p.catch(()=>{});fadeTo(a,duck?MV[n]*.4:MV[n])}
function musVol(){if(curMus&&S.sound){const n=Object.keys(MUS).find(k=>MUS[k]===curMus);fadeTo(curMus,duck?MV[n]*.4:MV[n],300)}}
document.addEventListener('visibilitychange',()=>{const all=[vA,...Object.values(MUS)];if(document.hidden){window._bg=all.filter(a=>!a.paused);window._bg.forEach(a=>a.pause());AC&&AC.suspend()}else{if(AC&&S.sound)AC.resume();(window._bg||[]).forEach(a=>{const p=a.play();p&&p.catch&&p.catch(()=>{})})}});
/* ---------- Sprecherin Pia ---------- */
const vA=new Audio();const sayEl=$('#say'),pia=$('#pia');let vTok=0,sayRes=null,GEN=0;
function say(key,o={}){const t=VTXT[key]||'';const prev=sayRes;sayRes=null;vTok++;const tok=vTok,g=GEN;
 sayEl.textContent=t;sayEl.classList.toggle('on',!!t);pia.classList.add('talk');
 const P=new Promise(res0=>{const res=()=>{if(sayRes===res)sayRes=null;if(g===GEN)res0()};sayRes=res;
  const end=()=>{if(tok!==vTok)return;pia.classList.remove('talk');duck=false;musVol();setTimeout(()=>{if(tok===vTok)sayEl.classList.remove('on')},1300);res()};
  if(!S.sound){setTimeout(end,700+t.length*45);return}
  vA.onended=end;vA.onerror=()=>setTimeout(end,600+t.length*40);vA.src='voice/'+key+'.mp3';duck=true;musVol();const p=vA.play();if(p&&p.catch)p.catch(()=>setTimeout(end,600+t.length*40))});
 if(prev)P.then(prev);return P}
new MutationObserver(()=>pia.classList.toggle('on',sayEl.classList.contains('on'))).observe(sayEl,{attributes:true,attributeFilter:['class']});
function stopSay(){if(sayRes){const r=sayRes;sayRes=null;r()}vTok++;try{vA.pause()}catch(e){}pia.classList.remove('talk');sayEl.classList.remove('on');duck=false;musVol()}
function toast(icon,txt){const t=$('#toast');t.innerHTML=(icon?'<img src="img/'+icon+'.webp">':'')+'<span>'+txt+'</span>';t.classList.add('on');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('on'),2200)}
/* ---------- Datum / Tägliches ---------- */
function today(){const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()}
function checkDaily(){const t=today();const y=new Date();y.setDate(y.getDate()-1);const yk=y.getFullYear()+'-'+(y.getMonth()+1)+'-'+y.getDate();
 if(S.lastDate!==t){S.streak=S.lastDate===yk?S.streak+1:1;S.lastDate=t;S.st.streak=Math.max(S.st.streak||0,S.streak);save()}
 if(!S.tasks||S.tasks.day!==t){const pool=TASKS.slice().sort(()=>Math.random()-.5).slice(0,3);S.tasks={day:t,list:pool.map(p=>({id:p.id,txt:p.txt,icon:p.icon,st:p.st,n:pick(p.n),have:0,got:false}))};save()}}
/* ---------- Fortschritt ---------- */
const lvKey=(a,l)=>a+'_'+l;
function levelUnlocked(a,l){if(a>S.maxAge)return false;if(l===0)return a===0||S.lv[lvKey(a-1,LEVELS_PER_AGE-1)]>0;return S.lv[lvKey(a,l-1)]>0}
function levelsDone(){let n=0;for(const k in S.lv)if(S.lv[k]>0)n++;return n}
const UPG=[
 {id:'keks',name:'Keks-Ofen',icon:'ui_keks',txt:'Mehr Kekse pro Sekunde',base:12},
 {id:'burg',name:'Burg-Schutz',icon:'ui_burg',txt:'Deine Burg hält mehr aus',base:10},
 {id:'u0',name:'Kissen-Kraft',icon:'ui_kissen',txt:'Vordere Figuren stärker',base:14},
 {id:'u1',name:'Wurf-Kraft',icon:'ui_wurf',txt:'Werfer stärker',base:16},
 {id:'u2',name:'Reiter-Kraft',icon:'ui_reiter',txt:'Reiter stärker',base:22},
 {id:'spez',name:'Spezial-Kraft',icon:'ui_spezial',txt:'Spezial-Knopf stärker und schneller',base:25}
];
const upgCost=(u,l)=>Math.round(u.base*Math.pow(1.3,l)*(1+S.prestige*.5));
const UMAX=40;
const goldF=()=>1+S.prestige*.15;
/* ---------- Erfolge ---------- */
function checkAch(){let neu=false;S.st.items=Object.keys(S.owned).length;S.st.levelsDone=levelsDone();S.st.maxage=S.maxAge;S.st.prestige=S.prestige;
 for(const a of ACH){if(!S.ach[a.id]&&(S.st[a.st]||0)>=a.n){S.ach[a.id]=1;neu=true;const it=ITEMS.find(i=>i.ach===a.id);if(it&&!S.owned[it.id]){S.owned[it.id]=1}}}
 if(neu){save();if(window.scene!=='battle'){toast('ui_pokal','Neuer Erfolg!');sfx('neu')}else pendingAch=true}}
let pendingAch=false;
const achOpen=()=>ACH.filter(a=>S.ach[a.id]===1).length;
/* ---------- Avatar mit Kleidung zeichnen ---------- */
function drawAvatar(c,x,y,h,av,outfit,opt={}){/* x = Mitte, y = Fußpunkt */
 const A=AV[av];const base=img(A.img);if(!ok(base))return;const s=h/A.h;const w=A.w*s;
 const ox=x-w/2,oy=y-h;
 c.save();if(opt.rot){c.translate(x,y);c.rotate(opt.rot);c.translate(-x,-y)}
 if(opt.sq){c.translate(x,y);c.scale(1+opt.sq,1-opt.sq);c.translate(-x,-y)}
 const order=['hals','brille','hat'];
 for(const slot of order){const id=outfit&&outfit[slot];if(!id||!BEHIND[id])continue;const F=placeItem(av,id);const im=img('i_'+id);if(F&&ok(im))c.drawImage(im,ox+F.x*s,oy+F.y*s,F.w*s,F.h*s)}
 c.drawImage(base,ox,oy,w,h);
 for(const slot of order){const id=outfit&&outfit[slot];if(!id||BEHIND[id])continue;const F=placeItem(av,id);if(!F)continue;const im=img('i_'+id);if(!ok(im))continue;
  c.drawImage(im,ox+F.x*s,oy+F.y*s,F.w*s,F.h*s)}
 c.restore()}
/* ---------- Szenen ---------- */
window.scene='';let loopOn=false;
function clearUI(){ui.innerHTML='';document.querySelectorAll('.panel').forEach(p=>p.remove())}
async function go(fn,...args){GEN++;stopSay();const f=$('#fade');f.style.opacity=1;await new Promise(r=>setTimeout(r,420));battle=null;stage.classList.remove('kampf');clearUI();fn(...args);f.style.opacity=0}
/* Hintergrund-Zeichner für Menüs */
let menuBg=null,menuDraw=null;
function frame(t){requestAnimationFrame(frame);const now=performance.now();const dt=Math.min(.05,(now-(frame.l||now))/1000);frame.l=now;
 {const k=battle?battle.A.id+'_bg':menuBg;if(k&&k!==frame.bk){frame.bk=k;document.getElementById('bgb').style.backgroundImage='url(img/'+k+'.webp)'}}
 if(battle)battleStep(dt);else{ctx.clearRect(0,0,1920,1080);if(menuBg&&ok(img(menuBg)))ctx.drawImage(img(menuBg),0,0,1920,1080);menuDraw&&menuDraw(ctx,now/1000,dt)}}
requestAnimationFrame(frame);
/* ---------- Titel ---------- */
function titleScreen(){window.scene='title';menuBg='dino_bg';music('menu');
 menuDraw=(c,t)=>{c.fillStyle='rgba(43,29,63,.25)';c.fillRect(0,0,1920,1080);
  const bob=Math.sin(t*3)*8;drawUnitImg(c,'dino_k3',560,930+bob*.2,330,false,Math.sin(t*3)*.03);drawUnitImg(c,'dino_w2',1400,930,250,false,Math.sin(t*3+1)*.04);
  if(S.av)drawAvatar(c,960,960,300,S.av,S.outfit)};
 const t=mk('div','',ui,{position:'absolute',left:0,right:0,top:90,textAlign:'center'});
 t.innerHTML='<div style="font-size:120px;color:#fff;text-shadow:0 8px 0 #c2410c,0 14px 24px rgba(0,0,0,.35);line-height:1">Tortenschlacht</div><div style="font-size:64px;color:#fff5c2;text-shadow:0 5px 0 #8a3b12">durch die Zeit</div>';
 const p=mk('button','big pulse',ui,{left:'760px',top:'560px',width:'400px'});p.textContent='▶ Spielen';
 p.onclick=()=>{initAudio();music('menu');unlockVoice();sfx('tipp');if(!S.av)go(avatarScreen);else go(mapScreen)};
 if(S.prestige){const g=mk('div','pill',ui,{right:'40px',top:'40px'});g.innerHTML='🌟 Zeitreise '+(S.prestige+1)}}
function unlockVoice(){try{vA.src='voice/start.mp3';vA.volume=0;const p=vA.play();p&&p.then&&p.then(()=>{vA.pause();vA.volume=1}).catch(()=>{vA.volume=1})}catch(e){}}
/* ---------- Avatar wählen ---------- */
function avatarScreen(){window.scene='avatar';menuBg='hof_bg';
 const sel=S.av;menuDraw=(c,t)=>{c.fillStyle='rgba(255,248,232,.55)';c.fillRect(0,0,1920,1080);
  ['junge','maedchen'].forEach((a,i)=>{const x=640+i*640,b=Math.sin(t*3+i)*6;c.fillStyle=S.av===a?'rgba(127,220,90,.45)':'rgba(255,255,255,.6)';c.beginPath();c.ellipse(x,900,230,50,0,0,7);c.fill();drawAvatar(c,x,900+b*.3,560,a,S.av===a?S.outfit:{})})};
 const h=mk('div','',ui,{position:'absolute',left:0,right:0,top:50,textAlign:'center',fontSize:'72px',color:'#7a4a1c'});h.textContent='Wer bist du?';
 ['junge','maedchen'].forEach((a,i)=>{const b=mk('button','',ui,{position:'absolute',left:(640+i*640-220)+'px',top:'300px',width:'440px',height:'640px',background:'transparent'});b.onclick=()=>{sfx('plopp');S.av=a;save();setTimeout(()=>{if(!S.intro)go(introScreen);else go(mapScreen)},500)}});
 if(!S.intro)say('intro2')}
async function introScreen(){window.scene='intro';menuBg='dino_bg';menuDraw=(c,t)=>{drawAvatar(c,700,960,420,S.av,S.outfit,{rot:Math.sin(t*4)*.03});drawUnitImg(c,'dino_w1',1250,950,300,false,Math.sin(t*4)*.05)};
 const g=GEN;await say('intro1');if(g!==GEN)return;S.intro=1;save();go(battleStart,0,0)}
/* ---------- Karte ---------- */
const STONES=[[300,780],[560,660],[830,780],[1100,660],[1370,780],[1650,640]];
function mapScreen(){window.scene='map';checkDaily();music('menu');S.curAge=Math.min(S.curAge,S.maxAge);const a=S.curAge,A=AGES[a];menuBg=A.id+'_bg';
 menuDraw=(c,t)=>{c.fillStyle='rgba(0,0,0,.12)';c.fillRect(0,0,1920,1080);
  c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=16;c.setLineDash([2,34]);c.lineCap='round';c.beginPath();STONES.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();c.setLineDash([]);
  drawAvatar(c,150,1060,330,S.av,S.outfit,{rot:Math.sin(t*2.5)*.025})};
 /* Kopfzeile */
 const ban=mk('div','pill',ui,{left:'50%',top:'30px',transform:'translateX(-50%)',fontSize:'52px',padding:'0 40px'});ban.innerHTML=`<span style="color:${A.col};text-shadow:0 3px 0 rgba(0,0,0,.25)">${a+1}.</span> ${A.name}`;
 hudCurrency();
 if(a>0){const l=mk('button','rb',ui,{left:'40px',top:'420px'});l.textContent='◀';l.onclick=()=>{sfx('tipp');S.curAge--;save();go(mapScreen)}}
 if(a<S.maxAge){const r=mk('button','rb',ui,{right:'40px',top:'420px'});r.textContent='▶';r.onclick=()=>{sfx('tipp');S.curAge++;save();go(mapScreen)}}
 STONES.forEach(([x,y],l)=>{const boss=l===LEVELS_PER_AGE-1,un=levelUnlocked(a,l),st=S.lv[lvKey(a,l)]||0;const sz=boss?190:150;
  const b=mk('button','',ui,{position:'absolute',left:(x-sz/2)+'px',top:(y-sz/2)+'px',width:sz+'px',height:sz+'px',borderRadius:'50%',background:un?(boss?'linear-gradient(#ff8a7a,#e2412f)':'linear-gradient(#fff8e8,#f0d9a8)'):'#9a9a9a',boxShadow:'0 10px 0 '+(un?(boss?'#9e2a1d':'#b98a4b'):'#666')+',0 14px 20px rgba(0,0,0,.3)',fontSize:boss?'90px':'72px',color:un?(boss?'#fff':'#7a4a1c'):'#555'});
  b.innerHTML=boss?(un?'👑':'🔒'):(un?(l+1):'🔒');
  if(un&&!st&&(l===0||S.lv[lvKey(a,l-1)]))b.classList.add('pulse');
  const sr=mk('div','',b,{position:'absolute',left:'50%',bottom:'-46px',transform:'translateX(-50%)',fontSize:'38px',whiteSpace:'nowrap',filter:'drop-shadow(0 2px 0 rgba(0,0,0,.4))'});sr.textContent=un?'🎂'.repeat(st)+'⚪'.repeat(3-st):'';
  b.onclick=()=>{if(!un){sfx('boing');say('gesperrt');return}sfx('tipp');go(battleStart,a,l)}});
 /* Menü-Knöpfe */
 const M=[['🔧','Werkstatt',workshop],['👕','Garderobe',wardrobe],['📖','Album',albumPanel],['🏆','Erfolge',achPanel],['📋','Aufgaben',tasksPanel],['🎡','Glücksrad',wheelPanel]];
 M.forEach(([ic,nm,fn],i)=>{const b=mk('button','rb',ui,{left:(380+i*180)+'px',top:'890px'});b.innerHTML=ic+'<small>'+nm+'</small>';b.onclick=()=>{sfx('tipp');fn()};
  if(nm==='Erfolge'&&achOpen())mk('span','dot',b).textContent=achOpen();
  if(nm==='Aufgaben'&&S.tasks&&S.tasks.list.some(t=>t.have>=t.n&&!t.got))mk('span','dot',b).textContent='!';
  if(nm==='Glücksrad'&&S.wheelDay!==today())mk('span','dot',b).textContent='!'});
 const so=mk('button','rb',ui,{right:'40px',top:'940px'});const upd=()=>so.textContent=S.sound?'🔊':'🔇';upd();so.onclick=()=>{S.sound=S.sound?0:1;save();upd();if(!S.sound){stopSay();Object.values(MUS).forEach(m=>{fadeTo(m,0,200)});curMus=null}else{initAudio();music('menu')}};
 if(S.maxAge>=LEVELS_PER_AGE&&false){}
 /* Zeitreise (Prestige) */
 if(S.lv[lvKey(AGES.length-1,LEVELS_PER_AGE-1)]&&a===AGES.length-1){const z=mk('button','big gelb pulse',ui,{right:'60px',top:'150px',fontSize:'44px'});z.textContent='🌟 Neue Zeitreise';z.onclick=prestigePanel}
 /* Geschenk des Tages */
 if(S.giftDay!==today())setTimeout(()=>{if(window.scene==='map')giftPanel()},500);
 else if(!S.tut){S.tut=1;save();say('karte')}}
function hudCurrency(){const s=mk('div','pill',ui,{right:'40px',top:'30px'});s.id='hStars';s.innerHTML='<img src="img/ui_stern.webp"><span>'+fmt(S.stars)+'</span>';
 const b=mk('div','pill',ui,{right:'320px',top:'30px'});b.id='hBon';b.innerHTML='<img src="img/ui_bonbon.webp"><span>'+S.bon+'</span>'}
function updCur(){const s=$('#hStars span'),b=$('#hBon span');if(s)s.textContent=fmt(S.stars);if(b)b.textContent=S.bon}
function fmt(n){n=Math.floor(n);return n>=1e6?(n/1e6).toFixed(1)+' Mio':n>=1e4?Math.round(n/1e3)+' T':String(n)}
/* ---------- Panels ---------- */
function panel(title,onClose){const p=mk('div','panel',stage);const x=mk('button','x',p);x.textContent='✕';x.onclick=()=>{sfx('tipp');p.remove();onClose&&onClose()};const h=mk('h2','',p);h.textContent=title;return p}
function workshop(){const p=panel('🔧 Werkstatt',()=>go(mapScreen));say('werkstatt');
 const g=mk('div','grid',p,{gridTemplateColumns:'repeat(3,1fr)'});
 UPG.forEach(u=>{const l=S.upg[u.id]||0;const c=upgCost(u,l);const t=mk('div','tile',g,{minHeight:'300px'});
  t.innerHTML=`<img src="img/${u.icon}.webp" style="height:120px"><b style="font-size:38px">${u.name}</b><span style="font-size:26px;color:#8a6a4a">${u.txt}</span><div style="width:90%;display:flex;gap:4px">${'<i style="flex:1;height:16px;border-radius:8px;background:#7fdc5a"></i>'.repeat(Math.min(10,l%10||(l?10:0)))}${'<i style="flex:1;height:16px;border-radius:8px;background:#e8d7b4"></i>'.repeat(10-Math.min(10,l%10||(l?10:0)))}</div><span style="font-size:28px">Stufe ${l}</span>`;
  const b=mk('button','big',t,{position:'relative',fontSize:'36px',padding:'10px 26px',marginTop:'6px'});b.innerHTML=l>=UMAX?'MAX':'<img src="img/ui_stern.webp" style="height:44px;vertical-align:middle"> '+fmt(c);
  if(S.stars<c||l>=UMAX)b.style.filter='grayscale(.8) opacity(.7)';
  b.onclick=()=>{if(l>=UMAX)return;if(S.stars<c){sfx('boing');say('werk_wenig');t.classList.add('shake');setTimeout(()=>t.classList.remove('shake'),400);return}S.stars-=c;S.upg[u.id]=l+1;save();sfx('neu');stat('upgrades');p.remove();workshop();say('werk_kauf');updCur()}})}
function wardrobe(){const p=panel('👕 Garderobe',()=>go(mapScreen));say('garderobe');
 const wrap=mk('div','',p,{display:'flex',gap:'30px',flex:1,minHeight:0});
 const prev=mk('canvas','',wrap,{height:'100%',aspectRatio:'420/760',flex:'none',background:'radial-gradient(#fff,#f3e3c0)',borderRadius:'40px'});prev.width=420;prev.height=760;const pc=prev.getContext('2d');
 const right=mk('div','',wrap,{flex:1,display:'flex',flexDirection:'column',minWidth:0});
 const tabs=mk('div','tabs',right);let slot='hat';const g=mk('div','grid',right,{gridTemplateColumns:'repeat(4,1fr)'});
 let raf;const draw=()=>{if(!prev.isConnected)return;pc.clearRect(0,0,420,760);drawAvatar(pc,210,672,530,S.av,S.outfit);raf=requestAnimationFrame(draw)};draw();
 const sw=mk('button','big blau',p,{left:'40px',bottom:'40px',fontSize:'34px',padding:'12px 26px'});sw.textContent='🔄 Kind wechseln';sw.onclick=()=>{S.av=S.av==='junge'?'maedchen':'junge';save();sfx('plopp')};
 [['hat','🎩 Hüte'],['brille','👓 Brillen'],['hals','🎀 Hals']].forEach(([s,n])=>{const b=mk('button',s===slot?'on':'',tabs);b.textContent=n;b.onclick=()=>{slot=s;[...tabs.children].forEach(x=>x.classList.toggle('on',x===b));fill()}});
 function fill(){g.innerHTML='';const none=mk('div','tile'+(S.outfit[slot]?'':' on'),g);none.innerHTML='<div style="font-size:110px;line-height:150px">🚫</div><b>Nichts</b>';none.onclick=()=>{S.outfit[slot]=null;save();sfx('plopp');fill()};
  ITEMS.filter(i=>i.slot===slot).forEach(it=>{const own=!!S.owned[it.id];const t=mk('div','tile'+(own?'':' locked')+(S.outfit[slot]===it.id?' on':''),g);
   const im=mk('img','',t);im.src='img/i_'+it.id+'.webp';const nm=mk('b','',t,{fontSize:'26px'});nm.textContent=it.name;
   const inf=mk('div','pr',t);if(!own){if(it.shop)inf.innerHTML='<img src="img/ui_bonbon.webp">'+it.shop;else if(it.age!=null)inf.textContent='🔒 '+AGES[it.age].name;else if(it.ach){const A=ACH.find(a=>a.id===it.ach);inf.textContent='🏆 '+(A?A.name:'')}}
   t.onclick=()=>{if(own){S.outfit[slot]=S.outfit[slot]===it.id?null:it.id;save();sfx('plopp');fill();return}
    if(it.shop){if(t.classList.contains('want')){if(S.bon>=it.shop){S.bon-=it.shop;S.owned[it.id]=1;S.outfit[slot]=it.id;save();sfx('neu');stat('itemsBought');checkAch();fill();updCur()}else{sfx('boing');t.classList.add('shake');setTimeout(()=>t.classList.remove('shake'),400)}}
     else{g.querySelectorAll('.want').forEach(x=>{x.classList.remove('want','pulse')});t.classList.add('want','pulse');say('kleid_kaufen')}}else{sfx('boing');t.classList.add('shake');setTimeout(()=>t.classList.remove('shake'),400)}}})}
 fill();hudCurrency()}
function albumPanel(){const p=panel('📖 Album',()=>go(mapScreen));say('album');const tabs=mk('div','tabs',p);const g=mk('div','grid',p,{gridTemplateColumns:'repeat(6,1fr)'});
 const show=(w)=>{g.innerHTML='';const list=[];AGES.forEach((A,a)=>{if(w==='k')for(let i=1;i<=3;i++)list.push([A.id+'_k'+i,UNAMES[A.id][i-1]]);else if(w==='w'){for(let i=1;i<=3;i++)list.push([A.id+'_w'+i,'Waschbär']);}else list.push([A.id+'_boss',A.boss])});
  list.forEach(([k,n])=>{const has=!!S.album[k];const t=mk('div','tile'+(has?'':' locked'),g,{minHeight:'230px'});const im=mk('img','',t);im.src='img/'+k+'.webp';const b=mk('b','',t,{fontSize:'24px'});b.textContent=has?n:'???'})};
 [['k','🧒 Unsere Bande'],['w','🦝 Waschbären'],['b','👑 Bosse']].forEach(([w,n],i)=>{const b=mk('button',i?'':'on',tabs);b.textContent=n;b.onclick=()=>{[...tabs.children].forEach(x=>x.classList.toggle('on',x===b));show(w)}});show('k')}
function achPanel(){const p=panel('🏆 Erfolge',()=>go(mapScreen));say('erfolge');const g=mk('div','grid',p,{gridTemplateColumns:'repeat(3,1fr)'});
 const list=ACH.slice().sort((a,b)=>(S.ach[b.id]===1)-(S.ach[a.id]===1));
 list.forEach(a=>{const st=S.ach[a.id];const have=Math.min(a.n,S.st[a.st]||0);const t=mk('div','tile',g,{minHeight:'200px',alignItems:'stretch'});
  t.innerHTML=`<div style="display:flex;align-items:center;gap:14px"><span style="font-size:64px">${st?'🏆':'🔒'}</span><div style="text-align:left"><b style="font-size:32px">${a.name}</b><div style="font-size:24px;color:#8a6a4a">${a.txt}</div></div></div><div class="bar"><i style="width:${have/a.n*100}%"></i></div><div style="font-size:24px">${fmt(have)} / ${fmt(a.n)}</div>`;
  if(st===1){const b=mk('button','big gelb pulse',t,{position:'relative',fontSize:'30px',padding:'8px 20px'});b.innerHTML='<img src="img/ui_bonbon.webp" style="height:40px;vertical-align:middle"> +'+a.bon+' abholen';b.onclick=()=>{S.ach[a.id]=2;S.bon+=a.bon;save();sfx('neu');p.remove();achPanel();toast('ui_bonbon','+'+a.bon+' Bonbons')}}
  else if(st===2){const d=mk('div','',t,{fontSize:'28px',color:'#3f9a2e'});d.textContent='✔ geschafft'}})}
function tasksPanel(){checkDaily();const p=panel('📋 Aufgaben für heute',()=>go(mapScreen));say('aufgaben');const g=mk('div','grid',p,{gridTemplateColumns:'1fr'});
 S.tasks.list.forEach(t=>{const r=mk('div','tile',g,{minHeight:'170px',flexDirection:'row',gap:'30px',padding:'20px 40px'});
  r.innerHTML=`<span style="font-size:90px">${t.icon}</span><div style="flex:1;text-align:left"><b style="font-size:38px">${t.txt}</b><div class="bar" style="margin:12px 0"><i style="width:${t.have/t.n*100}%"></i></div><span style="font-size:30px">${t.have} / ${t.n}</span></div>`;
  const b=mk('button','big'+(t.have>=t.n&&!t.got?' gelb pulse':''),r,{position:'relative',fontSize:'34px',padding:'14px 26px'});
  b.innerHTML=t.got?'✔':'<img src="img/ui_bonbon.webp" style="height:46px;vertical-align:middle"> +10';if(t.have<t.n&&!t.got)b.style.filter='grayscale(.8) opacity(.6)';
  b.onclick=()=>{if(t.got||t.have<t.n){sfx('boing');return}t.got=true;S.bon+=10;stat('tasks');save();sfx('neu');p.remove();tasksPanel();toast('ui_bonbon','+10 Bonbons')}})}
const WHEEL=[['ui_stern',50,'stars'],['ui_bonbon',5,'bon'],['ui_stern',120,'stars'],['ui_bonbon',15,'bon'],['ui_stern',80,'stars'],['ui_bonbon',8,'bon'],['ui_stern',250,'stars'],['ui_bonbon',25,'bon']];
function wheelPanel(){const p=panel('🎡 Glücksrad',()=>go(mapScreen));const c=mk('canvas','',p,{width:'520px',height:'520px',margin:'0 auto'});c.width=c.height=640;const g=c.getContext('2d');let ang=0,spin=false;
 const draw=()=>{g.clearRect(0,0,640,640);g.save();g.translate(320,330);g.rotate(ang);WHEEL.forEach((w,i)=>{const a0=i/WHEEL.length*Math.PI*2;g.fillStyle=i%2?'#ffd45c':'#ff8fc8';g.beginPath();g.moveTo(0,0);g.arc(0,0,290,a0,a0+Math.PI*2/WHEEL.length);g.fill();g.strokeStyle='#fff';g.lineWidth=6;g.stroke();
  g.save();g.rotate(a0+Math.PI/WHEEL.length);const im=img(w[0]);if(ok(im))g.drawImage(im,170,-35,70,70);g.fillStyle='#5a3418';g.font='700 40px Fredoka';g.textAlign='center';g.save();g.translate(130,14);g.rotate(Math.PI/2);g.fillText(mult(w),0,0);g.restore();g.restore()});
  g.restore();g.fillStyle='#fff';g.beginPath();g.arc(320,330,50,0,7);g.fill();g.fillStyle='#e2412f';g.beginPath();g.moveTo(320,10);g.lineTo(290,70);g.lineTo(350,70);g.fill();if(p.isConnected)requestAnimationFrame(draw)};
 const mult=w=>w[2]==='stars'?Math.round(w[1]*AGEF(S.maxAge)*.6):w[1];draw();
 const b=mk('button','big gelb'+(S.wheelDay!==today()?' pulse':''),p,{position:'relative',margin:'10px auto 0',fontSize:'44px'});b.textContent=S.wheelDay===today()?'Morgen wieder!':'Drehen!';
 if(S.wheelDay!==today())say('rad');
 b.onclick=async()=>{if(spin)return;if(S.wheelDay===today()){say('rad_morgen');sfx('boing');return}spin=true;S.wheelDay=today();save();const win=ri(0,WHEEL.length-1);
  const target=Math.PI*2*6+(-Math.PI/2-(win+.5)/WHEEL.length*Math.PI*2);const st=ang%(Math.PI*2),t0=performance.now(),D=4200;let lastTick=0;
  await new Promise(res=>{const f=()=>{const k=Math.min(1,(performance.now()-t0)/D);const e=1-Math.pow(1-k,3);ang=st+(target-st)*e;const sec=Math.floor(ang/(Math.PI*2/WHEEL.length));if(sec!==lastTick){lastTick=sec;sfx('rad',.5)}if(k<1)requestAnimationFrame(f);else res()};f()});
  const w=WHEEL[win];const n=mult(w);if(w[2]==='stars'){S.stars+=n;stat('starsTotal',n)}else S.bon+=n;save();sfx('geschenk');toast(w[0],'+'+n);b.textContent='Morgen wieder!';b.classList.remove('pulse');updCur()};hudCurrency()}
function giftPanel(){const p=panel('🎁 Geschenk des Tages',()=>{go(mapScreen)});const big=S.streak%7===0;say(big?'geschenk7':'geschenk');
 const row=mk('div','',p,{display:'flex',justifyContent:'center',gap:'18px',margin:'20px 0'});for(let i=1;i<=7;i++){const d=mk('div','',row,{width:'150px',height:'150px',borderRadius:'50%',background:((S.streak-1)%7+1)>=i?'#ffe27a':'#eee3c9',display:'grid',placeItems:'center',fontSize:'80px',boxShadow:'0 6px 0 #d8b45a',filter:((S.streak-1)%7+1)>=i?'none':'grayscale(1) opacity(.5)'});d.textContent=i===7?'🎁':'☀️'}
 const stars=Math.round((30+15*Math.min(S.streak,7))*AGEF(S.maxAge)*.6),bon=big?40:5+Math.min(S.streak,6)*2;
 const box=mk('button','',p,{position:'relative',margin:'10px auto',width:'300px',height:'300px',background:'none'});const bi=mk('img','pulse',box,{width:'100%'});bi.src='img/ui_geschenk.webp';
 const info=mk('div','',p,{textAlign:'center',fontSize:'40px'});info.textContent='Tipp auf das Geschenk!';
 box.onclick=()=>{if(S.giftDay===today())return;S.giftDay=today();S.stars+=stars;S.bon+=bon;stat('starsTotal',stars);save();sfx('geschenk');sfx('konfetti');bi.src='img/ui_geschenk_offen.webp';bi.classList.remove('pulse');
  info.innerHTML=`<img src="img/ui_stern.webp" style="height:60px;vertical-align:middle"> +${fmt(stars)} &nbsp; <img src="img/ui_bonbon.webp" style="height:60px;vertical-align:middle"> +${bon}`;updCur()};hudCurrency()}
function prestigePanel(){const p=panel('🌟 Neue Zeitreise',()=>go(mapScreen));say('zeitreise');
 const t=mk('div','',p,{fontSize:'40px',textAlign:'center',lineHeight:1.4,margin:'30px'});t.innerHTML='Alle Level fangen von vorne an.<br>Die Waschbären werden stärker.<br>Du bekommst einen <b>Gold-Stern</b>: alle deine Figuren und Kekse +15 %.<br>Werkstatt, Kleidung und Erfolge bleiben!';
 const b=mk('button','big gelb',p,{position:'relative',margin:'20px auto'});b.textContent='🌟 Los geht\'s!';b.onclick=()=>{S.prestige++;S.lv={};S.maxAge=0;S.curAge=0;stat('prestige');save();sfx('zeit');go(timeMachine,0)}}
/* ---------- Zeitmaschine ---------- */
async function timeMachine(a){window.scene='zeit';menuBg=null;music('menu');const t0=performance.now();sfx('zeit');
 menuDraw=(c,t)=>{const k=(performance.now()-t0)/1000;c.fillStyle='#1b1236';c.fillRect(0,0,1920,1080);c.save();c.translate(960,540);for(let i=0;i<14;i++){c.rotate(k*.6+i*.45);c.strokeStyle=`hsla(${(i*26+k*90)%360},90%,65%,.75)`;c.lineWidth=26;c.beginPath();c.arc(0,0,60+i*48+((k*140)%48),0,4.2);c.stroke()}c.restore();
  const s=Math.min(1,k/1.5);c.save();c.translate(960,600);c.rotate(Math.sin(k*3)*.15);c.scale(s,s);drawAvatar(c,0,-40,300,S.av,S.outfit);const tm=img('ui_zeit');if(ok(tm)){const w=420,h=w*tm.naturalHeight/tm.naturalWidth;c.drawImage(tm,-w/2,-h*.55,w,h)}c.restore()};
 const g=GEN;await say('zeitmaschine');if(g!==GEN)return;await wait(600);if(g!==GEN)return;S.curAge=a;save();go(ageIntro,a)}
async function ageIntro(a){window.scene='ageintro';const A=AGES[a];menuBg=A.id+'_bg';const t0=performance.now();
 menuDraw=(c,t)=>{const k=(performance.now()-t0)/1000;[1,2,3].forEach((i)=>{drawUnitImg(c,A.id+'_k'+i,200+i*260+Math.min(1,k)*100,950,i===3?260:210,false,Math.sin(t*4+i)*.04)});drawUnitImg(c,A.id+'_boss',1550,960,380,false,Math.sin(t*3)*.03)};
 const h=mk('div','pop',ui,{position:'absolute',left:0,right:0,top:120,textAlign:'center',fontSize:'110px',color:'#fff',textShadow:'0 8px 0 rgba(0,0,0,.35)'});h.textContent=A.name;sfx('jubel');
 const g=GEN;await say('a_'+A.id);if(g!==GEN)return;await wait(500);if(g!==GEN)return;go(mapScreen)}
/* ================= SCHLACHT ================= */
let battle=null;
const GROUND=860,PX=230,EX=1690,PFRONT=330,EFRONT=1590;
function unitStats(side,a,type,lvl){const u=UT[type];const f=AGEF(a);
 if(side==='p'){const up=type===0?S.upg.u0:type===1?S.upg.u1:S.upg.u2;const m=(1+.09*up)*goldF();return{hp:u.hp*f*m,dmg:u.dmg*f*m,range:u.range,speed:u.speed,rate:u.rate,cost:Math.round(u.cost*(1+a*.08)),h:u.h}}
 const e=f*Math.pow(1.25,a)*(1+.17*lvl)*(1+.6*S.prestige);return{hp:u.hp*e,dmg:u.dmg*e,range:u.range,speed:u.speed*.95,rate:u.rate*1.05,cost:u.cost,h:u.h}}
function battleStart(a,l){window.scene='battle';stage.classList.add('kampf');const A=AGES[a],boss=l===LEVELS_PER_AGE-1;menuDraw=null;menuBg=null;
 const keksRate=(2.2+.33*S.upg.keks)*goldF()*(1+a*.08);
 const pHP=Math.round(320*AGEF(a)*(1+.12*S.upg.burg)*goldF()),eHP=Math.round(300*AGEF(a)*Math.pow(1.2,a)*(1+.16*l)*(1+.6*S.prestige)*(boss?1.4:1));
 battle={a,l,A,boss,t:0,units:[],proj:[],parts:[],texts:[],pHP,pMax:pHP,eHP,eMax:eHP,keks:20+5*a,keksMax:120+40*a+8*S.upg.keks,keksRate,
  eKeks:0,eRate:(1.55+.26*l+.06*a)*(1+.25*S.prestige)*(1+.004*Math.min(60,0)),eNext:2.5,spez:0,spezMax:Math.max(12,26-.5*S.upg.spez),bossSpawned:false,over:false,earned:0,laughs:0,
  cream:{p:[],e:[]},avAnim:0,shake:0,started:false};
 /* UI */
 const bar=mk('div','',ui,{position:'absolute',left:0,right:0,bottom:0,height:'180px',background:'linear-gradient(rgba(60,30,10,0),rgba(60,30,10,.45))'});
 const jar=mk('div','',ui,{position:'absolute',left:'30px',bottom:'24px',width:'210px',height:'150px',borderRadius:'36px',background:'#fff8e8',boxShadow:'0 7px 0 #c99b5a',display:'flex',alignItems:'center',justifyContent:'center',gap:'6px',fontSize:'52px'});
 jar.innerHTML='<img src="img/ui_keks.webp" style="height:84px"><span id="kNum">0</span>';
 const jb=mk('div','bar',jar,{position:'absolute',left:'16px',right:'16px',bottom:'12px',height:'14px'});jb.innerHTML='<i id="kBar" style="width:0;background:linear-gradient(#ffcf6b,#e89a2b)"></i>';
 battle.btns=[0,1,2].map(i=>{const st=unitStats('p',a,i,0);const b=mk('button','',ui,{position:'absolute',left:(300+i*250)+'px',bottom:'20px',width:'220px',height:'170px',borderRadius:'36px',background:'#fff8e8',boxShadow:'0 8px 0 #c99b5a',padding:0,overflow:'visible'});
  const im=mk('img','',b,{position:'absolute',left:'50%',bottom:'44px',height:'150px',transform:'translateX(-50%)'});im.src='img/'+A.id+'_k'+(i+1)+'.webp';
  const c=mk('div','',b,{position:'absolute',left:0,right:0,bottom:'6px',fontSize:'38px',display:'flex',justifyContent:'center',alignItems:'center',gap:'4px'});c.innerHTML='<img src="img/ui_keks.webp" style="height:40px">'+st.cost;
  b.cost=st.cost;b.onpointerdown=e=>{e.preventDefault();spawnP(i)};return b});
 const sp=mk('button','',ui,{position:'absolute',left:'1060px',bottom:'20px',width:'170px',height:'170px',borderRadius:'50%',background:'conic-gradient(#ffd45c 0deg,#eee 0deg)',boxShadow:'0 8px 0 #b36d00',fontSize:'90px',padding:0});sp.textContent='✨';battle.spBtn=sp;sp.onpointerdown=e=>{e.preventDefault();useSpecial()};
 const home=mk('button','rb',ui,{left:'30px',top:'24px'});home.textContent='🏠';home.onclick=()=>{sfx('tipp');go(mapScreen)};
 const lv=mk('div','pill',ui,{left:'50%',top:'24px',transform:'translateX(-50%)',fontSize:'40px'});lv.textContent=A.name+' · '+(boss?'Boss':'Level '+(l+1));
 /* Album: eigene Figuren sehen */
 for(let i=1;i<=3;i++)S.album[A.id+'_k'+i]=1;save();
 music(boss?'boss':'kampf');
 const g=GEN;(async()=>{if(!S.st.battles){await say('intro3');if(g!==GEN)return;say('intro4')}else say('start');stat('battles');battle&&(battle.started=true)})();battle.started=true}
function spawnP(i){const B=battle;if(!B||B.over)return;const st=unitStats('p',B.a,i,0);if(B.keks<st.cost){sfx('boing',.6);const b=B.btns[i];b.classList.remove('shake');void b.offsetWidth;b.classList.add('shake');return}
 B.keks-=st.cost;sfx('plopp',.7,rnd(.9,1.1));stat('sent');B.units.push(newUnit('p',i,st));}
function newUnit(side,type,st,boss){const B=battle;const k=side==='p'?B.A.id+'_k'+(type+1):(boss?B.A.id+'_boss':B.A.id+'_w'+(type+1));
 return{side,type,k,x:side==='p'?PX+60:EX-60,hp:st.hp,max:st.hp,dmg:st.dmg,range:boss?110:st.range,speed:st.speed*(boss?.55:1),rate:st.rate,cd:rnd(.2,.5),h:boss?330:st.h,state:'walk',lt:0,ph:rnd(0,6),boss:!!boss,flash:0,y:GROUND+rnd(-10,14)}}
function enemyAI(dt){const B=battle;B.eKeks+=B.eRate*dt;B.eNext-=dt;if(B.eNext>0)return;
 const l=B.l,opts=l<1?[0,0,1]:l<3?[0,0,1,1,2]:[0,1,1,2,2,0];const type=pick(opts);const st=unitStats('e',B.a,type,l);if(B.eKeks<st.cost){B.eNext=.4;return}
 B.eKeks-=st.cost;B.units.push(newUnit('e',type,st));S.album[B.A.id+'_w'+(type+1)]=1;B.eNext=rnd(.6,1.6)/(1+.08*l);
 if(B.boss&&!B.bossSpawned&&B.t>14){B.bossSpawned=true;const bs=unitStats('e',B.a,2,l);bs.hp*=6;bs.dmg*=1.8;B.units.push(newUnit('e',2,bs,true));S.album[B.A.id+'_boss']=1;sfx('boss');say('boss_kommt');music('boss')}}
function useSpecial(){const B=battle;if(!B||B.over||B.spez<B.spezMax){sfx('boing',.5);return}B.spez=0;stat('specials');B.avAnim=1;sfx('konfetti');sfx('jubel',.6);
 const pw=(1+.12*S.upg.spez)*goldF();B.units.filter(u=>u.side==='e'&&u.state!=='laugh').forEach((u,i)=>{setTimeout(()=>{if(!battle||battle!==B)return;throwProj(PFRONT+40,GROUND-420,u,u.max*(u.boss?.12:.55)*pw,true)},i*90)})}
function throwProj(x,y,target,dmg,rain){const B=battle;const tx=target.x?target.x:target,ty=GROUND-(target.h?target.h*.55:200);
 const T=rain?.7:clamp(Math.abs(tx-x)/700,.45,.9);B.proj.push({x0:x,y0:y,x1:tx,y1:ty,t:0,T,target,dmg,rot:rnd(0,6),side:rain?'p':(target.side==='e'?'p':'e')});sfx('wurf',.4,rnd(.9,1.2))}
function hitUnit(u,d,src){if(u.state==='laugh')return;u.hp-=d;u.flash=.15;if(u.hp<=0){u.state='laugh';u.lt=0;const B=battle;
  if(u.side==='e'){B.laughs++;stat('laughs');const g=Math.round((u.boss?60:(2+u.type*2))*(1+B.a*.6)*(1+.1*B.l)*(1+.5*S.prestige));B.earned+=g;flyStars(u.x,GROUND-u.h*.6,Math.min(6,1+Math.round(g/6)));sfx(pick(['wkicher1','wkicher2']),.6)}
  else sfx(pick(['kicher1','kicher2','kicher3']),.6);
  B.texts.push({x:u.x,y:GROUND-u.h-20,t:0,s:pick(['Hihi!','Haha!','Hihihi!','Kicher!','Huhu!'])})}}
function flyStars(x,y,n){const B=battle;for(let i=0;i<n;i++)B.parts.push({kind:'star',x,y,vx:rnd(-150,150),vy:rnd(-520,-320),t:0,life:1.2+i*.05})}
function splat(x,y,col,n=10){const B=battle;for(let i=0;i<n;i++)B.parts.push({kind:'blob',x,y,vx:rnd(-260,260),vy:rnd(-380,-80),r:rnd(8,18),col,t:0,life:rnd(.5,.9)})}
function creamCastle(side,frac){const B=battle;const list=B.cream[side];const want=Math.floor(frac*42);while(list.length<want)list.push({x:rnd(.12,.88),y:rnd(.15,.95),r:rnd(.08,.16),c:pick([B.A.splat,'#fff6e8','#ffd1ea'])})}
function battleStep(dt){const B=battle;if(!B)return;dt=Math.min(dt,.05);if(!B.over){B.t+=dt;B.keks=Math.min(B.keksMax,B.keks+B.keksRate*dt);B.spez=Math.min(B.spezMax,B.spez+dt);if(B.spez>=B.spezMax&&!B.spezSaid){B.spezSaid=true;if(!S.st.specials)say('spezial')}if(B.spez<B.spezMax)B.spezSaid=false;enemyAI(dt)}
 /* Einheiten */
 const P=B.units.filter(u=>u.side==='p'&&u.state!=='laugh'),E=B.units.filter(u=>u.side==='e'&&u.state!=='laugh');
 for(const u of B.units){u.ph+=dt*(u.state==='walk'?9:3);u.flash=Math.max(0,u.flash-dt);
  if(u.state==='laugh'){u.lt+=dt;if(u.lt>.9)u.x+=(u.side==='p'?-1:1)*260*dt;continue}if(B.over)continue;
  const dir=u.side==='p'?1:-1;const foes=u.side==='p'?E:P;let tgt=null,dist=1e9;for(const f of foes){const d=(f.x-u.x)*dir;if(d>-30&&d<dist){dist=d;tgt=f}}
  const castleD=u.side==='p'?EFRONT-u.x:u.x-PFRONT;const reach=u.range+(tgt&&tgt.boss?60:0);
  let action=null;if(tgt&&dist<=reach)action='unit';else if(castleD<=u.range)action='castle';
  /* Stau: nicht durch Freunde laufen (nur Nahkämpfer) */
  if(!action){let blocked=false;if(u.type!==1){const fr=u.side==='p'?P:E;for(const f of fr){if(f===u)continue;const d=(f.x-u.x)*dir;if(d>0&&d<58&&f.state==='fight'&&f.type!==1){blocked=true;break}}}
   if(!blocked){u.x+=dir*u.speed*dt;u.state='walk'}else u.state='wait'}
  else{u.state='fight';u.cd-=dt;if(u.cd<=0){u.cd=u.rate;u.atk=.25;
   if(u.type===1&&!u.boss){if(action==='unit')throwProj(u.x+dir*30,GROUND-u.h*.75,tgt,u.dmg);else throwProj(u.x+dir*30,GROUND-u.h*.75,u.side==='p'?EFRONT+80:PFRONT-80,u.dmg)}
   else{if(action==='unit'){hitUnit(tgt,u.dmg,u);B.parts.push({kind:'puff',x:u.x+dir*u.range*.6,y:GROUND-u.h*.5,t:0,life:.35});sfx('bonk',.35,rnd(.9,1.2))}else castleHit(u.side==='p'?'e':'p',u.dmg,u.x+dir*u.range)}}}
  u.atk=Math.max(0,(u.atk||0)-dt)}
 B.units=B.units.filter(u=>!(u.state==='laugh'&&(u.x<-200||u.x>2120||u.lt>4)));
 /* Geschosse */
 for(const p of B.proj){p.t+=dt;if(p.t>=p.T&&!p.done){p.done=true;const tg=p.target;const tx=p.x1;
   if(typeof tg==='object'&&tg.state!=='laugh'&&Math.abs(tg.x-tx)<160){hitUnit(tg,p.dmg);splat(tg.x,GROUND-tg.h*.55,B.A.splat,9);sfx(pick(['splat1','splat2']),.45,rnd(.9,1.15))}
   else if(typeof tg==='number'){castleHit(tg>960?'e':'p',p.dmg,tg)}else{splat(tx,GROUND-10,B.A.splat,6)}}}
 B.proj=B.proj.filter(p=>!p.done);
 /* Partikel */
 for(const q of B.parts){q.t+=dt;if(q.vx!=null){q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=900*dt}}B.parts=B.parts.filter(q=>q.t<q.life);
 for(const t of B.texts)t.t+=dt;B.texts=B.texts.filter(t=>t.t<1.2);
 B.shake=Math.max(0,B.shake-dt*30);B.avAnim=Math.max(0,B.avAnim-dt*1.5);
 drawBattle();updBattleUI()}
function castleHit(side,d,x){const B=battle;if(B.over)return;if(side==='e'){B.eHP-=d;stat('castlehits');splat(x,GROUND-200,B.A.splat,10);sfx('burg',.5);creamCastle('e',1-B.eHP/B.eMax);if(B.eHP<=0)endBattle(true)}
 else{B.pHP-=d;B.shake=8;splat(x,GROUND-200,B.A.splat,10);sfx('burg',.5);creamCastle('p',1-B.pHP/B.pMax);if(B.pHP<=0)endBattle(false)}}
function updBattleUI(){const B=battle;$('#kNum')&&($('#kNum').textContent=Math.floor(B.keks));$('#kBar')&&($('#kBar').style.width=(B.keks/B.keksMax*100)+'%');
 B.btns.forEach(b=>{const okk=B.keks>=b.cost;if(b._ok!==okk){b._ok=okk;b.style.filter=okk?'none':'grayscale(.7) brightness(.85)';b.style.transform=okk?'scale(1.04)':'none'}});
 const k=B.spez/B.spezMax;B.spBtn.style.background=`conic-gradient(#ffd45c ${k*360}deg,#e9dfcb ${k*360}deg)`;B.spBtn.classList.toggle('pulse',k>=1)}
/* Zeichnen */
function drawUnitImg(c,k,x,y,h,flip,rot,alpha=1,flash=0){const im=img(k);if(!ok(im))return;const w=h*im.naturalWidth/im.naturalHeight;c.save();c.globalAlpha=alpha;c.translate(x,y);if(rot)c.rotate(rot);if(flip)c.scale(-1,1);c.drawImage(im,-w/2,-h,w,h);
 if(flash>0){c.globalCompositeOperation='source-atop';c.globalAlpha=flash*3;c.fillStyle='#fff';c.fillRect(-w/2,-h,w,h)}c.restore()}
const FACE={};/* Bilder, die falsch herum schauen: wird in fit.js gesetzt */
function drawCastle(c,side){const B=battle;const k=B.A.id+(side==='p'?'_burg_k':'_burg_w');const im=img(k);const x=side==='p'?PX:EX,h=440;if(!ok(im))return;const w=h*im.naturalWidth/im.naturalHeight;
 const off=B._co||(B._co={});let oc=off[side];if(!oc){oc=off[side]=document.createElement('canvas');oc.width=Math.round(w);oc.height=h}
 const g=oc.getContext('2d');g.clearRect(0,0,oc.width,oc.height);g.drawImage(im,0,0,oc.width,oc.height);g.globalCompositeOperation='source-atop';
 for(const b of B.cream[side]){g.fillStyle=b.c;g.beginPath();g.ellipse(b.x*oc.width,b.y*h,b.r*oc.width,b.r*oc.width*.75,0,0,7);g.fill();g.fillStyle='rgba(255,255,255,.55)';g.beginPath();g.ellipse(b.x*oc.width-b.r*oc.width*.3,b.y*h-b.r*oc.width*.25,b.r*oc.width*.3,b.r*oc.width*.18,0,0,7);g.fill()}
 g.globalCompositeOperation='source-over';const sh=side==='p'?Math.sin(performance.now()/30)*B.shake:0;c.drawImage(oc,x-w/2+sh,GROUND+20-h,w,h)}
function drawBattle(){const B=battle,c=ctx;const bg=img(B.A.id+'_bg');if(ok(bg))c.drawImage(bg,0,0,1920,1080);else{c.fillStyle=B.A.col;c.fillRect(0,0,1920,1080)}
 drawCastle(c,'p');drawCastle(c,'e');
 /* Avatar neben unserer Burg */
 const t=performance.now()/1000;drawAvatar(c,PX+120,GROUND+30,210,S.av,S.outfit,{rot:Math.sin(t*3)*.03-(B.avAnim>0?Math.sin(B.avAnim*Math.PI)*.25:0),sq:B.avAnim>0?Math.sin(B.avAnim*Math.PI)*.06:0});
 /* Burg-Balken */
 hpBar(c,PX-130,GROUND-470,260,B.pHP/B.pMax,'#6fc6ff');hpBar(c,EX-130,GROUND-470,260,B.eHP/B.eMax,'#ff8a7a');
 /* Einheiten sortiert nach y */
 const us=B.units.slice().sort((a,b)=>a.y-b.y);
 for(const u of us){const walk=u.state==='walk';let bob=walk?Math.abs(Math.sin(u.ph))*-10:0,rot=walk?Math.sin(u.ph)*.05:0;let al=1;
  if(u.atk>0){rot+=(u.side==='p'?1:-1)*Math.sin(u.atk/.25*Math.PI)*.18}
  if(u.state==='laugh'){rot=(u.side==='p'?-1:1)*(.35+Math.sin(u.lt*30)*.08);bob=-Math.abs(Math.sin(u.lt*12))*14;al=clamp(2.6-u.lt*.8,0,1)}
  c.save();c.globalAlpha=.25*al;c.fillStyle='#000';c.beginPath();c.ellipse(u.x,u.y+4,u.h*.28,u.h*.06,0,0,7);c.fill();c.restore();
  drawUnitImg(c,u.k,u.x,u.y+bob,u.h,!!FACE[u.k],rot,al,u.flash);
  if(u.hp<u.max&&u.state!=='laugh')hpBar(c,u.x-45,u.y-u.h-24,90,u.hp/u.max,u.side==='p'?'#6fc6ff':'#ff8a7a',12)}
 /* Geschosse */
 const pim=img(B.A.proj);for(const p of B.proj){const k=p.t/p.T;const x=p.x0+(p.x1-p.x0)*k,y=p.y0+(p.y1-p.y0)*k-Math.sin(k*Math.PI)*260;c.save();c.translate(x,y);c.rotate(p.rot+k*8);if(ok(pim))c.drawImage(pim,-34,-34,68,68);else{c.fillStyle=B.A.splat;c.beginPath();c.arc(0,0,26,0,7);c.fill()}c.restore()}
 /* Partikel */
 const sim=img('ui_stern');for(const q of B.parts){const k=q.t/q.life;if(q.kind==='blob'){c.globalAlpha=1-k;c.fillStyle=q.col;c.beginPath();c.arc(q.x,q.y,q.r*(1-k*.4),0,7);c.fill();c.globalAlpha=1}
  else if(q.kind==='star'){if(ok(sim)){c.globalAlpha=1-Math.max(0,k-.6)*2.5;c.drawImage(sim,q.x-22,q.y-22,44,44);c.globalAlpha=1}}
  else if(q.kind==='puff'){c.globalAlpha=1-k;c.fillStyle='#fff';for(let i=0;i<5;i++){c.beginPath();c.arc(q.x+Math.cos(i*1.3)*30*k,q.y+Math.sin(i*1.3)*24*k,16*(1-k*.5),0,7);c.fill()}c.globalAlpha=1}}
 c.font='700 40px Fredoka';c.textAlign='center';for(const t of B.texts){c.globalAlpha=1-t.t/1.2;c.lineWidth=8;c.strokeStyle='#fff';c.strokeText(t.s,t.x,t.y-t.t*60);c.fillStyle='#e2412f';c.fillText(t.s,t.x,t.y-t.t*60);c.globalAlpha=1}}
function hpBar(c,x,y,w,f,col,h=24){c.fillStyle='rgba(0,0,0,.35)';rr(c,x-3,y-3,w+6,h+6,h/2+3);c.fill();c.fillStyle='#fff';rr(c,x,y,w,h,h/2);c.fill();c.fillStyle=col;rr(c,x,y,Math.max(h,w*clamp(f,0,1)),h,h/2);c.fill()}
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
/* Ende */
async function endBattle(won){const B=battle;if(B.over)return;B.over=true;const a=B.a,l=B.l;B.btns.forEach(b=>b.style.pointerEvents='none');
 let torten=0;if(won){torten=B.pHP/B.pMax>.66?3:B.pHP/B.pMax>.33?2:1;const k=lvKey(a,l);const first=!S.lv[k];S.lv[k]=Math.max(S.lv[k]||0,torten);
  const bonus=Math.round((25+12*l)*(1+a*.7)*(first?2:1)*(1+.5*S.prestige));B.earned+=bonus;stat('wins');if(torten===3)stat('three');
  if(B.boss&&first){stat('bosses');const it=ITEMS.find(i=>i.age===a);if(it&&!S.owned[it.id]){S.owned[it.id]=1;B.newItem=it}if(a+1<AGES.length&&S.maxAge<a+1){S.maxAge=a+1;B.nextAge=a+1}}
  /* Gegner lachen alle */
  B.units.filter(u=>u.side==='e').forEach(u=>{if(u.state!=='laugh'){u.state='laugh';u.lt=0}});sfx('sieg');sfx('konfetti');for(let i=0;i<40;i++)B.parts.push({kind:'blob',x:rnd(200,1700),y:rnd(-50,200),vx:rnd(-100,100),vy:rnd(0,200),r:rnd(8,14),col:pick(['#ff6b8b','#ffd45c','#6fc6ff','#7fdc5a','#c58bff']),t:0,life:2.5})}
 else{B.earned=Math.round(B.earned*.7);B.units.filter(u=>u.side==='p').forEach(u=>{if(u.state!=='laugh'){u.state='laugh';u.lt=0}});sfx('verloren')}
 S.stars+=B.earned;stat('starsTotal',B.earned);save();checkAch();
 await wait(1600);if(battle!==B)return;stage.classList.remove('kampf');
 const ov=mk('div','panel',stage,{inset:'90px 420px 210px 420px',alignItems:'center',justifyContent:'center',gap:'24px'});
 const h=mk('h2','',ov,{fontSize:'84px'});h.textContent=won?'Gewonnen!':'Eingesahnt!';
 if(won){const tr=mk('div','',ov,{fontSize:'110px',letterSpacing:'10px'});tr.textContent='🎂'.repeat(torten)+'⚪'.repeat(3-torten);tr.classList.add('pop')}
 else{const d=mk('div','',ov,{fontSize:'40px',textAlign:'center'});d.textContent='Mach deine Figuren in der Werkstatt stärker!'}
 const e=mk('div','pill',ov,{position:'relative',fontSize:'56px'});e.innerHTML='<img src="img/ui_stern.webp"> +'+fmt(B.earned);
 if(B.newItem){const n=mk('div','',ov,{display:'flex',alignItems:'center',gap:'16px',fontSize:'40px'});n.innerHTML='<img src="img/i_'+B.newItem.id+'.webp" style="height:110px"> Neu: '+B.newItem.name}
 const row=mk('div','',ov,{display:'flex',gap:'30px'});
 const nxt=won&&l<LEVELS_PER_AGE-1?[a,l+1]:null;
 if(!won){const w=mk('button','big blau',row,{position:'relative'});w.textContent='🔧 Werkstatt';w.onclick=()=>{ov.remove();go(mapScreen);setTimeout(workshop,500)}}
 const again=mk('button','big gelb',row,{position:'relative'});again.textContent='↻ Nochmal';again.onclick=()=>{ov.remove();go(battleStart,a,l)};
 const go2=mk('button','big pulse',row,{position:'relative'});go2.textContent=B.nextAge!=null?'⏩ Zeitmaschine':(nxt?'▶ Weiter':'🗺 Karte');
 go2.onclick=()=>{ov.remove();if(B.nextAge!=null)go(timeMachine,B.nextAge);else if(nxt)go(battleStart,nxt[0],nxt[1]);else go(mapScreen)};
 const g=GEN;if(won){await say(B.boss?'boss_weg':pick(['sieg','sieg2']));if(g===GEN&&torten===3)say('drei')}else say('verloren');
 if(B.newItem&&g===GEN)setTimeout(()=>{if(g===GEN)say('neu_kleid')},2500)}
/* ---------- Start ---------- */
addEventListener('pointerdown',()=>{if(AC&&AC.state==='suspended')AC.resume()},true);
stage.addEventListener('pointerdown',e=>{if(!e.target.closest('button'))stopSay()});
window.__tt={S,go,battleStart,mapScreen,get battle(){return battle},save,AGES,battleStep,spawnP,useSpecial,UPG,upgCost,unitStats,endBattle,get UMAX(){return UMAX}};
titleScreen();
