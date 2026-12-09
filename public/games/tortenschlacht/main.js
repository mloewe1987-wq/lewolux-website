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
let S;try{S=Object.assign(JSON.parse(JSON.stringify(DEF)),JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){S=JSON.parse(JSON.stringify(DEF))}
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
function banner(txt,ms=1900){const b=$('#banner');b.textContent=txt;b.classList.add('on');clearTimeout(banner._t);banner._t=setTimeout(()=>b.classList.remove('on'),ms)}
function toast(icon,txt){try{updCur()}catch(e){}const t=$('#toast');t.innerHTML=(icon?'<img src="img/'+icon+'.webp">':'')+'<span>'+txt+'</span>';t.classList.add('on');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('on'),2200)}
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
const upgCost=(u,l)=>Math.round(u.base*BAL.uMul*Math.pow(BAL.uBase,l)*(1+S.prestige*.5));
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
async function go(fn,...args){GEN++;stopSay();const f=$('#fade');f.style.opacity=1;await new Promise(r=>setTimeout(r,420));battle=null;stage.classList.remove('kampf','karte');$('#banner').classList.remove('on');clearUI();fn(...args);f.style.opacity=0}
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
const STONES=[[380,690],[630,575],[880,690],[1130,575],[1380,690],[1650,560]];
function mapScreen(o={}){window.scene='map';stage.classList.add('karte');checkDaily();music('menu');S.curAge=Math.min(S.curAge,S.maxAge);const a=S.curAge,A=AGES[a];menuBg=A.id+'_bg';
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
 M.forEach(([ic,nm,fn],i)=>{const b=mk('button','rb',ui,{left:(330+i*190)+'px',top:'862px',width:'136px',height:'136px',lineHeight:'136px',fontSize:'74px'});b.innerHTML=ic+'<small>'+nm+'</small>';b.onclick=()=>{sfx('tipp');fn()};
  if(nm==='Erfolge'&&achOpen())mk('span','dot',b).textContent=achOpen();
  if(nm==='Aufgaben'&&S.tasks&&S.tasks.list.some(t=>t.have>=t.n&&!t.got))mk('span','dot',b).textContent='!';
  if(nm==='Glücksrad'&&S.wheelDay!==today())mk('span','dot',b).textContent='!'});
 const so=mk('button','rb',ui,{right:'40px',top:'940px'});const upd=()=>so.textContent=S.sound?'🔊':'🔇';upd();so.onclick=()=>{S.sound=S.sound?0:1;save();upd();if(!S.sound){stopSay();Object.values(MUS).forEach(m=>{fadeTo(m,0,200)});curMus=null}else{initAudio();music('menu')}};
 if(S.maxAge>=LEVELS_PER_AGE&&false){}
 /* Zeitreise (Prestige) */
 if(S.lv[lvKey(AGES.length-1,LEVELS_PER_AGE-1)]&&a===AGES.length-1){const z=mk('button','big gelb pulse',ui,{right:'60px',top:'150px',fontSize:'44px'});z.textContent='🌟 Neue Zeitreise';z.onclick=()=>{z.remove();prestigePanel()}}
 /* Geschenk des Tages */
 if(o.shop)setTimeout(()=>{if(window.scene==='map'&&!document.querySelector('.panel'))workshop()},80);
 else if(S.giftDay!==today())setTimeout(()=>{if(window.scene==='map'&&!document.querySelector('.panel'))giftPanel()},500);
 else if(!S.tut){S.tut=1;save();say('karte')}}
function hudCurrency(){document.querySelectorAll('#hStars,#hBon').forEach(e=>e.remove());const s=mk('div','pill',ui,{right:'40px',top:'30px'});s.id='hStars';s.innerHTML='<img src="img/ui_stern.webp"><span>'+fmt(S.stars)+'</span>';
 const b=mk('div','pill',ui,{right:'320px',top:'30px'});b.id='hBon';b.innerHTML='<img src="img/ui_bonbon.webp"><span>'+S.bon+'</span>'}
