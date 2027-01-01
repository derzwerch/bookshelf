'use strict';
// Die Designs: Farben der Buchrücken, Wörter und Farben für das Bild zum Teilen. Die Flächen stehen in index.html.
const PLAIN={plain:true,quest:'Jahresziel',ask:'Zufallsbuch ziehen',draw:'Zufallsbuch',wait:'Ein Buch wird gezogen …',say:['Wie wäre es hiermit?','Dein nächstes Buch:','Heute vielleicht das:'],chron:'Jahresrückblick',rank:'Erreicht',up:'Nächste Stufe!',
  ranks:['Stufe 1','Stufe 2','Stufe 3','Stufe 4','Stufe 5','Stufe 6','Stufe 7','Stufe 8','Stufe 9','Stufe 10'],reached:n=>`Du hast ${n} erreicht.`};
const LOOKS={
  fantasy:{name:'Fantasy',plain:false,bar:'#0d1a2b',col:[['#3a1a26','#e3c27c'],['#1b3a30','#e3c27c'],['#1c2e4d','#e3c27c'],['#402a19','#e3c27c'],['#35223f','#e3c27c'],['#4a3712','#e8cb8a'],['#283840','#e3c27c']],
    quest:'Jahresquest',ask:'Das Orakel befragen',draw:'Das Orakel',wait:'Das Orakel blickt in deine Wunschliste …',say:['Die Nebel lichten sich. Es soll dieses sein:','Die Sterne stehen günstig für:','Eine alte Stimme flüstert:','Das Schicksal hat gewählt:','Im Glas erscheint ein Titel:'],chron:'Jahreschronik',rank:'Rang',up:'Aufstieg!',
    ranks:['Novizin','Schülerin der Runen','Hüterin der Schriften','Runenleserin','Zauberin','Magierin','Großmagierin','Erzmagierin','Drachenfreundin','Legende der Bibliothek'],reached:n=>`Du bist jetzt ${n}.`,
    pic:{head:'Almendra',weight:700,text:'Alegreya',bg:'#17130f',wall:'#0d1a2b',title:'#ffe3a3',num:'#ffe3a3',soft:'#c3aa80',ink:'#f0e0bd',line:'#57432a',board:'#57351c',edge:'#e6bd6a',foot:'#d9a94e'}},
  beere:{name:'Beere',...PLAIN,bar:'#4a1a3e',col:[['#f4b942','#3a1a00'],['#e8556a','#2a0008'],['#7cc4b8','#06302a'],['#f6e3d0','#4a1a3e'],['#f08a4b','#341200'],['#9fb4ea','#111f4d'],['#d99bc9','#3b0f30']],
    pic:{head:'Young Serif',weight:400,text:'Figtree',bg:'#ffffff',wall:'#4a1a3e',title:'#ffffff',num:'#c62f4a',soft:'#755a6e',ink:'#2c1226',line:'#ecdde5',board:'#e2a06a',edge:'#f0b888',foot:'#755a6e'}},
  blau:{name:'Blau',...PLAIN,bar:'#17375e',col:[['#f2c14e','#3a2600'],['#8ec1e8','#0a2a48'],['#e9eef5','#17375e'],['#5b8fd6','#04152b'],['#f0906a','#3a1200'],['#7cc4b8','#06302a'],['#b9b4e6','#211a55']],
    pic:{head:'Young Serif',weight:400,text:'Figtree',bg:'#ffffff',wall:'#17375e',title:'#ffffff',num:'#1c5fb8',soft:'#51647c',ink:'#12233a',line:'#dbe5f0',board:'#dcc39a',edge:'#eedbb8',foot:'#51647c'}}
};
let look='fantasy';try{const l=localStorage.getItem('look');if(Object.hasOwn(LOOKS,l))look=l}catch{}
function wear(){const e=document.documentElement,L=LOOKS[look];e.dataset.look=look;e.classList.toggle('plain',L.plain);document.querySelector('meta[name=theme-color]')?.setAttribute('content',L.bar)}
wear();
