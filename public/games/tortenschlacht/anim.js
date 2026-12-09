/* Tortenschlacht – Animationen für die Schlacht (prozedural aus Einzelbildern) */
'use strict';
const AN={};
/* ---- Sprite-Cache: Bild in Anzeigegröße + weiße Silhouette (für Treffer-Aufblitzen) ---- */
AN.cache={};
AN.get=function(k,h){const key=k+'@'+Math.round(h);let e=AN.cache[key];if(e)return e;const im=img(k);if(!ok(im))return null;
 const w=Math.max(1,Math.round(h*im.naturalWidth/im.naturalHeight)),H=Math.max(1,Math.round(h));
 const cv=document.createElement('canvas');cv.width=w;cv.height=H;const g=cv.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(im,0,0,w,H);
 const wh=document.createElement('canvas');wh.width=w;wh.height=H;const g2=wh.getContext('2d');g2.drawImage(cv,0,0);g2.globalCompositeOperation='source-in';g2.fillStyle='#fff';g2.fillRect(0,0,w,H);
 e={cv,wh,w,h:H};AN.cache[key]=e;return e};
/* Bild zeichnen: Füße bei (0,0), legs = Beinschwung (-1..1) bei geteiltem Sprite */
AN.blit=function(c,src,w,h,legs,hip){if(!legs){c.drawImage(src,-w/2,-h);return}
 /* weiche Verformung statt Schnitt: Unterkörper in feine Streifen, jeder Streifen leicht versetzt und gespreizt */
 const hy=Math.round(h*Math.min(hip,.62));c.drawImage(src,0,0,w,hy+1,-w/2,-h,w,hy+1);
 const lh=h-hy,N=12,sh=lh/N;
 for(let i=0;i<N;i++){const k=(i+.5)/N,kk=k*k;const dx=legs*lh*.16*kk;const sw=1+Math.abs(legs)*.09*kk;const y0=hy+i*sh;
  c.drawImage(src,0,y0,w,sh+1.2,-w/2*sw+dx,-lh+i*sh,w*sw,sh+1.2)}};
