/* Tortenschlacht durch die Zeit – Spieldaten */
'use strict';
const AGES=[
 {id:'dino',name:'Dino-Zeit',proj:'p_matsch',splat:'#ffb3d4',col:'#8fbf4a',boss:'Häuptling Plüsch-Rex'},
 {id:'hof',name:'Bauernhof',proj:'p_tomate',splat:'#e2412f',col:'#f2c14e',boss:'Traktor-Toni'},
 {id:'aegypten',name:'Pyramiden',proj:'p_sand',splat:'#e7c27d',col:'#e8b04a',boss:'Pharao Kicherkopf'},
 {id:'ritter',name:'Ritterburg',proj:'p_torte',splat:'#fff6e8',col:'#7f9cd9',boss:'König Kissenpo'},
 {id:'piraten',name:'Piraten-Bucht',proj:'p_wasser',splat:'#6ec6ff',col:'#3aa0c8',boss:'Kapitän Quietsch'},
 {id:'westen',name:'Wilder Westen',proj:'p_blase',splat:'#c9f1ff',col:'#d99a4e',boss:'Sheriff Kaktus'},
 {id:'eis',name:'Eiszeit',proj:'p_schnee',splat:'#ffffff',col:'#9fd8f0',boss:'Yeti Zottel'},
 {id:'suess',name:'Süßigkeiten-Land',proj:'p_marsh',splat:'#ffd1ea',col:'#ff8fc8',boss:'Torten-Tante'},
 {id:'roboter',name:'Roboter-Stadt',proj:'p_konfetti',splat:'#ffe066',col:'#8a7bd8',boss:'Robo-Waschbär'},
 {id:'weltraum',name:'Weltraum',proj:'p_glibber',splat:'#7dff7a',col:'#5b4fb8',boss:'Ufo-König'}
];
const UNAMES={
 dino:['Kissen-Keule','Matsch-Werferin','Dino-Reiter'],hof:['Heu-Kissen','Tomaten-Schleuder','Schaf-Reiter'],
 aegypten:['Klopapier-Mumie','Sandkuchen-Werfer','Kamel-Reiter'],ritter:['Kissen-Ritter','Torten-Knappe','Steckenpferd-Ritter'],
 piraten:['Enten-Pirat','Wasserbomben-Pirat','Badewannen-Boot'],westen:['Lakritz-Cowboy','Seifenblasen-Cowgirl','Pony-Reiter'],
 eis:['Schnee-Kissen','Schneeball-Werfer','Pinguin-Schlitten'],suess:['Gummibär','Marshmallow-Werfer','Cupcake-Reiter'],
 roboter:['Karton-Roboter','Konfetti-Kanone','Kitzel-Robo'],weltraum:['Astro-Kissen','Glibber-Werfer','Mini-Ufo']
};
/* Grundwerte der drei Figurenarten */
const UT=[
 {t:'tank',cost:10,hp:70,dmg:12,range:95,speed:78,rate:1.0,h:162},
 {t:'werfer',cost:15,hp:40,dmg:14,range:430,speed:70,rate:1.5,h:162},
 {t:'reiter',cost:35,hp:170,dmg:30,range:110,speed:100,rate:1.1,h:200}
];
const AGEF=a=>Math.pow(1.62,a);
/* Balance – alle wichtigen Zahlen an einem Ort */
const BAL={
 kRate:3.2,kAge:.1,kStart:30,kMax:150,
 pHP:260,upBurgX:1.08,upUnitX:1.07,kUpgX:1.06,
 e0:.65,eL:.06,eAge:1.08,eL0:.4,soft0:.7,softA:.1,
 eHP:550,eHPAge:1.28,eHPL:.2,bossHP:1.15,
 w0:3,wL:.25,wX:.5,wGap:11,wGapL:.5,wGapMin:5.5,wFirst:3,wSpace:.75,
 bossT:12,boss0:.36,bossA:.12,bossHPm:5,bossDmgm:1.8,
 rWin:18,rWinL:8,rAgeX:1.45,rLaugh:.6,tired:70,tiredK:30,
 uBase:1.3,uMul:2.2,gapSame:.6,gapAdj:0,
 fEvery:3,fN:1,fNL:.34,fSpeed:2.1,fHP:1.0,fDmg:1.5,defDmg:.35,defRate:1.4,defRange:330
};
const LEVELS_PER_AGE=6;

