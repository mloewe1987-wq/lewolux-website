/* Passform der Kleidung auf den Avataren (alle Maße in Pixeln des Avatar-Bildes) */
'use strict';
const AV={
 junge:{img:'av_junge',w:489,h:1207,headTop:25,headCX:245,headW:400,eyeY:270,eyeCX:245,eyeSpan:160,neckY:452,neckCX:245},
 maedchen:{img:'av_maedchen',w:492,h:1190,headTop:18,headCX:248,headW:395,eyeY:265,eyeCX:250,eyeSpan:160,neckY:450,neckCX:250}
};
/* Bildgrößen der Kleidungsstücke (wird beim Zuschneiden erzeugt) */
const IMETA=window.IMETA||{};
/* Feinabstimmung je Stück: k = Breite relativ zur Kopfbreite / Augenabstand / Halsbreite, by = Unterkante (Hut) bzw. Mitte (Brille) bzw. Oberkante (Hals) relativ zur Kopfbreite */
const TUNE={
 h_dino:{k:1.25,by:1.15},h_pharao:{k:1.7,by:1.4},
 h_stroh:{k:1.38,by:.46},h_cowboy:{k:1.32,by:.46},h_koch:{k:1.12,by:.5},h_krone:{k:1.12,by:.48},h_pirat:{k:1.15,by:.46},h_cupcake:{k:1.1,by:.46},h_zauber:{k:1.15,by:.44},h_party:{k:1.0,by:.4},
 h_robo:{k:1.04,by:.45},h_alien:{k:1.04,by:.45},h_einhorn:{k:1.04,by:.45},
 b_rund:{k:2.0,by:.04},b_monokel:{k:1.3,dx:.22,by:.13},
 n_fliege:{k:.5,by:-.09},n_schal:{k:.64,by:-.13},n_medaille:{k:.62,by:-.06},n_kette:{k:.72,by:-.12},n_halstuch:{k:.6,by:-.11},n_glocke:{k:.46,by:-.1},n_lätzchen:{k:.6,by:-.08},n_umhang:{k:1.6,by:-.1},
 h_blumen:{k:.98,by:.46},h_pudel:{k:1.1,by:.48}
};
function placeItem(av,id){const A=AV[av],m=IMETA[id];if(!A||!m)return null;const it=ITEMS.find(i=>i.id===id);const T=Object.assign({},TDEF[it.slot],TUNE[id]||{},(TUNE[id+'@'+av]||{}));
 if(it.slot==='hat'){const w=A.headW*T.k,h=w*m.h/m.w;return{x:A.headCX-w/2+(T.dx||0)*A.headW,y:A.headTop+A.headW*T.by-h,w,h}}
 if(it.slot==='brille'){const w=A.eyeSpan*T.k,h=w*m.h/m.w;return{x:A.eyeCX-w/2+(T.dx||0)*A.headW,y:A.eyeY-h/2+A.headW*T.by,w,h}}
 const w=A.headW*T.k,h=w*m.h/m.w;return{x:A.neckCX-w/2+(T.dx||0)*A.headW,y:A.neckY+A.headW*T.by,w,h}}
const BEHIND={n_umhang:1};
const TDEF={hat:{k:1.12,by:.36},brille:{k:1.95,by:0},hals:{k:.62,by:-.03}};