const ease=x=>x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2;
/* ---- Einheit zeichnen ---- */
AN.drawUnit=function(c,u,t){const e=AN.get(u.k,u.h);if(!e)return;const dir=u.side==='p'?1:-1;
 const persp=1+(u.y-GROUND)/650;/* weiter vorne = etwas größer */
 let ox=0,oy=0,rot=0,sx=1,sy=1,legs=0,al=1;const split=!u.boss;const lamp=u.type===2?.55:1;
 if(u.state==='walk'){const s=Math.sin(u.ph);
  if(split&&u.type===2){legs=s*lamp;oy=-Math.abs(Math.sin(u.ph))*u.h*.06;rot=dir*.03+Math.sin(u.ph)*dir*.07;sy=1+Math.cos(u.ph*2)*.03;sx=1-Math.cos(u.ph*2)*.02}
  else if(split){legs=s;oy=-Math.abs(Math.cos(u.ph))*u.h*.045;rot=dir*.07+Math.sin(u.ph*2)*.015;const c2=Math.cos(u.ph*2);sy=1+c2*.025;sx=1-c2*.02}
  else if(u.boss){oy=-Math.abs(Math.sin(u.ph))*u.h*.04;rot=Math.sin(u.ph)*.05;const c2=Math.cos(u.ph*2);sy=1-Math.max(0,c2)*.05;sx=1+Math.max(0,c2)*.04}
  else{/* Reiter: Galopp-Wippen */oy=-Math.abs(Math.sin(u.ph))*u.h*.07;rot=dir*.04+Math.sin(u.ph)*dir*.09;sy=1+Math.cos(u.ph*2)*.03;sx=1-Math.cos(u.ph*2)*.02}}
 else if(u.state==='wait'||u.state==='fight'){/* Atmen / ungeduldiges Hüpfen */
  const b=Math.sin(t*3.2+u.ph);sy=1+b*.018;sx=1-b*.012;
  if(u.state==='wait'){oy=-Math.max(0,Math.sin(t*7+u.ph*2))*7;rot=Math.sin(t*2.2+u.ph)*.035}
  else rot=Math.sin(t*2+u.ph)*.02}
 /* hintere Spuren etwas versetzt (kein Turm) */
 if(!u.boss&&u.state!=='laugh')ox-=dir*(4-u.lane)*12;
 /* Nahkämpfer halten beim Kampf etwas Abstand (sieht besser aus) */
 if(u.state==='fight'&&(u.type!==1||u.boss))ox-=dir*(u.boss?30:22);
 /* Angriff */
 if(u.at!=null){const k=u.at,R=u.rel;
  if(u.atype==='throw'){if(k<R){const q=ease(k/R);rot+=-dir*.32*q;ox+=-dir*10*q;sy*=1-.06*q;sx*=1+.04*q}
   else{const f=(k-R)/(1-R);const q=Math.sin((1-f)*Math.PI*.5);rot+=dir*.3*q*(1-f*.3)-(1-q)*0;ox+=dir*14*q;sy*=1+.04*q}}
  else{const bs=u.boss?.6:1;if(k<R){const q=ease(k/R);rot+=-dir*.22*q*bs;ox+=-dir*14*q;sy*=1-.05*q}
   else if(k<R+.22){const f=(k-R)/.22;ox+=dir*(-14+52*Math.sin(f*Math.PI*.5))*bs;rot+=dir*.26*Math.sin(f*Math.PI*.5)*bs;sx*=1+.06*f;sy*=1-.04*f}
   else{const f=(k-R-.22)/(1-R-.22);ox+=dir*38*(1-ease(f))*bs;rot+=dir*.26*(1-ease(f))*bs}}}
 /* Treffer: Stauchen + Rückstoß */
 if(u.hitT>0){const q=u.hitT/.28;ox+=-dir*u.kb*q;sx*=1+.1*q;sy*=1-.1*q;rot+=-dir*.08*q}
 /* Erscheinen */
 if(u.spT>0){const q=1-u.spT/.3;const s=.5+.5*Math.min(1,q*1.15)-Math.max(0,q-.87)*.4;sx*=s;sy*=s}
 /* Lachen: umkippen und wegrollen */
 if(u.state==='laugh'){const L=u.lt;const fall=Math.min(1,L/.35);rot=-dir*(1.25*ease(fall))+Math.sin(L*28)*.07*fall;
  oy=-Math.abs(Math.sin(L*14))*10*fall-(L<.35?Math.sin(fall*Math.PI)*40:0);ox=-dir*Math.max(0,L-.5)*140;al=clamp(2.1-L,0,1);legs=split?Math.sin(L*25)*.8*fall:0}
 /* Schatten */
 const sw=e.w*.42*persp*(1-Math.min(.4,-oy/120));c.globalAlpha=.22*al;c.fillStyle='#2a1a08';c.beginPath();c.ellipse(u.x+ox,u.y+3,sw,sw*.18,0,0,7);c.fill();c.globalAlpha=1;
 if(u.dash&&u.state==='walk'){c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=6;c.lineCap='round';for(let i=0;i<3;i++){const yy=u.y-u.h*(.25+i*.22);const xx=u.x-dir*(e.w*.45+i*8);c.beginPath();c.moveTo(xx,yy);c.lineTo(xx-dir*(50+((t*400+i*37)%30)),yy);c.stroke()}}
 c.save();c.translate(u.x+ox,u.y+oy);c.rotate(rot);c.scale(sx*persp,sy*persp);if(al<1)c.globalAlpha=al;
 AN.blit(c,e.cv,e.w,e.h,legs,u.hip);
 const fl=u.flash>0?u.flash/.15:0;if(fl>0){c.globalAlpha=al*fl*.45;AN.blit(c,e.wh,e.w,e.h,legs,u.hip)}
 c.restore();
 if(u.hbT>0&&!u.boss&&u.state!=='laugh'){const bw=Math.min(100,e.w*.5);c.globalAlpha=Math.min(1,u.hbT/.3);AN.bar(c,u.x-bw/2,u.y-e.h*persp-14+oy,bw,u.hp/u.max,u.side==='p'?'#5cc1ff':'#ff7a6a');c.globalAlpha=1}};