/* Kleidung: Hüte (h_), Brillen (b_), Hals (n_). Freischaltung: age = nach Zeitalter-Boss, shop = Bonbons, ach = Erfolg */
const ITEMS=[
 {id:'h_dino',slot:'hat',name:'Dino-Mütze',age:0},{id:'h_stroh',slot:'hat',name:'Strohhut',age:1},
 {id:'h_pharao',slot:'hat',name:'Pharao-Haube',age:2},{id:'h_krone',slot:'hat',name:'Krone',age:3},
 {id:'h_pirat',slot:'hat',name:'Piratenhut',age:4},{id:'h_cowboy',slot:'hat',name:'Cowboyhut',age:5},
 {id:'h_pudel',slot:'hat',name:'Pudelmütze',age:6},{id:'h_cupcake',slot:'hat',name:'Cupcake-Hut',age:7},
 {id:'h_robo',slot:'hat',name:'Roboter-Antennen',age:8},{id:'h_alien',slot:'hat',name:'Alien-Fühler',age:9},
 {id:'h_party',slot:'hat',name:'Partyhut',shop:30},{id:'h_zauber',slot:'hat',name:'Zauberhut',shop:60},
 {id:'h_propeller',slot:'hat',name:'Propellermütze',shop:45},{id:'h_blumen',slot:'hat',name:'Blumenkranz',shop:35},
 {id:'h_einhorn',slot:'hat',name:'Einhorn-Horn',shop:80},{id:'h_koch',slot:'hat',name:'Kochmütze',shop:40},
 {id:'b_herz',slot:'brille',name:'Herzbrille',shop:25},{id:'b_stern',slot:'brille',name:'Sternbrille',shop:30},
 {id:'b_sonne',slot:'brille',name:'Sonnenbrille',shop:35},{id:'b_taucher',slot:'brille',name:'Taucherbrille',ach:'wasser'},
 {id:'b_rund',slot:'brille',name:'Professor-Brille',shop:20},{id:'b_party',slot:'brille',name:'Party-Brille',ach:'sieg50'},
 {id:'b_monokel',slot:'brille',name:'Gold-Monokel',ach:'reich'},{id:'b_nase',slot:'brille',name:'Scherzbrille mit Nase',shop:50},
 {id:'n_fliege',slot:'hals',name:'Fliege',shop:20},{id:'n_schal',slot:'hals',name:'Ringelschal',shop:30},
 {id:'n_medaille',slot:'hals',name:'Gold-Medaille',ach:'boss5'},{id:'n_kette',slot:'hals',name:'Blumenkette',shop:35},
 {id:'n_halstuch',slot:'hals',name:'Cowboy-Halstuch',shop:25},{id:'n_glocke',slot:'hals',name:'Glöckchen',shop:20},
 {id:'n_lätzchen',slot:'hals',name:'Torten-Lätzchen',ach:'torten100'},{id:'n_umhang',slot:'hals',name:'Helden-Umhang',ach:'alle'}
];
/* Erfolge */
const ACH=[
 {id:'erste',name:'Erster Sieg',txt:'Gewinne eine Schlacht',st:'wins',n:1,bon:5},
 {id:'sieg10',name:'Sieger',txt:'Gewinne 10 Schlachten',st:'wins',n:10,bon:10},
 {id:'sieg50',name:'Super-Sieger',txt:'Gewinne 50 Schlachten',st:'wins',n:50,bon:25},
 {id:'sieg100',name:'Torten-Profi',txt:'Gewinne 100 Schlachten',st:'wins',n:100,bon:40},
 {id:'kitzel50',name:'Kitzel-Meister',txt:'Bringe 50 Waschbären zum Lachen',st:'laughs',n:50,bon:5},
 {id:'kitzel500',name:'Lach-Lawine',txt:'Bringe 500 Waschbären zum Lachen',st:'laughs',n:500,bon:15},
 {id:'kitzel2000',name:'Lach-Weltmeister',txt:'Bringe 2000 Waschbären zum Lachen',st:'laughs',n:2000,bon:40},
 {id:'torten100',name:'Torten-Regen',txt:'Wirf 100 Mal auf die Waschbär-Burg',st:'castlehits',n:100,bon:10},
 {id:'figuren100',name:'Große Bande',txt:'Schicke 100 Figuren los',st:'sent',n:100,bon:5},
 {id:'figuren1000',name:'Riesen-Bande',txt:'Schicke 1000 Figuren los',st:'sent',n:1000,bon:25},
 {id:'spezial10',name:'Spezial-Held',txt:'Benutze 10 Mal den Spezial-Knopf',st:'specials',n:10,bon:10},
 {id:'boss1',name:'Boss-Bezwinger',txt:'Besiege den ersten Boss',st:'bosses',n:1,bon:10},
 {id:'boss5',name:'Boss-Jäger',txt:'Besiege 5 Bosse',st:'bosses',n:5,bon:25},
 {id:'boss10',name:'Boss-König',txt:'Besiege alle 10 Bosse',st:'bosses',n:10,bon:50},
 {id:'wasser',name:'Wasserratte',txt:'Erreiche die Piraten-Bucht',st:'maxage',n:4,bon:10},
 {id:'weltraum',name:'Astronaut',txt:'Erreiche den Weltraum',st:'maxage',n:9,bon:30},
 {id:'drei10',name:'Drei Torten',txt:'Hole 10 Mal drei Torten',st:'three',n:10,bon:15},
 {id:'werk10',name:'Bastler',txt:'Kaufe 10 Verbesserungen',st:'upgrades',n:10,bon:10},
 {id:'werk50',name:'Erfinder',txt:'Kaufe 50 Verbesserungen',st:'upgrades',n:50,bon:30},
 {id:'reich',name:'Sternen-Sammler',txt:'Sammle insgesamt 5000 Sterne',st:'starsTotal',n:5000,bon:20},
 {id:'mode5',name:'Modepüppchen',txt:'Besitze 5 Kleidungsstücke',st:'items',n:5,bon:10},
 {id:'mode15',name:'Mode-Star',txt:'Besitze 15 Kleidungsstücke',st:'items',n:15,bon:25},
 {id:'treu3',name:'Treuer Freund',txt:'Spiele 3 Tage hintereinander',st:'streak',n:3,bon:10},
 {id:'treu7',name:'Bester Freund',txt:'Spiele 7 Tage hintereinander',st:'streak',n:7,bon:30},
 {id:'aufgaben10',name:'Fleißig',txt:'Schaffe 10 Tagesaufgaben',st:'tasks',n:10,bon:15},
 {id:'zeitreise',name:'Zeitreisender',txt:'Starte eine neue Zeitreise',st:'prestige',n:1,bon:50},
 {id:'alle',name:'Held aller Zeiten',txt:'Schaffe alle 60 Level',st:'levelsDone',n:60,bon:60}
];
/* Tagesaufgaben-Vorlagen */
const TASKS=[
 {id:'win',txt:'Gewinne Schlachten',icon:'🏆',st:'wins',n:[2,3]},
 {id:'laugh',txt:'Bringe Waschbären zum Lachen',icon:'😂',st:'laughs',n:[20,40]},
 {id:'send',txt:'Schicke Figuren los',icon:'🏃',st:'sent',n:[25,50]},
 {id:'spec',txt:'Benutze den Spezial-Knopf',icon:'✨',st:'specials',n:[2,3]},
 {id:'hit',txt:'Triff die Waschbär-Burg',icon:'🎂',st:'castlehits',n:[15,30]},
 {id:'upg',txt:'Kaufe Verbesserungen',icon:'🔧',st:'upgrades',n:[2,4]}
];
/* Sprechtexte (Erzählerin Pia) */
const VTXT={
 intro1:'Hallo! Ich bin Pia, die Zeit-Erfinderin. Die frechen Waschbären wollen unsere Burg mit Torte einsahnen!',
 intro2:'Wer bist du? Tipp auf dein Kind.',
 intro3:'Tipp auf eine Figur, dann läuft sie los. Jede Figur kostet Kekse.',
 intro4:'Wenn genug Kekse in der Dose sind, leuchtet der Knopf. Wirf so lange, bis die Waschbär-Burg voller Torte ist!',
 start:'Los geht\'s! Tortenschlacht!',
 sieg:'Gewonnen! Die Waschbären sind eingesahnt!',
 sieg2:'Juhu! Das war super!',
 verloren:'Oh nein, wir sind eingesahnt! Aber wir werden stärker. Schau in die Werkstatt!',
 boss_kommt:'Achtung, der Boss kommt!',
 boss_weg:'Der Boss lacht sich kaputt! Wir haben gewonnen!',
 spezial:'Der Spezial-Knopf ist bereit! Tipp drauf!',
 zeitmaschine:'Alle einsteigen! Ab in die Zeitmaschine!',
 a_dino:'Willkommen in der Dino-Zeit!',a_hof:'Willkommen auf dem Bauernhof!',a_aegypten:'Willkommen bei den Pyramiden!',a_ritter:'Willkommen in der Ritterburg!',a_piraten:'Willkommen in der Piraten-Bucht!',
 a_westen:'Willkommen im Wilden Westen!',a_eis:'Willkommen in der Eiszeit! Brrr!',a_suess:'Willkommen im Süßigkeiten-Land! Lecker!',a_roboter:'Willkommen in der Roboter-Stadt!',a_weltraum:'Willkommen im Weltraum!',
 karte:'Tipp auf einen Level-Stein.',
 werkstatt:'Hier in der Werkstatt machst du alles stärker.',
 werk_kauf:'Stärker!',
 werk_wenig:'Dafür brauchst du noch mehr Sterne. Gewinne noch eine Schlacht!',
 garderobe:'Zieh dich lustig an! Tipp auf ein Kleidungsstück.',
 neu_kleid:'Ein neues Kleidungsstück! Schau in die Garderobe.',
 kleid_kaufen:'Das kostet Bonbons. Tipp noch mal zum Kaufen.',
 album:'Das ist dein Album. Hier siehst du alle Figuren.',
 erfolge:'Hier sind deine Erfolge.',
 erfolg_neu:'Ein neuer Erfolg! Hol dir die Bonbons ab.',
 geschenk:'Hurra, ein Geschenk! Schön, dass du wieder da bist.',
 geschenk7:'Wow, sieben Tage hintereinander! Ein ganz großes Geschenk!',
 aufgaben:'Das sind deine Aufgaben für heute.',
 aufgabe_fertig:'Aufgabe geschafft! Hol dir die Belohnung ab.',
 rad:'Dreh am Glücksrad! Einmal am Tag geht das.',
 rad_morgen:'Morgen darfst du wieder drehen.',
 zeitreise:'Du hast alle Zeitalter geschafft! Starte eine neue Zeitreise. Die Waschbären werden stärker, aber du bekommst Gold-Sterne.',
 gesperrt:'Das ist noch zu. Schaff zuerst die Level davor.',
 drei:'Drei Torten! Perfekt!',
 kekse:'Noch nicht genug Kekse. Warte kurz.'
};