function updCur(){const s=$('#hStars span'),b=$('#hBon span');if(s)s.textContent=fmt(S.stars);if(b)b.textContent=S.bon}
function fmt(n){n=Math.floor(n);return n>=1e6?(n/1e6).toFixed(1)+' Mio':n>=1e4?Math.round(n/1e3)+' T':String(n)}
/* ---------- Panels ---------- */
function panel(title,onClose){stage.classList.remove('karte');const p=mk('div','panel',stage);const x=mk('button','x',p);x.textContent='✕';x.onclick=()=>{sfx('tipp');p.remove();onClose&&onClose()};const h=mk('h2','',p);h.textContent=title;return p}
function workshop(){const p=panel('🔧 Werkstatt',()=>go(mapScreen));say('werkstatt');
 const g=mk('div','grid',p,{gridTemplateColumns:'repeat(3,1fr)'});
 UPG.forEach(u=>{const l=S.upg[u.id]||0;const c=upgCost(u,l);const t=mk('div','tile',g,{minHeight:'230px',gap:'2px'});
  t.innerHTML=`<div style="display:flex;align-items:center;gap:12px"><img src="img/${u.icon}.webp" style="height:86px;width:86px;object-fit:contain"><b style="font-size:36px">${u.name}</b></div><span style="font-size:25px;color:#8a6a4a">${u.txt}</span><div style="width:90%;display:flex;gap:4px">${'<i style="flex:1;height:16px;border-radius:8px;background:#7fdc5a"></i>'.repeat(Math.min(10,l%10||(l?10:0)))}${'<i style="flex:1;height:16px;border-radius:8px;background:#e8d7b4"></i>'.repeat(10-Math.min(10,l%10||(l?10:0)))}</div><span style="font-size:28px">Stufe ${l}</span>`;
  const b=mk('button','big',t,{position:'relative',fontSize:'34px',padding:'6px 24px',marginTop:'4px'});b.innerHTML=l>=UMAX?'MAX':'<img src="img/ui_stern.webp" style="height:44px;vertical-align:middle"> '+fmt(c);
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
  const rank=i=>S.owned[i.id]?0:i.shop?1:2;ITEMS.filter(i=>i.slot===slot).sort((x,y)=>rank(x)-rank(y)).forEach(it=>{const own=!!S.owned[it.id];const t=mk('div','tile'+(own||it.shop?'':' locked')+(S.outfit[slot]===it.id?' on':''),g);
   const im=mk('img','',t);im.src='img/i_'+it.id+'.webp';const nm=mk('b','',t,{fontSize:'26px'});nm.textContent=it.name;
   const inf=mk('div','pr',t);if(!own){if(it.shop){inf.className='buy';inf.innerHTML='<img src="img/ui_bonbon.webp">'+it.shop;if(S.bon<it.shop)inf.style.filter='grayscale(.8) opacity(.65)'}else if(it.age!=null)inf.textContent='🔒 '+AGES[it.age].name;else if(it.ach){const A=ACH.find(a=>a.id===it.ach);inf.textContent='🏆 '+(A?A.name:'')}}
   t.onclick=()=>{if(own){S.outfit[slot]=S.outfit[slot]===it.id?null:it.id;save();sfx('plopp');fill();return}
    if(it.shop){if(t.classList.contains('want')){if(S.bon>=it.shop){S.bon-=it.shop;S.owned[it.id]=1;S.outfit[slot]=it.id;save();sfx('neu');stat('itemsBought');checkAch();fill();updCur()}else{sfx('boing');t.classList.add('shake');setTimeout(()=>t.classList.remove('shake'),400)}}
     else{g.querySelectorAll('.want').forEach(x=>{x.classList.remove('want','pulse')});t.classList.add('want','pulse');say('kleid_kaufen')}}else{sfx('boing');t.classList.add('shake');setTimeout(()=>t.classList.remove('shake'),400)}}})}
 fill();hudCurrency()}
function albumPanel(){const p=panel('📖 Album',()=>go(mapScreen));say('album');const tabs=mk('div','tabs',p);const g=mk('div','grid',p,{gridTemplateColumns:'repeat(6,1fr)'});
 const show=(w)=>{g.innerHTML='';const list=[];AGES.forEach((A,a)=>{if(w==='k')for(let i=1;i<=3;i++)list.push([A.id+'_k'+i,UNAMES[A.id][i-1]]);else if(w==='w'){for(let i=1;i<=3;i++)list.push([A.id+'_w'+i,'Waschbär']);}else list.push([A.id+'_boss',A.boss])});
  list.forEach(([k,n])=>{const has=!!S.album[k];const t=mk('div','tile'+(has?'':' locked'),g,{minHeight:'230px'});const im=mk('img','',t);im.src='img/'+k+'.webp';const b=mk('b','',t,{fontSize:'24px'});b.textContent=has?n:'???'})};
 [['k','🧒 Unsere Bande'],['w','🦝 Waschbären'],['b','👑 Bosse']].forEach(([w,n],i)=>{const b=mk('button',i?'':'on',tabs);b.textContent=n;b.onclick=()=>{[...tabs.children].forEach(x=>x.classList.toggle('on',x===b));show(w)}});show('k')}
function achPanel(){checkAch();const p=panel('🏆 Erfolge',()=>go(mapScreen));say('erfolge');const g=mk('div','grid',p,{gridTemplateColumns:'repeat(3,1fr)'});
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
function wheelPanel(){const p=panel('🎡 Glücksrad',()=>go(mapScreen));const c=mk('canvas','',p,{width:'450px',height:'450px',margin:'0 auto'});c.width=c.height=640;const g=c.getContext('2d');let ang=0,spin=false;
 const draw=()=>{g.clearRect(0,0,640,640);g.save();g.translate(320,330);g.rotate(ang);WHEEL.forEach((w,i)=>{const a0=i/WHEEL.length*Math.PI*2;g.fillStyle=i%2?'#ffd45c':'#ff8fc8';g.beginPath();g.moveTo(0,0);g.arc(0,0,290,a0,a0+Math.PI*2/WHEEL.length);g.fill();g.strokeStyle='#fff';g.lineWidth=6;g.stroke();
  g.save();g.rotate(a0+Math.PI/WHEEL.length);const im=img(w[0]);if(ok(im))g.drawImage(im,170,-35,70,70);g.fillStyle='#5a3418';g.font='700 40px Fredoka';g.textAlign='center';g.save();g.translate(130,14);g.rotate(Math.PI/2);g.fillText(mult(w),0,0);g.restore();g.restore()});
  g.restore();g.fillStyle='#fff';g.beginPath();g.arc(320,330,50,0,7);g.fill();g.fillStyle='#e2412f';g.beginPath();g.moveTo(320,78);g.lineTo(290,16);g.lineTo(350,16);g.closePath();g.fill();g.strokeStyle='#fff';g.lineWidth=5;g.stroke();if(p.isConnected)requestAnimationFrame(draw)};
 const mult=w=>w[2]==='stars'?Math.round(w[1]*AGEF(S.maxAge)*.6):w[1];draw();
 const b=mk('button','big gelb'+(S.wheelDay!==today()?' pulse':''),p,{position:'relative',margin:'10px auto 0',fontSize:'44px'});b.textContent=S.wheelDay===today()?'Morgen wieder!':'Drehen!';
 if(S.wheelDay!==today())say('rad');
 b.onclick=async()=>{if(spin)return;if(S.wheelDay===today()){say('rad_morgen');sfx('boing');return}spin=true;S.wheelDay=today();save();const win=ri(0,WHEEL.length-1);
  const target=Math.PI*2*6+(-Math.PI/2-(win+.5)/WHEEL.length*Math.PI*2);const st=ang%(Math.PI*2),t0=performance.now(),D=4200;let lastTick=0;
  await new Promise(res=>{const f=()=>{const k=Math.min(1,(performance.now()-t0)/D);const e=1-Math.pow(1-k,3);ang=st+(target-st)*e;const sec=Math.floor(ang/(Math.PI*2/WHEEL.length));if(sec!==lastTick){lastTick=sec;sfx('rad',.5)}if(k<1)requestAnimationFrame(f);else res()};f()});
  const w=WHEEL[win];const n=mult(w);if(w[2]==='stars'){S.stars+=n;stat('starsTotal',n)}else S.bon+=n;save();sfx('geschenk');toast(w[0],'+'+n);b.textContent='Morgen wieder!';b.classList.remove('pulse');updCur()};hudCurrency()}
function giftPanel(){let claim=null;const p=panel('🎁 Geschenk des Tages',()=>{if(S.giftDay!==today()&&claim){claim();toast('ui_geschenk_offen','Geschenk eingesammelt!')}go(mapScreen)});const big=S.streak%7===0;say(big?'geschenk7':'geschenk');
 const row=mk('div','',p,{display:'flex',justifyContent:'center',gap:'18px',margin:'20px 0'});for(let i=1;i<=7;i++){const d=mk('div','',row,{width:'150px',height:'150px',borderRadius:'50%',background:((S.streak-1)%7+1)>=i?'#ffe27a':'#eee3c9',display:'grid',placeItems:'center',fontSize:'80px',boxShadow:'0 6px 0 #d8b45a',filter:((S.streak-1)%7+1)>=i?'none':'grayscale(1) opacity(.5)'});d.textContent=i===7?'🎁':'☀️'}
 const stars=Math.round((30+15*Math.min(S.streak,7))*AGEF(S.maxAge)*.6),bon=big?40:5+Math.min(S.streak,6)*2;
 const box=mk('button','',p,{position:'relative',margin:'0 auto',width:'270px',height:'270px',background:'none'});const bi=mk('img','pulse',box,{width:'100%'});bi.src='img/ui_geschenk.webp';
 const info=mk('div','',p,{textAlign:'center',fontSize:'40px'});info.textContent='Tipp auf das Geschenk!';
 claim=()=>{if(S.giftDay===today())return;S.giftDay=today();S.stars+=stars;S.bon+=bon;stat('starsTotal',stars);save();sfx('geschenk');sfx('konfetti');bi.src='img/ui_geschenk_offen.webp';bi.classList.remove('pulse');
  info.innerHTML=`<img src="img/ui_stern.webp" style="height:60px;vertical-align:middle"> +${fmt(stars)} &nbsp; <img src="img/ui_bonbon.webp" style="height:60px;vertical-align:middle"> +${bon}`;updCur()};box.onclick=()=>claim();hudCurrency()}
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
 if(side==='p'){const up=type===0?S.upg.u0:type===1?S.upg.u1:S.upg.u2;const m=Math.pow(BAL.upUnitX,up)*goldF();return{hp:u.hp*f*m,dmg:u.dmg*f*m,range:u.range,speed:u.speed,rate:u.rate,cost:Math.round(u.cost*(1+a*.08)),h:u.h}}
 const e=f*Math.pow(BAL.eAge,a)*(BAL.e0+BAL.eL*lvl*Math.min(1,BAL.eL0+.2*a))*Math.min(1,BAL.soft0+BAL.softA*a)*(1+.35*S.prestige);return{hp:u.hp*e,dmg:u.dmg*e,range:u.range,speed:u.speed*.95,rate:u.rate*1.05,cost:u.cost,h:u.h}}
function battleStart(a,l){window.scene='battle';stage.classList.add('kampf');const A=AGES[a],boss=l===LEVELS_PER_AGE-1;menuDraw=null;menuBg=null;
 const keksRate=BAL.kRate*Math.pow(BAL.kUpgX,S.upg.keks)*goldF()*(1+a*BAL.kAge);
 const pHP=Math.round(BAL.pHP*AGEF(a)*Math.pow(BAL.upBurgX,S.upg.burg)*goldF()),eHP=Math.round(BAL.eHP*AGEF(a)*Math.pow(BAL.eHPAge,a)*(1+BAL.eHPL*l)*(1+.35*S.prestige)*(boss?BAL.bossHP:1));
 battle={a,l,A,boss,t:0,units:[],proj:[],parts:[],texts:[],pHP,pMax:pHP,eHP,eMax:eHP,keks:BAL.kStart+5*a,keksMax:BAL.kMax+40*a+8*S.upg.keks,keksRate,
  eQ:[],eWave:0,eNext:BAL.wFirst,spez:0,spezMax:Math.max(12,26-.5*S.upg.spez),bossSpawned:false,over:false,earned:0,laughs:0,
  cream:{p:[],e:[]},avAnim:0,shake:0,started:false};
 /* UI */
 const bar=mk('div','',ui,{position:'absolute',left:0,right:0,bottom:0,height:'180px',background:'linear-gradient(rgba(60,30,10,0),rgba(60,30,10,.45))'});
 const jar=mk('div','',ui,{position:'absolute',left:'30px',bottom:'24px',width:'210px',height:'150px',borderRadius:'36px',background:'#fff8e8',boxShadow:'0 7px 0 #c99b5a',display:'flex',alignItems:'center',justifyContent:'center',gap:'6px',fontSize:'52px'});
 jar.innerHTML='<img src="img/ui_keks.webp" style="height:84px"><span id="kNum">0</span>';
 const jb=mk('div','bar',jar,{position:'absolute',left:'16px',right:'16px',bottom:'12px',height:'14px'});jb.innerHTML='<i id="kBar" style="width:0;background:linear-gradient(#ffcf6b,#e89a2b)"></i>';
 battle.btns=[0,1,2].map(i=>{const st=unitStats('p',a,i,0);const b=mk('button','',ui,{position:'absolute',left:(300+i*250)+'px',bottom:'20px',width:'220px',height:'170px',borderRadius:'36px',background:'#fff8e8',boxShadow:'0 8px 0 #c99b5a',padding:0,overflow:'visible'});
  const im=mk('img','',b,{position:'absolute',left:'50%',bottom:'44px',height:'150px',transform:'translateX(-50%)'});im.src='img/'+A.id+'_k'+(i+1)+'.webp';b.im=im;
  const c=mk('div','',b,{position:'absolute',left:0,right:0,bottom:'6px',fontSize:'38px',display:'flex',justifyContent:'center',alignItems:'center',gap:'4px'});c.innerHTML='<img src="img/ui_keks.webp" style="height:40px">'+st.cost;
  b.ubar=mk('div','ubar',b,{height:'0%'});b.insertBefore(b.ubar,b.firstChild);b.cost=st.cost;b.onpointerdown=e=>{e.preventDefault();spawnP(i)};return b});
 const sp=mk('button','',ui,{position:'absolute',left:'1060px',bottom:'20px',width:'170px',height:'170px',borderRadius:'50%',background:'conic-gradient(#ffd45c 0deg,#eee 0deg)',boxShadow:'0 8px 0 #b36d00',fontSize:'90px',padding:0});sp.textContent='✨';battle.spBtn=sp;sp.onpointerdown=e=>{e.preventDefault();useSpecial()};
 const home=mk('button','rb',ui,{left:'30px',top:'24px'});home.textContent='🏠';home.onclick=()=>{sfx('tipp');askHome()};
 const lv=mk('div','pill',ui,{left:'50%',top:'24px',transform:'translateX(-50%)',fontSize:'40px'});lv.textContent=A.name+' · '+(boss?'Boss':'Level '+(l+1));
 /* Album: eigene Figuren sehen */
 for(let i=1;i<=3;i++)S.album[A.id+'_k'+i]=1;save();
 music(boss?'boss':'kampf');
 const g=GEN;(async()=>{if(!S.st.battles){await say('intro3');if(g!==GEN)return;say('intro4')}else say('start');stat('battles');battle&&(battle.started=true)})();battle.started=true}
function askHome(){const B=battle;if(B&&B.over){document.querySelectorAll('.panel').forEach(x=>x.remove());go(mapScreen);return}if(!B||document.querySelector('.ask'))return;B.paused=true;const d=mk('div','ask',ui);const q=mk('div','q',d);q.textContent='🏠 Zurück zur Karte?';const r=mk('div','row',d);
 const ja=mk('button','ja',r);ja.textContent='✔';const ne=mk('button','nein',r);ne.textContent='✖';
 ja.onclick=()=>{sfx('tipp');if(B.earned>0){S.stars+=B.earned;stat('starsTotal',B.earned);save()}B.over=true;go(mapScreen)};ne.onclick=()=>{sfx('tipp');d.remove();B.paused=false}}
function spawnP(i){const B=battle;if(!B||B.over||B.paused)return;const st=unitStats('p',B.a,i,0);if(B.keks<st.cost){sfx('boing',.6);const b=B.btns[i];b.classList.remove('shake');void b.offsetWidth;b.classList.add('shake');return}
 B.keks-=st.cost;sfx('plopp',.7,rnd(.9,1.1));stat('sent');B.units.push(newUnit('p',i,st));}
const LANES=[-96,-64,-34,-4,24],LORD=[2,0,4,1,3];
function newUnit(side,type,st,boss){const B=battle;const k=side==='p'?B.A.id+'_k'+(type+1):(boss?B.A.id+'_boss':B.A.id+'_w'+(type+1));
 B.ln=B.ln||{p:0,e:0};const lane=boss?4:LORD[(B.ln[side]++)%5];const x=side==='p'?PX+190:EX-190;
 AN.dust(B,x,GROUND+LANES[lane],5,null,side==='p'?-1:1);
 return{side,type,k,x,hp:st.hp,max:st.hp,dmg:st.dmg,range:boss?160:st.range,speed:st.speed*(boss?.55:1),rate:st.rate,cd:rnd(.2,.5),h:boss?440:st.h,state:'walk',lt:0,ph:rnd(0,6),boss:!!boss,flash:0,hitT:0,kb:0,spT:.3,lane,y:GROUND+LANES[lane],at:null,waitT:0,hip:type===1?.6:type===2?.58:.62,hbT:0}}
function enemyAI(dt){const B=battle,l=B.l,a=B.a;
 /* Wellen: alle paar Sekunden eine kleine Gruppe, mit dem Level dichter */
 B.eNext-=dt;if(B.eNext<=0){B.eWave++;const n=Math.max(1,BAL.w0+Math.floor(l*BAL.wL+(B.eWave>2&&l>1?BAL.wX:0))-(B.t>BAL.tired+30?1:0));
  const pool=[[0,0,0,1],[0,0,1],[0,0,1,1],[0,0,1,1,B.eWave%2?0:2],[0,1,1,0,B.eWave%2?0:2],[0,0,1,1,B.eWave%2?0:2]][l];
  for(let i=0;i<n;i++)B.eQ.push({t:i*BAL.wSpace,type:pick(pool)});
  if(B.eWave>=2&&B.eWave%BAL.fEvery===0){const nf=BAL.fN+Math.floor(l*BAL.fNL);for(let i=0;i<nf;i++)B.eQ.push({t:n*BAL.wSpace+.4+i*.5,type:0,dash:1})}
  const tired=B.t>BAL.tired?1+(B.t-BAL.tired)/BAL.tiredK:1;B.eNext=Math.max(BAL.wGapMin,BAL.wGap-BAL.wGapL*l-.1*a)*rnd(.9,1.1)*tired}
 for(const q of B.eQ)q.t-=dt;
 B.eQ.sort((x,y)=>x.t-y.t);while(B.eQ.length&&B.eQ[0].t<=0){const q=B.eQ.shift();const st=unitStats('e',a,q.type,l);if(q.dash){st.hp*=BAL.fHP;st.dmg*=BAL.fDmg;st.speed*=BAL.fSpeed}const nu=newUnit('e',q.type,st);if(q.dash){nu.dash=1;if(!B.fSaid){B.fSaid=1;banner('💨 Flitzer!')}}B.units.push(nu);S.album[B.A.id+'_w'+(q.type+1)]=1}
 if(B.boss&&!B.bossSpawned&&B.t>BAL.bossT){B.bossSpawned=true;const bs=unitStats('e',a,2,l);const bk=Math.min(1,BAL.boss0+BAL.bossA*a);bs.hp*=BAL.bossHPm*bk;bs.dmg*=BAL.bossDmgm*bk;B.units.push(newUnit('e',2,bs,true));S.album[B.A.id+'_boss']=1;sfx('boss');say('boss_kommt');music('boss');banner('👑 Der Boss kommt! 👑');B.qk=14}}
function useSpecial(){const B=battle;if(!B||B.over||B.spez<B.spezMax||B.paused){sfx('boing',.5);return}const foes=B.units.filter(u=>u.side==='e'&&u.state!=='laugh');if(!foes.length){sfx('boing',.5);toast('ui_spezial','Warte auf die Waschbären!');return}
 stopSay();B.spez=0;stat('specials');B.avAnim=1;B.flashW=.8;sfx('konfetti');sfx('jubel',.6);banner('✨ Torten-Regen! ✨');
 for(let i=0;i<46;i++)B.parts.push({kind:'blob',x:rnd(700,1900),y:rnd(-60,120),vx:rnd(-120,120),vy:rnd(50,260),r:rnd(7,13),col:pick(['#ff6b8b','#ffd45c','#6fc6ff','#7fdc5a','#c58bff']),t:0,life:2});
 const pw=(1+.12*S.upg.spez)*goldF();const front=Math.min(...foes.map(u=>u.x));const N=12;
 for(let i=0;i<N;i++){setTimeout(()=>{if(!battle||battle!==B||B.over)return;if(i<2){throwProj(0,0,EX+rnd(-60,60),unitStats('p',B.a,2,0).dmg*1.5*pw,true);return}const tx=front-60+(i-2)/(N-3)*Math.max(200,EX-160-front)+rnd(-40,40);throwProj(0,0,tx,0,true,{area:110,pw})},i*110)}}
function throwProj(x,y,target,dmg,rain,opt){const B=battle;const isU=typeof target==='object';const tx=isU?target.x:target,ty=isU?target.y-target.h*.5:GROUND-190,gy=isU?target.y:GROUND+10;
 const d=Math.abs(tx-x);let T=clamp(d/760,.45,.95),arc=clamp(d*.33,120,330);if(rain){x=tx-rnd(160,380);y=-90;T=.8;arc=60}
 if(opt&&opt.area){B.proj.push({x0:x,y0:y,x1:tx,y1:GROUND-120,gy:GROUND,t:0,T,arc,target:null,dmg:0,area:opt.area,pw:opt.pw,rot:rnd(0,6),spin:rnd(6,10),sz:96,side:'p'});sfx('wurf',.3,rnd(.9,1.2));return}
 B.proj.push({x0:x,y0:y,x1:tx,y1:ty,gy,t:0,T,arc,target,dmg,rot:rnd(0,6),spin:(tx>x?1:-1)*rnd(6,10),sz:rain?84:72,side:rain?'p':(isU&&target.side==='e'?'p':'e')});sfx('wurf',.4,rnd(.9,1.2))}
function hitUnit(u,d,src){if(u.state==='laugh')return;u.hp-=d;u.flash=.15;u.hitT=.28;u.hbT=1.5;u.kb=src?(src.boss?34:src.type===2?24:14):12;if(u.hp<=0){u.state='laugh';u.lt=0;const B=battle;
  if(u.side==='e'){B.laughs++;stat('laughs');const g=Math.round((u.boss?60:(2+u.type*2))*BAL.rLaugh*Math.pow(BAL.rAgeX,B.a)*(1+.1*B.l)*(1+.5*S.prestige));B.earned+=g;flyStars(u.x,GROUND-u.h*.6,Math.min(6,1+Math.round(g/6)));sfx(pick(['wkicher1','wkicher2']),.6)}
  else sfx(pick(['kicher1','kicher2','kicher3']),.6);
  if(B.texts.length<2)B.texts.push({x:u.x,y:u.y-u.h*.9,t:0,s:pick(['Hihi!','Haha!','Hihihi!','Kicher!','Huhu!'])})}}
function flyStars(x,y,n){const B=battle;for(let i=0;i<n;i++)B.parts.push({kind:'star',x,y,vx:rnd(-150,150),vy:rnd(-520,-320),t:0,life:1.2+i*.05})}
function splat(x,y,col,n=10,gy){const B=battle;for(let i=0;i<n;i++)B.parts.push({kind:'blob',x,y,vx:rnd(-260,260),vy:rnd(-420,-100),r:rnd(7,17),col,t:0,life:rnd(.5,.9)});B.parts.push({kind:'ring',x,y,r:70,col:'#fff',t:0,life:.3});
 if(gy!=null)B.parts.push({kind:'decal',x:x+rnd(-20,20),y:gy+rnd(-3,3),r:rnd(30,46),col,t:0,life:2.2,o:[rnd(-.9,.9),rnd(-.9,.9),rnd(-.9,.9),rnd(-1,1),rnd(-1,1),rnd(-1,1)]});AN.limit(B)}
function creamCastle(side,frac){const B=battle;const list=B.cream[side];const want=Math.floor(frac*42);while(list.length<want)list.push({x:rnd(.12,.88),y:rnd(.15,.95),r:rnd(.08,.16),c:pick([B.A.splat,'#fff6e8','#ffd1ea'])});const cc=B._co&&B._co[side];if(cc)cc._n=-1}
function battleStep(dt){const B=battle;if(!B)return;dt=Math.min(dt,.05);if(B.paused){drawBattle();return}if(!B.over){
  B.defCd=(B.defCd||0)-dt;if(B.defCd<=0){let tg=null;for(const u of B.units)if(u.side==='e'&&u.state!=='laugh'&&u.x<PX+BAL.defRange&&(!tg||u.x<tg.x))tg=u;if(tg){B.defCd=BAL.defRate;B.avAnim=.6;throwProj(PX+150,GROUND-190,tg,unitStats('p',B.a,1,0).dmg*BAL.defDmg*(1+.06*S.upg.burg))}else B.defCd=.2}
 B.t+=dt;B.keks=Math.min(B.keksMax,B.keks+B.keksRate*dt);B.spez=Math.min(B.spezMax,B.spez+dt);if(B.spez>=B.spezMax&&!B.spezSaid){B.spezSaid=true;if(!S.st.specials)say('spezial')}if(B.spez<B.spezMax)B.spezSaid=false;enemyAI(dt)}
 /* Einheiten */
 const P=B.units.filter(u=>u.side==='p'&&u.state!=='laugh'),E=B.units.filter(u=>u.side==='e'&&u.state!=='laugh');
 const findTgt=(u,dir,foes)=>{let tgt=null,dist=1e9;for(const f of foes){if(f.dash&&f.x>PX+420)continue;const d=(f.x-u.x)*dir;if(d>-30&&d<dist){dist=d;tgt=f}}return[tgt,dist]};
 for(const u of B.units){u.flash=Math.max(0,u.flash-dt);u.hbT=Math.max(0,(u.hbT||0)-dt);u.hitT=Math.max(0,u.hitT-dt);u.spT=Math.max(0,u.spT-dt);
  if(u.state==='laugh'){u.lt+=dt;continue}
  if(B.over){u.at=null;u.state='wait';continue}
  const dir=u.side==='p'?1:-1,foes=u.side==='p'?E:P,fr=u.side==='p'?P:E;
  u.y+=(GROUND+LANES[u.lane]-u.y)*Math.min(1,dt*5);
  /* laufender Angriff: im Auslöse-Moment wirken */
  if(u.at!=null){u.cd-=dt;const pr=u.at;u.at+=dt/u.atD;u.state='fight';if(pr<u.rel&&u.at>=u.rel)doAttack(u,dir,foes);if(u.at>=1)u.at=null;continue}
  const [tgt,dist]=u.dash?[null,1e9]:findTgt(u,dir,foes);
  const castleD=u.side==='p'?EFRONT-u.x:u.x-PFRONT;const reach=u.range+(tgt&&tgt.boss?60:0)-(u.type===1&&!u.boss?u.lane*16:0);
  let action=null;if(tgt&&dist<=reach)action='unit';else if(castleD<=u.range)action='castle';
  if(!action){/* Abstand zu Freunden in der eigenen Spur halten */
   let blocked=false;const gw=x=>x.boss?160:x.type===2?118:90;if(!u.dash)for(const f of fr){if(f===u||f.state==='walk')continue;const dl=Math.abs(f.lane-u.lane);const G=(gw(u)+gw(f))/2;const big=u.boss||f.boss;const gap=dl===0?G*BAL.gapSame:big?G*.5:dl===1?G*BAL.gapAdj:0;const d=(f.x-u.x)*dir;if(d>0&&d<gap){blocked=true;break}}
   if(!blocked){u.x+=dir*u.speed*dt;u.state='walk';u.waitT=0;const pr=u.ph;u.ph+=dt*u.speed*(u.boss?.075:u.type===2?.11:.1);
    if(Math.floor(pr/Math.PI)!==Math.floor(u.ph/Math.PI)){/* Schritt */if(u.boss){B.qk=Math.max(B.qk||0,5);AN.dust(B,u.x,u.y,6,null,dir);sfx('bonk',.25,.55)}else if(Math.random()<.6)AN.dust(B,u.x-dir*u.h*.15,u.y,1,null,dir)}}
   else{u.state='wait';u.waitT+=dt;if(u.waitT>.6){u.waitT=0;/* in eine freiere Spur drängeln */
     const free=L=>{let m=400;for(const f of fr){if(f===u||f.lane!==L)continue;const d=(f.x-u.x)*dir;if(d>-40&&d<m)m=Math.max(0,d)}return m};
     let best=u.lane,bv=free(u.lane);for(const L of [u.lane-1,u.lane+1,u.lane-2,u.lane+2]){if(L<0||L>4)continue;const v=free(L);if(v>bv+30){bv=v;best=L}}u.lane=best}}}
  else{u.state='fight';u.cd-=dt;if(u.cd<=0){u.cd=u.rate;const th=u.type===1&&!u.boss;u.atype=th?'throw':'melee';u.atD=th?.5:u.boss?.62:.42;u.rel=th?.55:.45;u.at=0;u.pa={action,tgt}}}}
 B.units=B.units.filter(u=>!(u.state==='laugh'&&u.lt>2.1));
 /* Geschosse */
 for(const p of B.proj){p.t+=dt;if(p.t>=p.T&&!p.done){p.done=true;const tg=p.target;const tx=p.x1;
   if(p.area){let n=0;for(const u of B.units)if(u.side==='e'&&u.state!=='laugh'&&Math.abs(u.x-tx)<p.area){hitUnit(u,u.max*(u.boss?.1:.5)*p.pw);n++}splat(tx,GROUND-100,B.A.splat,12,GROUND);B.qk=Math.max(B.qk||0,4);sfx(pick(['splat1','splat2']),.5,rnd(.9,1.15))}
   else if(typeof tg==='object'&&tg&&tg.state!=='laugh'&&Math.abs(tg.x-tx)<170){hitUnit(tg,p.dmg);splat(tg.x,tg.y-tg.h*.5,B.A.splat,9,tg.y);sfx(pick(['splat1','splat2']),.45,rnd(.9,1.15))}
   else if(typeof tg==='number'){castleHit(tg>960?'e':'p',p.dmg,tg)}else{splat(tx,p.gy-8,B.A.splat,6,p.gy)}}}
 B.proj=B.proj.filter(p=>!p.done);
 /* Partikel */
 for(const q of B.parts){q.t+=dt;if(q.vx!=null){q.x+=q.vx*dt;q.y+=q.vy*dt;if(!q.nog)q.vy+=(q.g||900)*dt;else{q.vx*=.92;q.vy*=.92}}}B.parts=B.parts.filter(q=>q.t<q.life);
 for(const t of B.texts)t.t+=dt;B.texts=B.texts.filter(t=>t.t<1.2);
 B.qk=Math.max(0,(B.qk||0)-dt*24);B.flashW=Math.max(0,(B.flashW||0)-dt*2.2);
 B.shake=Math.max(0,B.shake-dt*30);B.avAnim=Math.max(0,B.avAnim-dt*1.5);
 drawBattle();updBattleUI()}
function doAttack(u,dir,foes){const B=battle;let {action,tgt}=u.pa||{};
 if(action==='unit'&&(!tgt||tgt.state==='laugh')){let best=null,bd=1e9;for(const f of foes){const d=(f.x-u.x)*dir;if(d>-30&&d<=u.range+40&&d<bd){bd=d;best=f}}tgt=best;if(!tgt){const cd=u.side==='p'?EFRONT-u.x:u.x-PFRONT;action=cd<=u.range+20?'castle':null}}
 const cx=u.side==='p'?EFRONT+80:PFRONT-80;
 if(u.atype==='throw'){const e=AN.get(u.k,u.h);const hx=u.x+dir*(e?e.w*.3:50),hy=u.y-u.h*.74;if(action==='unit')throwProj(hx,hy,tgt,u.dmg);else if(action==='castle')throwProj(hx,hy,cx,u.dmg);return}
 if(action==='unit'){hitUnit(tgt,u.dmg,u);const px=(u.x+tgt.x)/2,py=u.y-u.h*.5;B.parts.push({kind:'puff',x:px,y:py,t:0,life:.35});
  if(u.type===0)for(let i=0;i<3;i++)B.parts.push({kind:'feather',x:px+rnd(-20,20),y:py+rnd(-20,10),vx:rnd(-60,60),vy:rnd(-160,-60),g:160,ph:rnd(0,6),t:0,life:rnd(.9,1.3)});
  if(u.boss)B.qk=Math.max(B.qk||0,7);sfx('bonk',.35,rnd(.9,1.2));AN.limit(B)}
 else if(action==='castle'){castleHit(u.side==='p'?'e':'p',u.dmg,u.x+dir*u.range);B.parts.push({kind:'puff',x:u.x+dir*u.range*.8,y:u.y-u.h*.5,t:0,life:.35})}}
function castleHit(side,d,x){const B=battle;if(B.over)return;if(side==='e'){B.eHP-=d;stat('castlehits');splat(x,GROUND-200,B.A.splat,10);sfx('burg',.5);creamCastle('e',1-B.eHP/B.eMax);if(B.eHP<=0)endBattle(true)}
 else{B.pHP-=d;B.shake=8;splat(x,GROUND-200,B.A.splat,10);sfx('burg',.5);creamCastle('p',1-B.pHP/B.pMax);if(B.pHP<=0)endBattle(false)}}
function updBattleUI(){const B=battle;$('#kNum')&&($('#kNum').textContent=Math.floor(B.keks));$('#kBar')&&($('#kBar').style.width=(B.keks/B.keksMax*100)+'%');
 B.btns.forEach(b=>{const okk=B.keks>=b.cost;if(b._ok!==okk){b._ok=okk;b.im.style.filter=okk?'none':'grayscale(.75) brightness(.85)';b.style.background=okk?'#fff8e8':'#e9dfcb';b.style.transform=okk?'scale(1.04)':'none'}const f=okk?0:Math.round(B.keks/b.cost*50)*2;if(b._f!==f){b._f=f;b.ubar.style.height=f+'%'}});
 const k=B.spez/B.spezMax,kq=Math.round(k*60);if(B._kq!==kq){B._kq=kq;B.spBtn.style.background=`conic-gradient(#ffd45c ${kq*6}deg,#e9dfcb ${kq*6}deg)`;B.spBtn.classList.toggle('pulse',k>=1)}}
/* Zeichnen */
function drawUnitImg(c,k,x,y,h,flip,rot,alpha=1,flash=0){const im=img(k);if(!ok(im))return;const w=h*im.naturalWidth/im.naturalHeight;c.save();c.globalAlpha=alpha;c.translate(x,y);if(rot)c.rotate(rot);if(flip)c.scale(-1,1);c.drawImage(im,-w/2,-h,w,h);c.restore()}
const FACE={};/* Bilder, die falsch herum schauen: wird in fit.js gesetzt */
function drawCastle(c,side){const B=battle;const k=B.A.id+(side==='p'?'_burg_k':'_burg_w');const im=img(k);const x=side==='p'?PX:EX,h=440;if(!ok(im))return;const w=h*im.naturalWidth/im.naturalHeight;
 const off=B._co||(B._co={});let oc=off[side];if(!oc){oc=off[side]=document.createElement('canvas');oc.width=Math.round(w);oc.height=h;oc._n=-1}
 if(oc._n!==B.cream[side].length){oc._n=B.cream[side].length;const g=oc.getContext('2d');g.clearRect(0,0,oc.width,oc.height);g.drawImage(im,0,0,oc.width,oc.height);g.globalCompositeOperation='source-atop';
 for(const b of B.cream[side]){const bx=b.x*oc.width,by=b.y*h,br=b.r*oc.width;g.fillStyle=b.c;g.beginPath();g.ellipse(bx,by,br,br*.75,0,0,7);g.fill();g.fillStyle='rgba(255,255,255,.6)';g.beginPath();g.ellipse(bx-br*.3,by-br*.25,br*.3,br*.18,0,0,7);g.fill();
  for(let i=0;i<4;i++){const an=b.x*50+i*1.7,rr2=br*.55;g.fillStyle=['#ff6b8b','#ffd45c','#6fc6ff','#7fdc5a'][i];g.save();g.translate(bx+Math.cos(an)*rr2,by+Math.sin(an)*rr2*.6);g.rotate(an);g.fillRect(-7,-2.5,14,5);g.restore()}}
 g.globalCompositeOperation='source-over'}const sh=side==='p'?Math.sin(performance.now()/30)*B.shake:0;c.drawImage(oc,x-w/2+sh,GROUND+20-h,w,h)}
function drawBattle(){const B=battle,c=ctx;c.save();if(B.qk>0)c.translate(Math.sin(performance.now()/23)*B.qk,Math.cos(performance.now()/31)*B.qk*.6);
 const bg=img(B.A.id+'_bg');if(ok(bg)){if(B.qk>0)c.drawImage(bg,-12,-8,1944,1096);else c.drawImage(bg,0,0)}else{c.fillStyle=B.A.col;c.fillRect(-12,-8,1944,1096)}
 drawCastle(c,'p');drawCastle(c,'e');AN.drawParts(c,B.parts,true);
 /* Avatar neben unserer Burg */
 const t=performance.now()/1000;drawAvatar(c,PX+120,GROUND+30,210,S.av,S.outfit,{rot:Math.sin(t*3)*.03-(B.avAnim>0?Math.sin(B.avAnim*Math.PI)*.25:0),sq:B.avAnim>0?Math.sin(B.avAnim*Math.PI)*.06:0});
 /* Burg-Balken */
 hpBar(c,PX-130,GROUND-470,260,B.pHP/B.pMax,'#6fc6ff');hpBar(c,EX-130,GROUND-470,260,B.eHP/B.eMax,'#ff8a7a');
 /* Einheiten sortiert nach y (hinten zuerst) */
 const us=B.units.slice().sort((a,b)=>(a.boss&&a.state!=='laugh'?1e4:a.y)-(b.boss&&b.state!=='laugh'?1e4:b.y)||(a.state==='laugh')-(b.state==='laugh'));
 for(const u of us)AN.drawUnit(c,u,t);
 /* Geschosse */
 const pim=img(B.A.proj);for(const p of B.proj)AN.drawProj(c,p,pim);
 /* Partikel */
 AN.drawParts(c,B.parts,false);
 c.font='700 34px Fredoka';c.textAlign='center';c.textBaseline='middle';for(const t of B.texts){const k=t.t/1.2;c.globalAlpha=1-Math.max(0,k-.7)/.3;const sc=Math.min(1,t.t*8);const y=t.y-t.t*40;c.save();c.translate(t.x,y);c.scale(sc,sc);const w=c.measureText(t.s).width+36;c.fillStyle='#fff';rr(c,-w/2,-30,w,60,30);c.fill();c.beginPath();c.moveTo(-12,28);c.lineTo(0,46);c.lineTo(10,28);c.fill();c.fillStyle='#7a3a1c';c.fillText(t.s,0,2);c.restore();c.globalAlpha=1}c.textBaseline='alphabetic';
 drawBossBar(c);c.restore();
 if(B.flashW>0){c.fillStyle='rgba(255,255,255,'+Math.min(.7,B.flashW)+')';c.fillRect(0,0,1920,1080)}}
function drawBossBar(c){const B=battle;const bs=B.units.find(u=>u.boss&&u.state!=='laugh');if(!bs)return;const w=720,x=960-w/2,y=118;const ic=AN.get(bs.k,90);
 c.fillStyle='rgba(40,20,8,.55)';rr(c,x-8,y-8,w+16,48,24);c.fill();c.fillStyle='#fff';rr(c,x,y,w,32,16);c.fill();c.fillStyle='#ff6a5a';{const fw=w*clamp(bs.hp/bs.max,0,1);if(fw>.5){rr(c,x,y,fw,32,Math.min(16,fw/2));c.fill()}};
 if(ic)c.drawImage(ic.cv,x-ic.w*.55,y-46,ic.w,ic.h);c.font='700 30px Fredoka';c.textAlign='center';c.fillStyle='#fff';c.lineWidth=6;c.strokeStyle='rgba(60,25,10,.8)';c.strokeText(B.A.boss,960,y+27);c.fillText(B.A.boss,960,y+27)}
function hpBar(c,x,y,w,f,col,h=24){c.fillStyle='rgba(0,0,0,.35)';rr(c,x-3,y-3,w+6,h+6,h/2+3);c.fill();c.fillStyle='#fff';rr(c,x,y,w,h,h/2);c.fill();const fw=w*clamp(f,0,1);if(fw>.5){c.fillStyle=col;rr(c,x,y,fw,h,Math.min(h/2,fw/2));c.fill()}}
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
/* Ende */
async function endBattle(won){const B=battle;if(B.over)return;B.over=true;const a=B.a,l=B.l;B.btns.forEach(b=>b.style.pointerEvents='none');
 let torten=0;if(won){torten=B.pHP/B.pMax>.66?3:B.pHP/B.pMax>.33?2:1;const k=lvKey(a,l);const first=!S.lv[k];S.lv[k]=Math.max(S.lv[k]||0,torten);
  const bonus=Math.round((BAL.rWin+BAL.rWinL*l)*Math.pow(BAL.rAgeX,a)*(first?2:1)*(1+.5*S.prestige));B.earned+=bonus;stat('wins');if(torten===3)stat('three');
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
 row.style.alignItems='center';
 if(!won){const w=mk('button','big blau pulse',row,{position:'relative',fontSize:'64px',padding:'26px 60px'});w.textContent='🔧 Werkstatt';w.onclick=()=>{ov.remove();go(mapScreen,{shop:1})}}
 let go2=null;if(won){go2=mk('button','big pulse',row,{position:'relative',fontSize:'64px',padding:'26px 60px'});go2.textContent=B.nextAge!=null?'⏩ Zeitmaschine':(nxt?'▶ Weiter':'🗺 Karte')}
 const again=mk('button','big gelb',row,{position:'relative',fontSize:'38px',padding:'14px 30px'});again.textContent='↻ Nochmal';again.onclick=()=>{ov.remove();go(battleStart,a,l)};
 if(go2)
 go2.onclick=()=>{ov.remove();if(B.nextAge!=null)go(timeMachine,B.nextAge);else if(nxt)go(battleStart,nxt[0],nxt[1]);else go(mapScreen)};
 const g=GEN;if(won){await say(B.boss?'boss_weg':pick(['sieg','sieg2']));if(g===GEN&&torten===3)say('drei')}else say('verloren');
 if(B.newItem&&g===GEN)setTimeout(()=>{if(g===GEN)say('neu_kleid')},2500)}
/* ---------- Start ---------- */
addEventListener('pointerdown',()=>{if(AC&&AC.state==='suspended')AC.resume()},true);
stage.addEventListener('pointerdown',e=>{if(!e.target.closest('button'))stopSay()});
window.__tt={S,go,battleStart,mapScreen,get battle(){return battle},save,AGES,battleStep,spawnP,useSpecial,UPG,upgCost,unitStats,endBattle,get UMAX(){return UMAX}};
titleScreen();