AN.bar=function(c,x,y,w,f,col){const h=10;c.fillStyle='rgba(40,25,10,.45)';rr(c,x-2,y-2,w+4,h+4,7);c.fill();const fw=w*clamp(f,0,1);if(fw>.5){c.fillStyle=col;rr(c,x,y,fw,h,Math.min(5,fw/2));c.fill()}};
/* ---- Geschosse ---- */
AN.drawProj=function(c,p,pim){const k=p.t/p.T;const x=p.x0+(p.x1-p.x0)*k;const lin=p.y0+(p.y1-p.y0)*k;const y=lin-Math.sin(k*Math.PI)*p.arc;
 const gy=p.gy;/* Schatten am Boden */const hgt=Math.max(0,gy-y);const sr=22*(1-Math.min(.6,hgt/600));c.globalAlpha=.18;c.fillStyle='#2a1a08';c.beginPath();c.ellipse(x,gy,sr,sr*.3,0,0,7);c.fill();
 /* Spur */const sz=p.sz;for(let i=3;i>=1;i--){const kk=Math.max(0,k-i*.035);const xx=p.x0+(p.x1-p.x0)*kk,yy=p.y0+(p.y1-p.y0)*kk-Math.sin(kk*Math.PI)*p.arc;c.globalAlpha=.12*(4-i);
  if(ok(pim)){const s=sz*(1-i*.15);c.drawImage(pim,xx-s/2,yy-s/2,s,s)}}
 c.globalAlpha=1;c.save();c.translate(x,y);c.rotate(p.rot+k*p.spin);const pul=1+Math.sin(k*Math.PI)*.12;c.scale(pul,pul);
 if(ok(pim)){const r=pim.naturalHeight/pim.naturalWidth;c.drawImage(pim,-sz/2,-sz*r/2,sz,sz*r)}else{c.fillStyle=battle.A.splat;c.beginPath();c.arc(0,0,sz/2.6,0,7);c.fill()}c.restore()};
/* ---- Partikel ---- */
AN.drawParts=function(c,parts,back){const sim=img('ui_stern');
 for(const q of parts){const isBack=q.kind==='decal'||q.kind==='dust';if(isBack!==!!back)continue;const k=q.t/q.life;
  if(q.kind==='blob'){c.globalAlpha=1-k*k;c.fillStyle=q.col;c.beginPath();c.arc(q.x,q.y,q.r*(1-k*.35),0,7);c.fill();c.globalAlpha=(1-k*k)*.6;c.fillStyle='#fff';c.beginPath();c.arc(q.x-q.r*.3,q.y-q.r*.3,q.r*.3,0,7);c.fill()}
  else if(q.kind==='decal'){c.globalAlpha=.75*(1-Math.max(0,k-.6)/.4);c.fillStyle=q.col;c.beginPath();c.ellipse(q.x,q.y,q.r*(.6+.4*Math.min(1,k*8)),q.r*.28,0,0,7);c.fill();
   for(let i=0;i<3;i++){c.beginPath();c.arc(q.x+q.o[i]*q.r,q.y+q.o[i+3]*q.r*.2,q.r*.16,0,7);c.fill()}}
  else if(q.kind==='dust'){c.globalAlpha=(1-k)*.55;c.fillStyle=q.col||'#efe3c8';const r=q.r*(.6+k*.9);c.beginPath();c.arc(q.x,q.y-k*10,r,0,7);c.fill()}
  else if(q.kind==='star'){if(ok(sim)){const a=1-Math.max(0,k-.6)*2.5;c.globalAlpha=a;const s=40*(.7+.3*Math.sin(k*20));c.save();c.translate(q.x,q.y);c.rotate(k*6);c.drawImage(sim,-s/2,-s/2,s,s);c.restore()}}
  else if(q.kind==='puff'){c.globalAlpha=(1-k)*.9;c.fillStyle='#fff';for(let i=0;i<6;i++){const a=i*1.05;c.beginPath();c.arc(q.x+Math.cos(a)*34*k,q.y+Math.sin(a)*22*k,15*(1-k*.4),0,7);c.fill()}}
  else if(q.kind==='feather'){c.globalAlpha=1-k;c.save();c.translate(q.x+Math.sin(q.t*7+q.ph)*10,q.y);c.rotate(Math.sin(q.t*6+q.ph)*.8);c.fillStyle='#fff';c.strokeStyle='rgba(120,100,80,.6)';c.lineWidth=2;c.beginPath();c.ellipse(0,0,13,5,0,0,7);c.fill();c.stroke();c.restore()}
  else if(q.kind==='ring'){c.globalAlpha=(1-k)*.8;c.strokeStyle=q.col||'#fff';c.lineWidth=6*(1-k);c.beginPath();c.ellipse(q.x,q.y,20+k*q.r,(20+k*q.r)*.3,0,0,7);c.stroke()}}
 c.globalAlpha=1};
AN.limit=function(B){if(B.parts.length>320)B.parts.splice(0,B.parts.length-320)};
AN.dust=function(B,x,y,n,col,dir){for(let i=0;i<n;i++)B.parts.push({kind:'dust',x:x+rnd(-14,14),y:y+rnd(-4,4),vx:-dir*rnd(20,60),vy:rnd(-30,-10),r:rnd(9,16),col,t:0,life:rnd(.4,.7),nog:1})};
