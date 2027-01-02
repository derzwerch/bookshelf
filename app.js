'use strict';
{
// Version dieser Fassung. Bei jedem Release auch in version.json und sw.js erhöhen.
const VERSION='1.7.0',STAND='2027-01-02';
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const NAMES={read:'Gelesen',reading:'Lese ich',want:'Wunschliste'};
const GENRES=['Belletristik','Biografie','Comic und Manga','Dystopie','Erotik','Fantasy','Historischer Roman','Horror','Humor','Jugendbuch','Kinderbuch','Klassiker','Krimi','Kurzgeschichten','Liebesroman','Lyrik','New Adult','Ratgeber','Reise','Romantasy','Sachbuch','Science-Fiction','Thriller','True Crime','Sonstiges'];
const LK=()=>LOOKS[look];
let photo=null,run=0,hits=[],goals=null,goal=0,cover='',blob=null,prevUrl='',pid=null,books=[],col=null,loaded=false,tab='read',edit=null,rating=0,timer;
const keep=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{}};
const hash=s=>[...String(s)].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7);
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const nice=s=>/^\d{4}-\d\d-\d\d$/.test(s||'')?s.split('-').reverse().join('.'):'';
const num=b=>Math.max(0,Math.min(5,b.rating|0));
const st=b=>NAMES[b.status]?b.status:'want';
const pc=(p,t)=>t>0?Math.max(0,Math.min(100,Math.floor(p/t*100))):null;
const okId=s=>/^[\w-]{8,64}$/.test(s||'')?s:'';
const HOSTS=['covers.openlibrary.org'];
const okUrl=u=>{try{const x=new URL(u);return x.protocol=='https:'&&HOSTS.includes(x.hostname)?x.href:''}catch{return ''}};
const okCover=c=>okId(c)||okUrl(c);
const src=c=>okId(c)?store.mem.covers.get(c)||'':okUrl(c);
const img=b=>src(b.cover)?`<img src="${esc(src(b.cover))}" alt="" referrerpolicy="no-referrer">`:'';
// Lädt ein Cover nicht (offline, gelöscht), steht dort der Anfangsbuchstabe oder der Titel.
addEventListener('error',e=>{const i=e.target;if(i?.tagName!='IMG')return;const p=i.parentElement,b=i.closest('[data-id]');i.remove();if(p&&b)p.id=='bcov'?face(find(b.dataset.id),true):p.textContent=[...(find(b.dataset.id)?.title||'')][0]||''},true);
// Dicke des Buchrückens nach Seitenzahl, ohne Angabe mittel. Die Höhe ist pro Buch zufällig, aber fest; Bände einer Reihe sind gleich hoch.
const thick=p=>p>0?Math.round(Math.max(29,Math.min(94,14+p*.07))):36;
const skin=b=>{const h=hash(b.series?norm(b.series):b.id);return {c:LK().col[h%7],w:thick(+b.pages||0),h:Math.round((150+(Math.imul(h,2654435761)>>>8)%13*5.2)*(LK().plain?1:1.12))}};
// --- Titel auf dem Buchrücken: sucht die größte Schrift, mit der er in bis zu drei Zeilen ganz draufpasst
const pen=document.createElement('canvas').getContext('2d'),wide=new Map();
const width=t=>{const k=look+'|'+t;if(!wide.has(k)){const Z=LK().pic;pen.font=`${Z.weight} 100px "${Z.head}", Georgia, serif`;wide.set(k,pen.measureText(t).width/100)}return wide.get(k)};
function wrap(words,max){const l=[];for(const w of words){const t=l.length?l.at(-1)+' '+w:w;if(l.length&&width(t)<=max)l[l.length-1]=t;else{if(width(w)>max)return null;l.push(w)}}return l}
function setType(title,len,thickness,cap,min){
  const go=t=>{
    const words=t.trim().split(/\s+/);
    for(let s=cap;s>=min;s-=.5){
      const room=Math.min(3,Math.floor(thickness/(s*1.06))),l=room>0&&wrap(words,len/s);if(!l||l.length>room)continue;
      // Zeilen ausgleichen: so schmal setzen, wie es ohne zusätzliche Zeile geht
      let best=l;for(let m=len/s;m>0;m-=.25){const x=wrap(words,m);if(!x||x.length>l.length)break;best=x}
      return {s,l:best};
    }
  };
  const full=go(title),short=title.split(/\s*[:(–]\s*|\s+-\s+|\.\s+/)[0];
  // Nur wenn es sonst winzig würde, entfällt der Untertitel. Passt gar nichts, wird gekürzt.
  if(full&&full.s>=Math.min(cap,min+1.5))return full;
  const part=short&&short!=title&&go(short);if(part&&(!full||part.s>full.s+1))return part;if(full)return full;
  const w=title.trim().split(/\s+/);while(w.length>1){w.pop();const x=go(w.join(' ')+' …');if(x)return x}
  let c=[...w[0]];while(c.length>1){c.pop();const x=go(c.join('')+'…');if(x)return x}return {s:min,l:['']};
}
// Maße und Schriftsatz eines Rückens. Ein Einzelband mit langem Titel darf höher werden, Reihen bleiben gleich hoch.
function spine(b){
  const k=skin(b),plain=LK().plain,v=b.series&&roman(b.vol)?26:0,top=plain?212:237,cap=Math.max(13,Math.min(23,k.w*.46)),fit=h=>setType(String(b.title||''),h-(plain?22:50)-v,k.w-5,cap,10.5);
  let t=fit(k.h);if(!b.series)while(k.h<top&&t.s<Math.min(cap,13)){k.h=Math.min(top,k.h+8);t=fit(k.h)}
  return {...k,t};
}
function fonts(){const Z=LK().pic;document.fonts?.load(`${Z.weight} 20px "${Z.head}"`).then(()=>{wide.clear();draw()}).catch(()=>{})}
const norm=s=>String(s??'').trim().toLocaleLowerCase('de');
const byNew=(a,b)=>String(b.done||'').localeCompare(String(a.done||''))||(b.added||0)-(a.added||0);
const SORT={new:byNew,title:(a,b)=>String(a.title).localeCompare(String(b.title),'de'),author:(a,b)=>String(a.author||'\uffff').localeCompare(String(b.author||'\uffff'),'de'),stars:(a,b)=>num(b)-num(a)||byNew(a,b)};
function toast(t,undo){clearTimeout(timer);const [s,b]=$('toast').children;s.textContent=t;b.hidden=!undo;b.onclick=()=>{hush();undo()};$('toast').hidden=false;try{$('toast').hidePopover();$('toast').showPopover()}catch{}timer=setTimeout(hush,undo?8000:4000)}
function hush(){try{$('toast').hidePopover()}catch{}$('toast').hidden=true}
async function save(fn,ok,undo){try{await fn();if(ok)toast(ok,undo);return true}catch(e){toast('Nicht gespeichert. Bitte noch einmal versuchen.');return false}}

function draw(){
  const read=books.filter(b=>st(b)=='read').sort(byNew),y=today().slice(0,4),n=read.filter(b=>String(b.done||'').startsWith(y)).length;
  if(loaded){
    $('sum').textContent=goal?`${read.length} gelesen, ${n} von ${goal} für ${y}`:`${read.length} gelesen, davon ${n} im Jahr ${y}`;
    const now=books.filter(b=>st(b)=='reading').length;if(now)$('sum').textContent+=`. Gerade in Arbeit: ${now}`;
    $('gh').textContent=LK().quest+' '+y;$('gb').hidden=!goal;$('gb').firstChild.style.width=(goal?Math.min(100,n/goal*100):0)+'%';
    $('gt').textContent=!goal?'Wie viele Bücher sollen es werden?':n>=goal?`Geschafft! ${n} von ${goal} Büchern gelesen.`:`${n} von ${goal} Büchern gelesen, noch ${goal-n}.`;
    $('shelf').innerHTML=grouped(read).slice(0,60).map(b=>{const k=spine(b),v=roman(b.vol);return `<button data-id="${esc(b.id)}" aria-label="${esc(b.title)}" style="background-color:${k.c[0]};color:${k.c[1]};width:${k.w}px;height:${k.h}px"><span style="font-size:${k.t.s}px">${k.t.l.map(esc).join('\n')}</span>${b.series&&v?`<u>${v}</u>`:''}</button>`}).join('')||'<p>Noch ist das Regal leer. Jedes gelesene Buch bekommt hier seinen Platz.</p>';
  }
  $('tabs').innerHTML=Object.entries({...NAMES,stats:'Übersicht'}).map(([k,v])=>`<button data-tab="${k}" aria-pressed="${k==tab&&!$('q').value.trim()}">${v}</button>`).join('');
  const q=norm($('q').value),l=books.filter(b=>q?norm([b.title,b.author,b.genre,b.series,b.lent].filter(Boolean).join(' ')).includes(q):st(b)==tab).sort(q&&books.some(b=>norm(b.series)==q)?byVol:SORT[$('sort').value]||byNew);
  const over=tab=='stats'&&!q;$('looks').hidden=!over;$('stats').hidden=!over;$('gf').hidden=!over||!goals;$('tools').hidden=$('list').hidden=over;$('ask').hidden=over||!!q||tab!='want'||!omens().length;if(over){stats(read);$('empty').hidden=true;return}
  $('count').textContent=loaded?`${l.length} ${l.length==1?'Buch':'Bücher'}${q?' gefunden':''}`:'';
  $('list').innerHTML=l.map(b=>{const s=st(b),r=num(b),p=s=='reading'?pc(+b.page||0,+b.pages||0):null,c=skin(b).c,bits=[b.author,b.series?b.series+(b.vol?', Band '+de(b.vol):''):'',b.genre,q?NAMES[s]:'',s=='read'?nice(b.done):''].filter(Boolean).map(esc).join(' · ');
    return `<li><button class="open" data-id="${esc(b.id)}"><i style="background-color:${c[0]};color:${c[1]}">${img(b)||esc([...String(b.title)][0]||'')}</i><span><b>${esc(b.title)}</b><small>${bits}</small>${s=='read'&&r?`<em aria-label="${r} von 5 Sternen">${'★'.repeat(r)+'☆'.repeat(5-r)}</em>`:''}${p==null?'':`<span class="prog"><u style="width:${p}%"></u></span><small>${p} %, Seite ${+b.page||0} von ${+b.pages}</small>`}${s=='reading'&&paceText(b)?`<small>${paceText(b)}</small>`:''}${b.lent?`<small class="lent">Verliehen an ${esc(b.lent)}${nice(b.lentOn)?' seit '+nice(b.lentOn):''}</small>`:''}</span></button>${s=='read'?(b.lent?`<button class="ghost" data-back="${esc(b.id)}">Zurück</button>`:''):`<button class="ghost" data-next="${esc(b.id)}">${s=='want'?'Anfangen':'Seite'}</button>`}</li>`}).join('');
  $('empty').hidden=!loaded||l.length>0;
  $('empty').textContent=q?'Kein Treffer. Dieses Buch steht noch nicht in deinem Regal.':{read:'Trag dein erstes gelesenes Buch ein.',reading:'Gerade kein Buch angefangen.',want:'Hier sammelst du Bücher, die du noch lesen möchtest.'}[tab];
  nudge();
}
function tally(l,f){const m=new Map();for(const b of l){const k=f(b);if(k)m.set(k,(m.get(k)||0)+1)}return [...m].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'de'))}
// Aufklappbare Kapitel: bis FEW Einträge von selbst offen, sonst zu; was man selbst klappt, merkt sich die App.
const FEW=5,full=new Set();
let folds={};try{folds=JSON.parse(keep('folds'))||{}}catch{}
const de=n=>(+n).toLocaleString('de'),cut=(n,one,many)=>n+' '+(n==1?one:many);
const byVol=(a,b)=>norm(a.series).localeCompare(norm(b.series),'de')||(+a.vol||999)-(+b.vol||999);
const roman=n=>{n=+n;if(!Number.isInteger(n)||n<1||n>39)return '';return 'X'.repeat(n/10|0)+['','I','II','III','IV','V','VI','VII','VIII','IX'][n%10]};
// --- Reihen
function grouped(l){const seen=new Set(),out=[];for(const b of l){if(seen.has(b.id))continue;const k=norm(b.series),g=k?l.filter(x=>norm(x.series)==k).sort(byVol):[b];g.forEach(x=>seen.add(x.id));out.push(...g)}return out}
function sagas(){
  const m=new Map();for(const b of books){const k=norm(b.series);if(k)m.has(k)?m.get(k).push(b):m.set(k,[b])}
  return [...m.values()].map(l=>{
    l.sort(byVol);const done=l.filter(b=>st(b)=='read'),vols=new Set(done.map(b=>+b.vol).filter(Number.isInteger).filter(Boolean)),top=Math.max(0,...l.map(b=>+b.vol||0));
    const total=Math.max(...l.map(b=>+b.seriesTotal||0)),n=total?Math.min(total,vols.size||done.length):done.length;
    let next=null;
    if(total&&n<total){for(let v=1;v<=total&&!next;v++)if(!vols.has(v))next={vol:v,book:l.find(b=>+b.vol==v)}}
    else if(!total){const b=l.find(b=>st(b)!='read');if(b)next={vol:+b.vol||0,book:b}}
    return {name:l[0].series,author:l.find(b=>b.author)?.author||'',genre:l.find(b=>b.genre)?.genre||'',total,n,top,next,full:total>1&&n>=total,all:l.length};
  }).sort((a,b)=>a.full-b.full||a.name.localeCompare(b.name,'de'));
}
// --- Lesetempo: log = [[Tag, Seite], ...]; der erste Eintrag ist der Ausgangspunkt
const dayNo=s=>{const [y,m,d]=s.split('-');return Date.UTC(y,m-1,d)/864e5},dayStr=n=>new Date(n*864e5).toISOString().slice(0,10);
const logOf=b=>Array.isArray(b?.log)?b.log.filter(x=>Array.isArray(x)&&nice(x[0])):[];
function jot(b,page){
  const t=today(),l=logOf(b).filter((x,i)=>x[1]<=page||i==0).map(x=>[...x]);
  if(!l.length)return [[t,page]];
  if(l[0][1]>page)return [[t,page]];
  if(l.length>1&&l.at(-1)[0]==t)l.at(-1)[1]=page;else if(l.at(-1)[1]!=page)l.push([t,page]);
  return l.slice(-400);
}
const begin=b=>({status:'reading',log:[[today(),+b.page||0]]});
function pace(b){
  const l=logOf(b);if(l.length<2)return 0;
  const last=l.at(-1),now=dayNo(today()),end=now-dayNo(last[0])<=2?dayNo(last[0]):now;
  let i=0;l.forEach((x,k)=>{if(k<l.length-1&&dayNo(x[0])<=end-14)i=k});
  const d=end-dayNo(l[i][0])+(i==0&&l[1][0]==l[0][0]?1:0);return d>0?(last[1]-l[i][1])/d:0;
}
function paceText(b){
  const v=pace(b),rest=(+b.pages||0)-(+b.page||0);if(v<1)return '';
  const d=Math.ceil(rest/v),end=rest>0&&d<=365?`, fertig etwa am ${nice(dayStr(dayNo(today())+d)).slice(0,6)}`:'';
  return `Rund ${cut(Math.round(v),'Seite','Seiten')} am Tag${end}`;
}
function daily(){const m=new Map();for(const b of books){const l=logOf(b);for(let i=1;i<l.length;i++)m.set(l[i][0],(m.get(l[i][0])||0)+Math.max(0,l[i][1]-l[i-1][1]))}return m}
// --- Ränge und Abzeichen
const STEPS=[0,3,8,15,25,40,60,100,150,250],rankName=i=>LK().ranks[i];
const GEM=['#7d8a90','#4f8f6b','#3f79a8','#7a5bb0','#b0529a','#c2673a','#c23b3b','#d9a94e','#3fb6a0','#f2e4c4'];
const rankOf=n=>STEPS.filter(x=>n>=x).length-1;
const crest=i=>LK().plain?`<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" fill="var(--md)"/><circle cx="50" cy="50" r="40" fill="none" stroke="var(--onhot)" stroke-opacity=".35" stroke-width="3"/><text x="50" y="66" text-anchor="middle" font-size="44" font-family="Young Serif,Georgia,serif" fill="var(--onhot)">${i+1}</text></svg>`:`<svg viewBox="0 0 100 110" aria-hidden="true"><path fill="var(--gold)" d="M50 0l46 16v38c0 28-20 46-46 56C24 100 4 82 4 54V16z"/><path fill="var(--deep2,#1b2433)" d="M50 7l39 13.500v34c0 24-17 39-39 48-22-9-39-24-39-48v-34z"/><path fill="${GEM[i]}" d="M50 20l24 32-24 36-24-36z"/><path fill="#fff" opacity=".35" d="M50 20l24 32H50z"/><path fill="#000" opacity=".25" d="M50 88l24-36H50z"/></svg>`;
const ICON={book:'M4 5q5-2 8 1 3-3 8-1v14q-5-2-8 1-3-3-8-1z',flame:'M12 2q1 5 5 9 3 6-1 9-4 3-8 0-4-4 0-9l2 2q2-5 2-11z',globe:'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z',scroll:'M5 3h12v14h3q0 4-4 4H7q-3 0-3-4h3V7H3q0-4 2-4z',moon:'M14 2a10 10 0 1 0 8 14A9 9 0 0 1 14 2z',flag:'M5 2h2v2h13l-4 5 4 5H7v8H5z',stack:'M3 16h18v4H3zM5 10h15v4H5zM3 4h16v4H3z',star:'M12 2l3 7 7 .600-5.300 4.800L18.500 22 12 18l-6.500 4 1.800-7.600L2 9.600 9 9z',heart:'M12 21L3 12q-3-5 2-8 4-2 7 2 3-4 7-2 5 3 2 8z',bolt:'M14 1L4 13h6l-2 10 11-13h-7z',glass:'M5 2h14v3q0 4-5 7 5 3 5 7v3H5v-3q0-4 5-7-5-3-5-7z',
  sword:'M20 2l2 2-1 5-10 10 2 2-2 1-3-3-4 4-2-2 4-4-3-3 1-2 2 2L16 4z',rocket:'M12 1q6 5 5 13l3 4v4l-5-3H9l-5 3v-4l3-4Q6 6 12 1zM12 7a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z',lens:'M10 2a8 8 0 1 0 4.700 14.500L20 22l2-2-5.500-5.300A8 8 0 0 0 10 2zM10 5a5 5 0 1 1 0 10 5 5 0 0 1 0-10z',ghost:'M12 2q8 0 8 9v11l-3-2-2.500 2L12 20l-2.500 2L7 20l-3 2V11q0-9 8-9zM9 8a1.800 2.200 0 1 0 0 4.400A1.800 2.200 0 0 0 9 8zM15 8a1.800 2.200 0 1 0 0 4.400A1.800 2.200 0 0 0 15 8z',crown:'M2 6l5 5 5-8 5 8 5-5-2 12H4zM4 20h16v2H4z',feather:'M21 2Q9 3 6 13l-3 9h2l2-5q9 0 11-7h-4l5-2q2-3 2-6z',bulb:'M12 1a8 8 0 0 0-4 15v2h8v-2a8 8 0 0 0-4-15zM8 19h8v2l-2 2h-4l-2-2z',smile:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM8 7h2v4H8zM14 7h2v4h-2zM6 13h12q-1 6-6 6t-6-6z',person:'M12 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM2 22q0-9 10-9t10 9z',chat:'M4 3h16q2 0 2 2v9q0 2-2 2h-8l-6 6v-6H4q-2 0-2-2V5q0-2 2-2z',ruin:'M2 21h20v2H2zM4 9l3-2v3l3-4v14H4zM13 12l3-2v10h-3zM18 15l3-1v6h-3z',leaf:'M21 3Q5 2 4 13q0 3 2 5l-3 4 2 1 3-4q12 2 13-16zM8 17q2-6 9-10-5 6-8 11z',foot:'M8 2q4 0 4 6 0 4-2 6H6Q4 11 4 7q0-5 4-5zM6 15h5q0 5-2.500 5T6 15zM17 6q3 1 3 5t-2 6h-4q-2-3-1-7t4-4zM13.500 18H18q0 4-2 4t-2.500-4z',mask:'M2 6q5-3 10 0 5-3 10 0 0 11-5 12-3 0-5-4-2 4-5 4-5-1-5-12zM6 9q3-1 4 2-3 2-4-2zM18 9q-3-1-4 2 3 2 4-2z',compass:'M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22zM17 7l-3 7-7 3 3-7z',cal:'M4 4h3V2h3v2h4V2h3v2h3v18H4zM6 9v11h12V9zM8 11h3v3H8zM13 11h3v3h-3zM8 15.500h3v3H8z'};
// Ein Abzeichen: [Kennung, Name (Fantasy), Name (schlicht), Beschreibung, Symbol, Ziel, Wert aus c]
const SETS=[
  ['Gelesene Bücher',[
    ['b1','Erstes Kapitel','Erstes Buch','Ein Buch gelesen','book',1,c=>c.read.length],
    ['b5','Kleine Schatzkiste','Fünf Bücher','Fünf Bücher gelesen','book',5,c=>c.read.length],
    ['b10','Volles Brett','Zehn Bücher','Zehn Bücher gelesen','stack',10,c=>c.read.length],
    ['b25','Turmzimmer','25 Bücher','25 Bücher gelesen','stack',25,c=>c.read.length],
    ['b50','Halle der Bücher','50 Bücher','50 Bücher gelesen','crown',50,c=>c.read.length],
    ['b100','Große Bibliothek','100 Bücher','100 Bücher gelesen','crown',100,c=>c.read.length]]],
  ['Buchlänge',[
    ['l150','Koboldhappen','Kurz und gut','Ein Buch bis 150 Seiten','feather',1,c=>c.len.filter(n=>n<=150).length],
    ['l300','Gute Wegzehrung','Gute Länge','Ein Buch ab 300 Seiten','leaf',1,c=>c.len.filter(n=>n>=300).length],
    ['l500','Trollbrocken','Dickes Buch','Ein Buch ab 500 Seiten','stack',1,c=>c.len.filter(n=>n>=500).length],
    ['l800','Drachenbrocken','Dicker Wälzer','Ein Buch ab 800 Seiten','flame',1,c=>c.len.filter(n=>n>=800).length],
    ['l1000','Titanenwerk','Tausendseiter','Ein Buch ab 1.000 Seiten','crown',1,c=>c.len.filter(n=>n>=1000).length]]],
  ['Seiten insgesamt',[
    ['s1','Erste Meile','1.000 Seiten','1.000 Seiten gelesen','foot',1000,c=>c.pages],
    ['s5','Weite Reise','5.000 Seiten','5.000 Seiten gelesen','compass',5000,c=>c.pages],
    ['s10','Bücherturm','10.000 Seiten','10.000 Seiten gelesen','stack',10000,c=>c.pages],
    ['s25','Seitenozean','25.000 Seiten','25.000 Seiten gelesen','globe',25000,c=>c.pages],
    ['s50','Ende der Welt','50.000 Seiten','50.000 Seiten gelesen','star',50000,c=>c.pages]]],
  ['Lesezeit',[
    ['t100','Rückenwind','Guter Lesetag','100 Seiten an einem Tag','leaf',100,c=>c.day],
    ['t200','Sturmreiterin','Langer Lesetag','200 Seiten an einem Tag','bolt',200,c=>c.day],
    ['w7','Sieben Nächte','Lesewoche','Sieben Tage in Folge gelesen','moon',7,c=>c.streak],
    ['w30','Mondlauf','30 Tage in Folge','30 Tage in Folge gelesen','moon',30,c=>c.streak],
    ['m4','Nachtleserin','Lesemonat','Vier Bücher in einem Monat','cal',4,c=>most(c.dated,b=>b.done.slice(0,7))],
    ['j12','Rad des Jahres','Das ganze Jahr','In jedem Monat eines Jahres ein Buch','glass',12,c=>Math.max(0,...c.years.map(y=>new Set(c.in(y).map(b=>b.done.slice(5,7))).size))],
    ['quest','Quest erfüllt','Ziel erreicht','Ein Jahresziel geschafft','flag',1,c=>c.years.filter(y=>{const g=store.mem.goals.get(y)?.count|0;return g>0&&c.in(y).length>=g}).length]]],
  ['Entdecken',[
    ['schatz','Schatzfund','Volltreffer','Ein Buch mit fünf Sternen','star',1,c=>c.read.filter(b=>num(b)==5).length],
    ['rat','Stimme des Rates','Gut bewertet','Zehn Bücher bewertet','chat',10,c=>c.read.filter(num).length],
    ['treu','Treue Gefährtin','Lieblingsstimme','Fünf Bücher von derselben Person','heart',5,c=>most(c.read,b=>String(b.author||'').trim())],
    ['viele','Chor der Stimmen','Viele Stimmen','Bücher von zehn verschiedenen Personen','person',10,c=>tally(c.read,b=>norm(b.author)).length],
    ['wandel','Weltenwandlerin','Vielseitig','Fünf Genres in einem Jahr','compass',5,c=>Math.max(0,...c.years.map(y=>new Set(c.in(y).map(b=>b.genre).filter(Boolean)).size))],
    ['sage','Sagenkennerin','Reihe komplett','Eine Reihe komplett gelesen','scroll',1,c=>c.sagas],
    ['sage3','Meisterin der Sagen','Drei Reihen komplett','Drei Reihen komplett gelesen','scroll',3,c=>c.sagas]]]];
// Genre-Abzeichen erscheinen erst mit dem ersten Buch des Genres: Niemandem fehlt etwas, was er nicht lesen mag.
const LEVELS=[[1,'Bronze','#c0814a'],[5,'Silber','#b4bec8'],[15,'Gold','#e6b33c']];
const GUILD={'Belletristik':['Geschichtenweberin','book'],'Biografie':['Lebenschronistin','person'],'Comic und Manga':['Bildermagierin','chat'],'Dystopie':['Wanderin der Ruinen','ruin'],'Erotik':['Samt und Rosen','flame'],'Fantasy':['Drachenflüsterin','sword'],'Historischer Roman':['Zeitreisende','glass'],'Horror':['Gruftwächterin','ghost'],'Humor':['Hofnärrin','smile'],'Jugendbuch':['Junge Heldin','star'],'Kinderbuch':['Feenfreundin','leaf'],'Klassiker':['Hüterin alter Werke','scroll'],'Krimi':['Spurenleserin','lens'],'Kurzgeschichten':['Funkensammlerin','bolt'],'Liebesroman':['Herzensdiebin','heart'],'Lyrik':['Bardin','feather'],'New Adult':['Aufbruch ins Weite','flag'],'Ratgeber':['Weise vom Berg','bulb'],'Reise':['Weltenbummlerin','compass'],'Romantasy':['Mondscheinbund','moon'],'Sachbuch':['Gelehrte','bulb'],'Science-Fiction':['Sternenfahrerin','rocket'],'Thriller':['Schattenläuferin','mask'],'True Crime':['Ermittlerin der Nacht','foot'],'Sonstiges':['Kuriositätensammlerin','globe']};
const most=(l,f)=>Math.max(0,...tally(l,f).map(x=>x[1]));
// Nur was von einem Tag auf den nächsten dazukam, zählt als Tagesleistung: Nachgetragene Wochen sind kein Lesetag.
function sprint(){const m=new Map();for(const b of books){const l=logOf(b);for(let i=1;i<l.length;i++)if(dayNo(l[i][0])-dayNo(l[i-1][0])<=1)m.set(l[i][0],(m.get(l[i][0])||0)+Math.max(0,l[i][1]-l[i-1][1]))}return Math.max(0,...m.values())}
function streak(){const d=[...daily()].filter(x=>x[1]>0).map(x=>dayNo(x[0])).sort((a,b)=>a-b);let n=0,top=0;d.forEach((x,i)=>{n=i&&x-d[i-1]==1?n+1:1;top=Math.max(top,n)});return top}
function deeds(){
  const read=books.filter(b=>st(b)=='read'),dated=read.filter(b=>nice(b.done)),c={read,dated,in:y=>dated.filter(b=>b.done.startsWith(y)),years:[...new Set(dated.map(b=>b.done.slice(0,4)))],
    len:read.map(b=>+b.pages||0).filter(n=>n>0&&n!=100),pages:read.reduce((a,b)=>a+(+b.pages||0),0),day:sprint(),streak:streak(),sagas:sagas().filter(x=>x.full).length}; // 100 Seiten heißt E-Book in Prozent
  const sets=SETS.map(([t,l])=>[t,l.map(([id,f,p,text,icon,goal,val])=>{const v=val(c);return {id,name:LK().plain?p:LK().names?.[id]||f,text,icon,goal,v,ok:v>=goal}})]);
  const guild=tally(read.filter(b=>GUILD[b.genre]),b=>b.genre).map(([g,v])=>{const k=LEVELS.filter(x=>v>=x[0]).length-1,nx=LEVELS[k+1];return {id:'g:'+g+':'+k,name:LK().plain?g:GUILD[g][0],text:(LK().plain?'':g+', ')+LEVELS[k][1],icon:GUILD[g][1],ring:LEVELS[k][2],ok:true,more:nx?`${v} von ${nx[0]} bis ${nx[1]}`:cut(v,'Buch','Bücher')}});
  const all=[...sets.flatMap(x=>x[1]),...guild];
  return {n:read.length,rank:rankOf(read.length),sets,guild,all,got:new Set(all.filter(x=>x.ok).map(x=>x.id))};
}
const medal=x=>LK().plain?`<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="31" fill="${x.ring||'var(--md)'}"/><circle cx="32" cy="32" r="${x.ring?25:31}" fill="var(--md)"/><path fill="var(--onhot)" fill-rule="evenodd" transform="translate(20 20)" d="${ICON[x.icon]}"/></svg>`:`<svg viewBox="0 0 64 64" aria-hidden="true"><path fill="${x.ring||'var(--gold)'}" d="M32 1l31 31-31 31L1 32z"/><path fill="var(--deep,#1d3a3c)" d="M32 ${x.ring?9:7}l${x.ring?23:25} ${x.ring?23:25}-${x.ring?23:25} ${x.ring?23:25}L${x.ring?9:7} 32z"/><path fill="var(--title,#ffe3a3)" fill-rule="evenodd" transform="translate(21 21) scale(.92)" d="${ICON[x.icon]}"/></svg>`;
const badge=(x,solo)=>`<li class="badge${x.ok?'':' no'}">${medal(x)}<b>${esc(x.name)}</b>${x.text.startsWith(x.name)?'':`<small>${esc(x.text)}</small>`}${solo?'':x.more?`<small class="to">${x.more}</small>`:x.ok?'':`<small class="to">${x.goal>1?`${de(x.v)} von ${de(x.goal)}`:'Noch offen'}</small>`}</li>`;
const shelfOf=(t,l,note)=>`<h3>${t}<span>${note||`${l.filter(x=>x.ok).length} von ${l.length}`}</span></h3><ul class="badges" tabindex="0" aria-label="${t}">${[...l].sort((a,b)=>b.ok-a.ok).map(x=>badge(x)).join('')}</ul>`;
function trophies(d){const [a,b,...r]=d.sets;return shelfOf(...a)+shelfOf(...b)+(d.guild.length?shelfOf('Genres',d.guild,cut(d.guild.length,'Genre','Genres'))+'<p class="hint">Weitere Genres erscheinen hier, sobald du ein Buch daraus gelesen hast.</p>':'')+r.map(x=>shelfOf(...x)).join('')}
function cheer(was){
  const d=deeds(),up=d.rank>was.rank,neu=d.all.filter(x=>x.ok&&!was.got.has(x.id));if(!up&&!neu.length)return;
  $('fh').textContent=up?LK().up:neu.length==1?'Neues Abzeichen!':'Neue Abzeichen!';
  $('fin').innerHTML=(up?crest(d.rank)+`<p>${LK().reached(`<b>${rankName(d.rank)}</b>`)}</p>`:'')+(neu.length?`<ul class="fest">${neu.map(x=>badge(x,true)).join('')}</ul>`:'');
  $('fdlg').showModal();
}
$('fok').onclick=()=>$('fdlg').close();
// --- Orakel: bei Reihen kommt nur der nächste ungelesene Band in Frage
function omens(){const w=books.filter(b=>st(b)=='want'&&!b.lent);return w.filter(b=>!b.series||!(+b.vol)||!w.some(x=>norm(x.series)==norm(b.series)&&+x.vol&&+x.vol<+b.vol))}
let omen=null,orun=0;
const orow=b=>{const c=skin(b).c;return `<i data-id="${esc(b.id)}" style="background-color:${c[0]};color:${c[1]}">${img(b)||esc([...b.title][0]||'')}</i><span><b>${esc(b.title)}</b><small>${[b.author,b.series?b.series+(b.vol?', Band '+de(b.vol):''):'',b.pages?b.pages+' Seiten':''].filter(Boolean).map(esc).join(' · ')}</small></span>`};
async function oracle(){
  const me=++orun,l=omens();if(!l.length)return $('odlg').close();
  const pool=l.length>1?l.filter(b=>b.id!=omen?.id):l,pick=pool[Math.floor(Math.random()*pool.length)];
  $('ogo').disabled=$('oagain').disabled=true;$('oagain').hidden=l.length<2;$('opick').innerHTML='';$('osay').textContent=LK().wait;if(!$('odlg').open)$('odlg').showModal();
  if(!matchMedia('(prefers-reduced-motion:reduce)').matches){$('orb').className='on';await new Promise(ok=>setTimeout(ok,1400))}
  if(me!=orun)return;$('orb').className='';omen=pick;$('osay').textContent=LK().say[Math.floor(Math.random()*LK().say.length)];$('opick').innerHTML=orow(pick);$('ogo').disabled=$('oagain').disabled=false;
}
$('ask').onclick=oracle;$('oagain').onclick=oracle;$('ono').onclick=()=>$('odlg').close();$('odlg').onclose=()=>{orun++;$('orb').className=''};
$('ogo').onclick=async()=>{const b=omen&&find(omen.id);if(!b)return;const old=strip(b);if(await save(()=>col.doc(b.id).update(begin(b)),'Viel Spaß beim Lesen!',()=>save(()=>col.doc(b.id).set(old)))){$('odlg').close();tab='reading';keep('tab',tab);draw()}};
// --- Jahreschronik als Bild
const pics=u=>new Promise(ok=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=u});
let cfile=null,crun=0,curl='';
async function paint(y){
  const l=books.filter(b=>st(b)=='read'&&nice(b.done)&&b.done.startsWith(y)).sort(byNew),W=1080,H=1350,Z=LK().pic,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  await Promise.all([`${Z.weight} 40px "${Z.head}"`,`500 40px ${Z.text}`].map(f=>document.fonts.load(f).catch(()=>{})));
  x.fillStyle=Z.bg;x.fillRect(0,0,W,H);x.fillStyle=Z.wall;x.fillRect(0,0,W,630);
  if(!LK().plain){
  const sv=document.querySelector('.s-'+look).cloneNode(true);sv.setAttribute('xmlns','http://www.w3.org/2000/svg');for(const e of document.querySelectorAll(`.fx.s-${look}>svg,.fx.s-${look}>:is(.tw,.glide,.hover,.sway,.tail)>svg`)){const k=e.cloneNode(true),full=e.parentNode.matches('.fx'),v=full?[0,0,800,360]:e.getAttribute('viewBox').split(' ');k.removeAttribute('style');['x','y','width','height'].forEach((n,i)=>k.setAttribute(n,v[i]));sv.append(k)}
  sv.setAttribute('width',1400);sv.setAttribute('height',630);
    const sc=await pics('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(sv)));if(sc)x.drawImage(sc,-160,0,1400,630);
  }
  const fit=(t,w)=>{if(x.measureText(t).width<=w)return t;const a=[...t];while(a.length&&x.measureText(a.join('')+'…').width>w)a.pop();return a.join('').trimEnd()+'…'};
  const T=(t,px,py,size,col,o={})=>{x.font=`${o.b?500:Z.weight} ${size}px "${o.b?Z.text:Z.head}", Georgia, serif`;x.fillStyle=col;x.textAlign=o.a||'left';x.fillText(o.w?fit(t,o.w):t,px,py)};
  if(!LK().plain){x.shadowColor='#000b';x.shadowBlur=10}T(LK().chron+' '+y,60,112,Z.size||84,Z.title,{w:960});x.shadowBlur=0;
  // Regal
  const best=[...l].sort((a,b)=>num(b)-num(a)||byNew(a,b))[0],row=grouped(l),base=630;let px=60,left=0;
  for(const b of row){
    const s=$('ccov').checked&&okId(b.cover)?src(b.cover):'',i=s&&await pics(s),k=spine(b),w=i?150:k.w*1.700,h=i?225:k.h*1.750;
    if(px+w>1020){left++;continue}
    if(i){const q=Math.max(w/i.naturalWidth,h/i.naturalHeight),sw=w/q,sh=h/q;x.drawImage(i,(i.naturalWidth-sw)/2,(i.naturalHeight-sh)/2,sw,sh,px,base-h,w,h);x.strokeStyle=Z.edge;x.lineWidth=4;x.strokeRect(px+2,base-h+2,w-4,h-2)}
    else{x.fillStyle=k.c[0];x.fillRect(px,base-h,w,h);if(LK().plain){x.fillStyle='#ffffff2e';x.fillRect(px,base-h,7,h);x.fillStyle='#0000001f';x.fillRect(px+w-7,base-h,7,h)}else{const g=x.createLinearGradient(px,0,px+w,0);g.addColorStop(0,'#0006');g.addColorStop(.28,'#ffffff26');g.addColorStop(.55,'#fff0');g.addColorStop(1,'#0007');x.fillStyle=g;x.fillRect(px,base-h,w,h);x.fillStyle=Z.brass;for(const o of [14,22,h-24,h-16])x.fillRect(px,base-h+o,w,4);}x.save();x.translate(px+w/2,base-h+(LK().plain?22:40));x.rotate(Math.PI/2);x.textBaseline='middle';const t=setType(String(b.title||''),h-(LK().plain?44:80),w-8,Math.min(38,w*.46),18);t.l.forEach((l,j)=>T(l,0,(j-(t.l.length-1)/2)*t.s*1.06,t.s,k.c[1]));x.restore()}
    px+=w+6;
  }
  x.fillStyle=Z.board;x.fillRect(0,base,W,34);x.fillStyle=Z.edge;x.fillRect(0,base,W,5);
  if(left)T(`und ${left} weitere`,1020,base+78,30,Z.soft,{b:1,a:'right'});
  // Zahlen
  const pg=l.reduce((a,b)=>a+(+b.pages||0),0),rated=l.filter(num),avg=rated.length?de(Math.round(rated.reduce((a,b)=>a+num(b),0)/rated.length*10)/10):'–';
  [[de(l.length),l.length==1?'Buch':'Bücher'],[pg?de(pg):'–','Seiten'],[avg,'Sterne im Schnitt']].forEach(([a,b],i)=>{T(a,60+i*330,800,92,Z.num,{w:310,b:Z.digits});T(b,60+i*330,LK().plain?866:848,34,Z.soft,{b:1})});
  let yy=930;const line=(a,b,sub)=>{x.fillStyle=Z.line;x.fillRect(60,yy-46,960,2);T(a,60,yy,34,Z.soft,{b:1});T(b,370,yy+2,44,Z.ink,{w:650});if(sub)T(sub,370,yy+44,32,Z.soft,{b:1,w:650});yy+=sub?134:92};
  if(best)line('Lieblingsbuch',best.title,[best.author,num(best)?'★'.repeat(num(best)):''].filter(Boolean).join('  '));
  const g=tally(l,b=>b.genre)[0],a=tally(l,b=>String(b.author||'').trim())[0];
  if(g)line('Liebstes Genre',g[0]);if(a)line('Meistgelesen',a[0]);line(LK().rank,rankName(deeds().rank));
  T('Mein Bücherregal',540,1312,32,Z.foot,{a:'center'});
  return await new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('leer')),'image/jpeg',.92));
}
async function chron(){
  const me=++crun,y=$('cy').value;$('cgo').disabled=true;cfile=null;$('cpic').textContent='Das Bild wird erstellt …';
  try{const b=await paint(y);if(me!=crun)return;cfile=new File([b],`${LK().chron}-${y}.jpg`,{type:'image/jpeg'});URL.revokeObjectURL(curl);curl=URL.createObjectURL(b);$('cpic').innerHTML=`<img src="${curl}" alt="${LK().chron} ${esc(y)}">`;$('cgo').disabled=false}
  catch{if(me==crun)$('cpic').textContent='Das Bild ließ sich nicht erstellen.'}
}
const cyears=()=>[...new Set(books.filter(b=>st(b)=='read'&&nice(b.done)).map(b=>b.done.slice(0,4)))].sort().reverse();
function chronicle(){const l=cyears();if(!l.length)return;$('cy').innerHTML=l.map(y=>`<option>${esc(y)}</option>`).join('');$('cdlg').showModal();chron()}
$('cy').onchange=$('ccov').onchange=chron;$('cno').onclick=()=>$('cdlg').close();$('cdlg').onclose=()=>{crun++};
$('cgo').onclick=async()=>{if(cfile)await give(cfile)};
// --- Übersicht
function foldBox(id,t,sum,inner,open){
  if(typeof folds[id]=='boolean')open=folds[id];
  return `<section class="fold" data-fold="${id}"><h2><button aria-expanded="${open}" aria-controls="f-${id}"><span>${t}<small>${esc(sum)}</small></span><i></i></button></h2><div class="body" id="f-${id}"${open?'':' inert'}><div>${inner}</div></div></section>`;
}
const moreBtn=(id,n)=>n>FEW?`<button class="ghost more">${full.has(id)?'Weniger zeigen':`Alle ${n} zeigen`}</button>`:'',hid=(id,i)=>i>=FEW&&!full.has(id)?' hidden':'';
function bars(id,t,l,sum,find,none){
  const max=Math.max(1,...l.map(x=>x[1]));
  const row=([k,n],i)=>{const T=find&&k!='Ohne Angabe'?'button':'div';return `<${T} class="stat it"${T=='button'?` data-find="${esc(k)}"`:''}${hid(id,i)}><span>${esc(k)}</span><span class="prog"><u style="width:${n/max*100}%"></u></span><b>${n}</b></${T}>`};
  return foldBox(id,t,l.length?sum:none,l.map(row).join('')+moreBtn(id,l.length),l.length<=FEW);
}
function stats(read){
  if(!loaded)return;
  const d=deeds(),R=[STEPS[d.rank],rankName(d.rank)],N=d.rank<STEPS.length-1?[STEPS[d.rank+1],rankName(d.rank+1)]:null,S=sagas(),L=books.filter(b=>b.lent).sort((a,b)=>String(a.lentOn||'9').localeCompare(String(b.lentOn||'9')));
  let h=`<div class="rank">${crest(d.rank)}<div><h2>${R[1]}</h2><p>${N?`Noch ${cut(N[0]-d.n,'Buch','Bücher')} bis ${N[1]}`:'Höher geht es nicht.'}</p>${N?`<span class="prog"><u style="width:${(d.n-R[0])/(N[0]-R[0])*100}%"></u></span>`:''}</div></div>`;
  if(read.length){
    const rated=read.filter(num),avg=rated.length?(rated.reduce((a,b)=>a+num(b),0)/rated.length).toLocaleString('de',{maximumFractionDigits:1}):'–',pg=read.reduce((a,b)=>a+(+b.pages||0),0),cnt=read.filter(b=>+b.pages>0).length;
    h+=`<div class="figs"><p><b>${avg}</b>Sterne im Schnitt</p><p><b>${pg.toLocaleString('de')}</b>Seiten in ${cnt} ${cnt==1?'Buch':'Büchern'} mit Seitenzahl</p></div>`;
  }
  const D=daily(),now=dayNo(today()),week=Array.from({length:7},(_,i)=>dayStr(now-i)).map(x=>[x,D.get(x)||0]),sum=week.reduce((a,x)=>a+x[1],0);
  if(sum){const max=Math.max(...week.map(x=>x[1]));h+=foldBox('pace','Lesetempo',`${de(sum)} Seiten in den letzten sieben Tagen`,week.map(([x,n],i)=>`<div class="stat"><span>${i==0?'Heute':i==1?'Gestern':new Date(x+'T12:00').toLocaleDateString('de',{weekday:'long'})}</span><span class="prog"><u style="width:${n/max*100}%"></u></span><b>${n}</b></div>`).join(''),false)}
  if(S.length)h+=foldBox('saga','Reihen',`${cut(S.length,'Reihe','Reihen')}, ${S.filter(x=>x.full).length} vollständig`,S.map((x,i)=>{
    const nx=x.next,t=x.full?'Vollständig gelesen':!nx?'':nx.book?`${st(nx.book)=='reading'?'Du liest gerade':'Als Nächstes'}: ${nx.vol?'Band '+de(nx.vol)+', ':''}${nx.book.title}`:`Als Nächstes: Band ${de(nx.vol)}`;
    return `<div class="ser it"${hid('saga',i)}><button data-find="${esc(x.name)}"><b>${esc(x.name)}</b><span>${x.total?`${x.n} von ${x.total}`:cut(x.n,'Band','Bände')+' gelesen'}</span></button>${x.total?`<span class="prog"><u style="width:${x.n/x.total*100}%"></u></span>`:''}${t?`<p>${esc(t)}</p>`:''}${nx&&!nx.book?`<button class="ghost" data-vol="${esc(x.name)}">Band ${de(nx.vol)} auf die Wunschliste</button>`:''}</div>`}).join('')+moreBtn('saga',S.length),S.length<=FEW);
  if(L.length)h+=foldBox('lent','Verliehen',`${cut(L.length,'Buch ist','Bücher sind')} unterwegs`,L.map((b,i)=>{const n=nice(b.lentOn)?now-dayNo(b.lentOn):-1;return `<button class="loan it" data-id="${esc(b.id)}"${hid('lent',i)}><b>${esc(b.title)}</b><small>${esc(b.lent)}${n<0?'':n==0?', seit heute':`, seit ${cut(n,'Tag','Tagen')}`}</small></button>`}).join('')+moreBtn('lent',L.length),L.length<=FEW);
  if(read.length){
    const genres=tally(read,b=>b.genre||'Ohne Angabe'),named=genres.filter(x=>x[0]!='Ohne Angabe'),authors=tally(read,b=>String(b.author||'').trim());
    const years=tally(read,b=>nice(b.done)?b.done.slice(0,4):'Ohne Angabe').sort((a,b)=>a[0]=='Ohne Angabe'?1:b[0]=='Ohne Angabe'?-1:b[0].localeCompare(a[0]));
    h+=bars('genre','Gelesene Genres',genres,named.length?`${cut(named.length,'Genre','Genres')}, am liebsten ${named[0][0]}`:'Noch kein Genre eingetragen',true)
     +bars('year','Bücher pro Jahr',years,/^\d/.test(years[0][0])?`${years[0][0]}: ${cut(years[0][1],'Buch','Bücher')}`:'Noch kein Lesedatum eingetragen')
     +bars('author','Meistgelesene Autoren',authors,authors.length?`${authors.length} insgesamt, vorn ${authors[0][0]}`:'',true,'Noch keine Autoren eingetragen');
  }
  const gen=d.sets.flatMap(x=>x[1]);h+=foldBox('badge','Abzeichen',`${gen.filter(x=>x.ok).length} von ${gen.length} errungen${d.guild.length?`, dazu ${cut(d.guild.length,'Genre','Genres')}`:''}`,trophies(d),false);
  if(cyears().length)h+='<button id="chron" class="main">'+LK().chron+' erstellen</button>';
  $('stats').innerHTML=h;
}
function stars(){$('stars').innerHTML=[1,2,3,4,5].map(i=>`<button type="button" data-s="${i}" aria-label="${i} Sterne" aria-pressed="${i==rating}">${i<=rating?'★':'☆'}</button>`).join('')}
function preview(){URL.revokeObjectURL(prevUrl);prevUrl=blob?URL.createObjectURL(blob):'';$('prev').innerHTML=blob?`<img src="${prevUrl}" alt="Cover">`:img({cover})||'Kein Cover';$('nopic').hidden=!blob&&!cover;$('recut').hidden=!blob&&!(okId(cover)&&src(cover));$('pic').hidden=false}
async function shrink(f,W=600,H=900){const u=URL.createObjectURL(f);try{const i=new Image();i.src=u;await i.decode();const k=Math.min(1,W/i.naturalWidth,H/i.naturalHeight),c=document.createElement('canvas');c.width=Math.max(1,Math.round(i.naturalWidth*k));c.height=Math.max(1,Math.round(i.naturalHeight*k));const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(i,0,0,c.width,c.height);return await new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('leer')),'image/jpeg',.85))}finally{URL.revokeObjectURL(u)}}
function fields(){
  $('lpage').hidden=$('status').value!='reading';$('page').disabled=$('lpage').hidden;
  $('page').setCustomValidity(!$('page').disabled&&+$('pages').value&&+$('page').value>+$('pages').value?'Das Buch hat weniger Seiten.':'');
  $('onlyread').style.display=$('status').value=='read'?'grid':'none';
  const t=norm($('title').value),d=t&&books.find(b=>b.id!=edit&&norm(b.title)==t);
  $('dup').hidden=!d;if(d)$('dup').textContent=`Steht schon in der Liste: ${NAMES[st(d)]}${d.author?', '+d.author:''}.`;
}
function open(b,draft){
  edit=draft?draft.edit:b?.id||null;const v=draft||b||{status:NAMES[tab]?tab:'read',title:$('q').value.trim()};
  for(const k of['title','author','done','note','page','pages','series','vol','seriesTotal','lent','lentOn'])$(k).value=v[k]||'';
  $('dser').open=!!v.series;$('dlent').open=!!v.lent;$('serl').innerHTML=sagas().map(x=>`<option value="${esc(x.name)}">`).join('');
  $('genre').innerHTML='<option value="">Keine Angabe</option>'+[...new Set([...GENRES,v.genre].filter(Boolean))].map(g=>`<option>${esc(g)}</option>`).join('');$('genre').value=v.genre||'';
  $('status').value=NAMES[v.status]?v.status:'read';rating=num(v);cover=okCover(v.cover);blob=null;photo=null;$('pinfo').textContent='';krun++;$('file').value='';preview();
  $('h').textContent=edit?'Buch bearbeiten':'Buch eintragen';$('del').hidden=!edit;run++;hits=[];$('hits').innerHTML='';info('');$('find').disabled=false;
  stars();fields();if(!$('dlg').open)$('dlg').showModal();
}
const find=id=>books.find(b=>b.id==id);
const strip=({id,...r})=>r;
const pick=e=>{const b=e.target.closest('[data-id]');if(b&&find(b.dataset.id))open(find(b.dataset.id))};
// --- Cover ansehen: Tipp auf einen Buchrücken
function face(b,broken){
  if(!b)return;const c=$('bcov'),k=skin(b).c,i=broken?'':img(b);c.dataset.id=b.id;c.className=i?'':'bare';c.style.cssText=i?'':`background-color:${k[0]};color:${k[1]}`;
  c.innerHTML=i||`<b>${esc(b.title)}</b><span>${esc(b.author)}</span>`;if(i)c.firstChild.alt='Cover von '+b.title;$('bedit').textContent=b.cover?'Bearbeiten':'Cover hinzufügen';
}
function show(b){
  face(b);$('bh').textContent=b.title;const r=num(b);
  $('binfo').textContent=[b.author,b.series?b.series+(b.vol?', Band '+de(b.vol):''):'',+b.pages?de(+b.pages)+' Seiten':'',nice(b.done)?'gelesen am '+nice(b.done):''].filter(Boolean).join(' · ');
  $('bstar').hidden=!r;$('bstar').textContent='★'.repeat(r)+'☆'.repeat(5-r);$('bstar').setAttribute('aria-label',r+' von 5 Sternen');
  $('bhint').hidden=+b.pages>0;$('bdlg').showModal();
}
$('bno').onclick=()=>$('bdlg').close();
$('bdlg').onclick=e=>{if(e.target==$('bdlg'))$('bdlg').close()};
$('bedit').onclick=()=>{const b=find($('bcov').dataset.id);$('bdlg').close();if(b)open(b)};
$('shelf').onclick=e=>{const b=find(e.target.closest('[data-id]')?.dataset.id);if(b)show(b)};
$('list').onclick=e=>{
  const k=e.target.closest('[data-back]'),lb=k&&find(k.dataset.back);
  if(lb){const old=strip(lb);return save(()=>col.doc(lb.id).update({lent:'',lentOn:''}),'Wieder da!',()=>save(()=>col.doc(lb.id).set(old)))}
  const n=e.target.closest('[data-next]');if(!n)return pick(e);
  const b=find(n.dataset.next);if(!b||!col)return;const old=strip(b),want=st(b)=='want';n.disabled=true;
  if(!want){n.disabled=false;return progress(b)}
  save(()=>col.doc(b.id).update(begin(b)),'Viel Spaß beim Lesen!',()=>save(()=>col.doc(b.id).set(old))).then(ok=>{if(!ok)n.disabled=false});
};
function pshow(){const p=+$('ppage').value,t=+$('ptotal').value;$('ppage').setCustomValidity(t&&p>t?'Das Buch hat weniger Seiten.':'');$('pct').textContent=(pc(p,t)??0)+' %';const b=find(pid);$('ptempo').textContent=b?paceText({...b,page:p,pages:t,log:jot(b,p)})||'Dein Lesetempo erscheint, sobald du an einem weiteren Tag eine Seite einträgst.':''}
function progress(b){pid=b.id;$('ph').textContent=b.title;$('ppage').value=b.page||'';$('ptotal').value=b.pages||'';pshow();$('pdlg').showModal()}
$('pform').oninput=()=>{pshow()};
$('pcancel').onclick=()=>$('pdlg').close();
$('pform').onsubmit=async e=>{e.preventDefault();if(await save(()=>col.doc(pid).update({page:+$('ppage').value,pages:+$('ptotal').value,log:jot(find(pid),+$('ppage').value)}),$('pct').textContent+' gelesen'))$('pdlg').close()};
$('pdone').onclick=async()=>{const b=find(pid);if(!b)return;const old=strip(b),was=deeds();if(await save(()=>col.doc(b.id).update({status:'read',done:today(),log:b.pages>0&&b.log?.length?jot(b,+b.pages):b.log||[]}),'Ab ins Regal!',()=>save(()=>col.doc(b.id).set(old)))){$('pdlg').close();cheer(was)}};
$('file').onchange=async()=>{const f=$('file').files[0];$('file').value='';if(!f)return;try{await autoCrop(f)}catch{toast('Dieses Bild lässt sich nicht öffnen. Bitte ein anderes wählen.')}};
// --- Cover zuschneiden: vier Ecken ziehen, schräge Fotos werden entzerrt. Alles läuft auf dem Gerät.
let K=null,krun=0;const CN=['oben links','oben rechts','unten rechts','unten links'];
const FULL=()=>[[0,0],[1,0],[1,1],[0,1]];
const convex=q=>q.every((p,i)=>{const a=q[(i+1)%4],b=q[(i+2)%4];return (a[0]-p[0])*(b[1]-a[1])-(a[1]-p[1])*(b[0]-a[0])>.004});
// Verkleinert stufenweise, damit Maserung und Rauschen verschwinden.
function small(cv,max){
  const k=Math.min(1,max/Math.max(cv.width,cv.height)),w=Math.max(8,Math.round(cv.width*k)),h=Math.max(8,Math.round(cv.height*k)),c=document.createElement('canvas');
  let from=cv,fw=cv.width,fh=cv.height;while(fw>w*2){const t=document.createElement('canvas');t.width=fw>>=1;t.height=fh>>=1;t.getContext('2d').drawImage(from,0,0,fw,fh);from=t}
  c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(from,0,0,w,h);return {w,h,d:x.getImageData(0,0,w,h).data};
}
// Misst jede Kante nach: quer zur groben Linie den schärfsten Farbwechsel suchen, dann die Gerade nehmen, auf der die meisten Punkte liegen.
function refine(cv,q){
  const {w,h,d}=small(cv,560),P=q.map(([a,b])=>[a*w,b*h]),R=Math.round(Math.max(w,h)*.045),lines=[];let sure=1;
  const at=(x,y,o)=>{x=Math.min(w-1.01,Math.max(0,x));y=Math.min(h-1.01,Math.max(0,y));const i=x|0,j=y|0,u=x-i,v=y-j,n=(j*w+i)*4+o;return (d[n]*(1-u)+d[n+4]*u)*(1-v)+(d[n+w*4]*(1-u)+d[n+w*4+4]*u)*v};
  for(let s=0;s<4;s++){
    const a=P[s],b=P[(s+1)%4],len=Math.hypot(b[0]-a[0],b[1]-a[1]),tx=(b[0]-a[0])/len,ty=(b[1]-a[1])/len,nx=ty,ny=-tx,pts=[],N=48;
    for(let i=0;i<N;i++){
      const t=len*(.07+.86*i/(N-1)),cx=a[0]+tx*t,cy=a[1]+ty*t,g=[];
      for(let o=-R;o<=R;o++){let z=0;for(let c=0;c<3;c++)z+=Math.abs(at(cx+nx*(o+1),cy+ny*(o+1),c)-at(cx+nx*(o-1),cy+ny*(o-1),c));g.push([z,o])}
      // die drei stärksten örtlichen Spitzen je Querschnitt
      g.filter((v,k)=>k&&k<g.length-1&&v[0]>=g[k-1][0]&&v[0]>g[k+1][0]&&v[0]>24).sort((x,y)=>y[0]-x[0]).slice(0,3).forEach(([z,o])=>pts.push([t,o,i,z]));
    }
    let best=null;
    for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++){
      const p=pts[i],u=pts[j];if(u[0]-p[0]<len*.3)continue;const m=(u[1]-p[1])/(u[0]-p[0]);if(Math.abs(m)>.14)continue;
      const k=p[1]-m*p[0],seen=new Set();let sc=0;for(const v of pts)if(Math.abs(m*v[0]+k-v[1])<1.3&&!seen.has(v[2])){seen.add(v[2]);sc+=1+Math.min(1,v[3]/160)}
      if(!best||sc>best.sc)best={m,k,sc,n:seen.size};
    }
    if(!best||best.n<N*.35)return null;
    const ins=pts.filter(v=>Math.abs(best.m*v[0]+best.k-v[1])<1.6),n=ins.length,mt=ins.reduce((z,v)=>z+v[0],0)/n,mo=ins.reduce((z,v)=>z+v[1],0)/n,m=ins.reduce((z,v)=>z+(v[0]-mt)*(v[1]-mo),0)/Math.max(1e-6,ins.reduce((z,v)=>z+(v[0]-mt)**2,0)),k=mo-m*mt;
    sure=Math.min(sure,best.n/N);lines.push([[a[0]+nx*k,a[1]+ny*k],[a[0]+tx*len+nx*(k+m*len),a[1]+ty*len+ny*(k+m*len)]]);
  }
  const meet=([a,b],[c,e])=>{const x=(a[0]-b[0])*(c[1]-e[1])-(a[1]-b[1])*(c[0]-e[0]),p=a[0]*b[1]-a[1]*b[0],o=c[0]*e[1]-c[1]*e[0];return [(p*(c[0]-e[0])-(a[0]-b[0])*o)/x,(p*(c[1]-e[1])-(a[1]-b[1])*o)/x]};
  const Q=[0,1,2,3].map(i=>{const [x,y]=meet(lines[(i+3)%4],lines[i]);return [x/w,y/h]});
  return Q.every(([a,b])=>a>-.01&&b>-.01&&a<1.01&&b<1.01)&&convex(Q)?{q:Q.map(p=>p.map(v=>Math.min(1,Math.max(0,v)))),sure}:null;
}
// Sucht das Buch ohne fremde Dienste: was sich vom Rand des Fotos abhebt, größte Fläche, deren vier Ecken.
function detect(cv){
  const {w,h,d}=small(cv,240);
  const edge=[],m=Math.max(2,Math.round(Math.min(w,h)*.035));for(let y=0;y<h;y++)for(let i=0;i<w;i++)if(i<m||y<m||i>=w-m||y>=h-m)edge.push((y*w+i)*4);
  const mid=l=>l.sort((a,b)=>a-b)[l.length>>1],bg=[0,1,2].map(o=>mid(edge.map(i=>d[i+o]))),B2=bg[0]**2+bg[1]**2+bg[2]**2+1;
  const raw=i=>Math.hypot(d[i]-bg[0],d[i+1]-bg[1],d[i+2]-bg[2]);
  // Schatten ist derselbe Untergrund, nur dunkler: dann zählt allein die Abweichung im Farbton
  const dist=i=>{const k=(d[i]*bg[0]+d[i+1]*bg[1]+d[i+2]*bg[2])/B2;return k<1&&k>.42?Math.hypot(d[i]-k*bg[0],d[i+1]-k*bg[1],d[i+2]-k*bg[2])*1.6:raw(i)};
  const e=edge.map(dist).sort((a,b)=>a-b),base=Math.max(18,e[Math.floor(e.length*.93)]*1.15);if(base>130)return null;
  let top=null;
  for(const f of [1,1.35,1.8,2.4,3.2]){
    const T=base*f,N=w*h,on=new Uint8Array(N);for(let i=0;i<N;i++)on[i]=dist(i*4)>T?1:0;
    const grow=(s,was,to)=>{const g=[s],st=[s];on[s]=to;while(st.length){const i=st.pop(),px=i%w;for(const n of [px?i-1:-1,px<w-1?i+1:-1,i-w,i+w])if(n>=0&&n<N&&on[n]==was){on[n]=to;st.push(n);g.push(n)}}return g};
    let best=[];for(let s=0;s<N;s++)if(on[s]==1){const g=grow(s,1,2);if(g.length>best.length)best=g}
    if(best.length<N*.05)continue;
    // Löcher im Buch füllen: nur was vom Bildrand aus erreichbar ist, zählt als Hintergrund
    on.fill(0);for(const i of best)on[i]=1;for(let i=0;i<N;i++){const px=i%w;if((px==0||px==w-1||i<w||i>=N-w)&&!on[i])grow(i,0,3)}
    let size=0,touch=0;for(let i=0;i<N;i++)if(on[i]!=3){size++;const px=i%w;if(px==0||px==w-1||i<w||i>=N-w)touch++}
    const ext=f=>{let v=-1e9,r=0;for(const i of best){const n=f(i%w,i/w|0);if(n>v){v=n;r=i}}return [r%w,r/w|0]};
    const p=[ext((a,b)=>-a-b),ext((a,b)=>a-b),ext((a,b)=>a+b),ext((a,b)=>b-a)],q=p.map(([a,b],i)=>[(a+(i==1||i==2?1:0))/w,(b+(i>1?1:0))/h]);
    if(!convex(q))continue;
    let both=0,quad=0;const P=q.map(([a,b])=>[a*w,b*h]);
    for(let i=0;i<N;i++){const a=i%w+.5,b=(i/w|0)+.5;let ins=true;for(let j=0;j<4&&ins;j++){const u=P[j],v=P[(j+1)%4];ins=(v[0]-u[0])*(b-u[1])-(v[1]-u[1])*(a-u[0])>=0}if(ins){quad++;if(on[i]!=3)both++}}
    const fit=both/(quad+size-both);
    if(!top||fit>top.fit)top={q,fit,touch};
  }
  if(!top||top.fit<.62)return null;
  const f=refine(cv,top.q);if(!f)return {q:top.q,sure:false};
  const P=f.q.map(([a,b])=>[a*cv.width,b*cv.height]),L=(a,b)=>Math.hypot(P[a][0]-P[b][0],P[a][1]-P[b][1]),o=[L(0,1),L(3,2)],v=[L(0,3),L(1,2)],r=(o[0]+o[1])/(v[0]+v[1]);
  const even=Math.min(...o)/Math.max(...o)>.72&&Math.min(...v)/Math.max(...v)>.72,near=f.q.every((p,i)=>Math.hypot(p[0]-top.q[i][0],p[1]-top.q[i][1])<.075);
  return {q:f.q,sure:f.sure>.62&&top.fit>.86&&top.touch<3&&even&&near&&r>.5&&r<.9};
}
// Entzerrt das Viereck zu einem geraden Cover.
function flatten(cv,q,fresh,W=600,H=900){
  const P=q.map(p=>[p[0]*(cv.width-1),p[1]*(cv.height-1)]),L=(a,b)=>Math.hypot(P[a][0]-P[b][0],P[a][1]-P[b][1]);
  let w=(L(0,1)+L(3,2))/2,h=(L(0,3)+L(1,2))/2;const k=Math.min(W/w,H/h,1);w=Math.max(20,Math.round(w*k));h=Math.max(20,Math.round(h*k));
  const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=P,dx1=x1-x2,dx2=x3-x2,sx=x0-x1+x2-x3,dy1=y1-y2,dy2=y3-y2,sy=y0-y1+y2-y3,D=dx1*dy2-dx2*dy1;
  const g=(sx*dy2-dx2*sy)/D,hh=(dx1*sy-sx*dy1)/D,a=x1-x0+g*x1,b=x3-x0+hh*x3,d=y1-y0+g*y1,e=y3-y0+hh*y3;
  const SW=cv.width,S=cv.getContext('2d',{willReadFrequently:true}).getImageData(0,0,SW,cv.height).data,c=document.createElement('canvas');c.width=w;c.height=h;const X=c.getContext('2d'),O=X.createImageData(w,h),o=O.data,MX=SW-1.001,MY=cv.height-1.001,hist=new Uint32Array(256);
  for(let j=0,n=0;j<h;j++){const v=j/(h-1);for(let i=0;i<w;i++,n+=4){
    const u=i/(w-1),z=g*u+hh*v+1,fx=Math.min(MX,Math.max(0,(a*u+b*v+x0)/z)),fy=Math.min(MY,Math.max(0,(d*u+e*v+y0)/z)),ix=fx|0,iy=fy|0,tx=fx-ix,ty=fy-iy,s=(iy*SW+ix)*4,r=s+SW*4;
    for(let t=0;t<3;t++)o[n+t]=(S[s+t]*(1-tx)+S[s+4+t]*tx)*(1-ty)+(S[r+t]*(1-tx)+S[r+4+t]*tx)*ty;
    o[n+3]=255;hist[(o[n]*77+o[n+1]*150+o[n+2]*29)>>8]++}}
  if(fresh){ // behutsam: dunkle Stellen dunkler, helle heller, nie mehr als das Anderthalbfache
    const at=p=>{let s=0;for(let i=0;i<256;i++){s+=hist[i];if(s>=w*h*p)return i}return 255},lo=Math.min(35,at(.01)),f=Math.max(1,Math.min(1.5,248/Math.max(1,at(.99)-lo)));
    for(let n=0;n<o.length;n++)if(n%4!=3)o[n]=(o[n]-lo)*f;
  }
  X.putImageData(O,0,0);return c;
}
async function toCanvas(f,max=1600){const u=typeof f=='string'?f:URL.createObjectURL(f);try{const i=new Image();i.src=u;await i.decode();const k=Math.min(1,max/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(i.naturalWidth*k));c.height=Math.max(1,Math.round(i.naturalHeight*k));const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.imageSmoothingQuality='high';x.drawImage(i,0,0,c.width,c.height);return c}finally{if(typeof f!='string')URL.revokeObjectURL(u)}}
function kdraw(done){
  const s=$('kcv');if(s.width!=K.cv.width||s.height!=K.cv.height||K.dirty){s.width=K.cv.width;s.height=K.cv.height;s.getContext('2d').drawImage(K.cv,0,0);K.dirty=false}
  $('kbox').style.aspectRatio=s.width+'/'+s.height;$('kbox').style.width=`min(100%,${(44*s.width/s.height).toFixed(2)}vh)`;
  $('kq').setAttribute('points',K.q.map(p=>p[0]*100+','+p[1]*100).join(' '));$('kshade').setAttribute('d','M0 0H100V100H0Z M'+K.q.map(p=>p[0]*100+' '+p[1]*100).join('L')+'Z');
  document.querySelectorAll('#kbox [data-c]').forEach((b,i)=>{b.style.left=K.q[i][0]*100+'%';b.style.top=K.q[i][1]*100+'%'});
  if(done!==false){const c=flatten(K.cv,K.q,$('kfresh').checked,160,240);$('kout').width=c.width;$('kout').height=c.height;$('kout').getContext('2d').drawImage(c,0,0)}
}
function kmove(i,x,y){const q=K.q.map(p=>[...p]);q[i]=[Math.min(1,Math.max(0,x)),Math.min(1,Math.max(0,y))];if(convex(q))K.q=q}
function loupe(i){
  const l=$('kloupe');l.hidden=i==null;if(i==null)return;const [x,y]=K.q[i],c=l.getContext('2d'),r=K.cv.width*.07;l.className=x<.5&&y<.5?'r':'';
  c.fillStyle='#000';c.fillRect(0,0,200,200);c.drawImage(K.cv,x*K.cv.width-r,y*K.cv.height-r,2*r,2*r,0,0,200,200);c.strokeStyle='#ffbe55';c.lineWidth=3;c.beginPath();for(const n of [K.q[(i+1)%4],K.q[(i+3)%4]]){c.moveTo(100,100);c.lineTo(100+(n[0]-x)*K.cv.width/r*100,100+(n[1]-y)*K.cv.height/r*100)}c.stroke();
}
const take1=(cv,q,fresh)=>new Promise(ok=>flatten(cv,q,fresh).toBlob(ok,'image/jpeg',.88));
// Normalfall: Foto rein, fertiges Cover raus. Nur wenn die Kanten nicht sicher sind, öffnet sich der Zuschnitt.
async function autoCrop(f){
  const me=++krun;$('pinfo').textContent='Cover wird zugeschnitten …';
  let cv;try{cv=await toCanvas(f)}catch(e){$('pinfo').textContent='';throw e}
  if(me!=krun||!$('dlg').open)return;
  // Fotos vom iPhone sind 3:4 oder 9:16. Ein Bild im Buchformat ist schon ein fertiges Cover.
  const a=cv.width/cv.height,whole=a>.6&&a<.72;let d=null;if(!whole)try{d=detect(cv)}catch(e){console.warn('Kantensuche',e)}
  if(!d?.sure&&!whole){$('pinfo').textContent='';return crop(cv,null,d?.q)}
  const q=whole?FULL():d.q,b=await take1(cv,q,!whole);if(me!=krun||!$('dlg').open||!b)return;
  blob=b;photo={cv,q};preview();$('pinfo').textContent=whole?'Bild als Ganzes übernommen. Mit „Zuschneiden“ kannst du es anpassen.':'Automatisch zugeschnitten. Passt etwas nicht, tippe auf „Zuschneiden“.';
}
async function crop(from,known,auto){
  const me=++krun,cv=from instanceof HTMLCanvasElement?from:await toCanvas(from);if(me!=krun)return;
  const a=cv.width/cv.height;
  K={cv,q:known||auto||(a>.58&&a<.72?FULL():[[.06,.06],[.94,.06],[.94,.94],[.06,.94]]),dirty:true};
  $('kinfo').textContent=auto?'Die Kanten waren nicht ganz eindeutig. Zieh die Ecken zurecht, falls nötig.':'Zieh die vier Ecken auf die Ecken des Buchs.';
  if(!$('kdlg').open)$('kdlg').showModal();kdraw();
}
document.querySelectorAll('#kbox [data-c]').forEach((b,i)=>{
  let off=null;b.setAttribute('aria-label','Ecke '+CN[i]);
  b.onpointerdown=e=>{e.preventDefault();b.focus({preventScroll:true});b.setPointerCapture(e.pointerId);const r=$('kbox').getBoundingClientRect();off=[K.q[i][0]-(e.clientX-r.left)/r.width,K.q[i][1]-(e.clientY-r.top)/r.height];loupe(i)};
  b.onpointermove=e=>{if(!off)return;const r=$('kbox').getBoundingClientRect();kmove(i,(e.clientX-r.left)/r.width+off[0],(e.clientY-r.top)/r.height+off[1]);kdraw(false);loupe(i)};
  b.onpointerup=b.onpointercancel=()=>{if(off){off=null;loupe(null);kdraw()}};
  b.onkeydown=e=>{const s=e.shiftKey?.03:.005,m={ArrowLeft:[-s,0],ArrowRight:[s,0],ArrowUp:[0,-s],ArrowDown:[0,s]}[e.key];if(m){e.preventDefault();kmove(i,K.q[i][0]+m[0],K.q[i][1]+m[1]);kdraw()}};
});
$('kturn').onclick=()=>{const o=K.cv,c=document.createElement('canvas');c.width=o.height;c.height=o.width;const x=c.getContext('2d',{willReadFrequently:true});x.translate(c.width,0);x.rotate(Math.PI/2);x.drawImage(o,0,0);const t=K.q.map(([a,b])=>[1-b,a]);K={cv:c,q:[t[3],t[0],t[1],t[2]],dirty:true};kdraw()};
$('kall').onclick=()=>{K.q=FULL();kdraw()};
$('kfresh').onchange=()=>kdraw();
$('kno').onclick=()=>$('kdlg').close();
$('kdlg').onclose=()=>loupe(null);
$('kok').onclick=()=>{const {cv,q}=K;flatten(cv,q,$('kfresh').checked).toBlob(b=>{if(!b)return toast('Das Bild ließ sich nicht zuschneiden.');blob=b;photo={cv,q};preview();$('pinfo').textContent='';$('kdlg').close()},'image/jpeg',.88)};
$('recut').onclick=async()=>{try{photo?await crop(photo.cv,photo.q):await crop(blob||src(cover),FULL())}catch{toast('Dieses Bild lässt sich nicht öffnen.')}};
const dataUrl=b=>new Promise((ok,no)=>{const f=new FileReader();f.onload=()=>ok(f.result);f.onerror=()=>no(f.error);f.readAsDataURL(b)});
function info(t){$('sinfo').textContent=t;$('sinfo').hidden=!t}
// --- Suche im Netz
async function search(text){
  const q=text.trim(),me=++run;if(!q)return info('Bitte zuerst Titel, Autor oder ISBN eingeben.');
  info('Suche läuft …');$('hits').innerHTML='';$('find').disabled=true;
  let r;try{r=await lookup.find(q)}catch{r={books:[],failed:true}}
  if(me!=run)return;$('find').disabled=false;hits=r.books;
  if(!hits.length)return info(r.failed?'Die Buchdatenbanken sind gerade nicht erreichbar. Du kannst das Buch von Hand eintragen.':'Nichts gefunden. Bitte von Hand eintragen.');
  if(lookup.isbn(q))return take(hits[0],me);
  info('Welches ist es?');
  $('hits').innerHTML=hits.map((b,i)=>`<button type="button" data-hit="${i}"><i>${okUrl(b.covers[0])?`<img src="${esc(okUrl(b.covers[0]))}" alt="" referrerpolicy="no-referrer">`:''}</i><span><b>${esc(b.title)}</b><small>${[b.author,b.pages?b.pages+' Seiten':''].filter(Boolean).map(esc).join(' · ')}</small></span></button>`).join('');
}
async function take(b,me){
  $('hits').innerHTML='';
  const put=x=>{$('title').value=String(x.title).slice(0,200);$('author').value=String(x.author||'').slice(0,150);$('pages').value=x.pages>0&&x.pages<10000?x.pages:'';$('genre').value=GENRES.includes(x.genre)?x.genre:'';if(x.series&&!$('series').value){$('series').value=String(x.series).slice(0,120);$('vol').value=x.vol>0&&x.vol<1000?x.vol:'';$('dser').open=true}fields()};
  put(b);info('Cover wird gesucht …');
  let covers=b.covers;
  if(!covers.length&&b.isbn){try{covers=(await lookup.find(b.isbn)).books[0]?.covers||[]}catch{}}
  const u=await lookup.cover(covers.map(okUrl).filter(Boolean));if(me!=run)return;
  if(u){
    cover=u;blob=null;photo=null;
    // Wenn die Datenbank es erlaubt, liegt das Cover danach auf dem Gerät, sonst wird es verlinkt.
    try{const r=await fetch(u,{signal:AbortSignal.timeout(8000),referrerPolicy:'no-referrer'});if(r.ok){const s=await shrink(await r.blob());if(me!=run)return;blob=s}}catch{}
    if(me!=run)return;preview();
  }
  info(u?'Gefunden. Bitte kurz prüfen, dann speichern.':'Gefunden, aber ohne Cover. Du kannst es unten fotografieren.');
}
$('find').onclick=()=>{const i=lookup.isbn($('title').value);search(i||$('title').value+' '+$('author').value)};
$('hits').onclick=e=>{const h=e.target.closest('[data-hit]');if(h&&hits[h.dataset.hit])take(hits[h.dataset.hit],++run)};
// --- Barcode
let camRun=0;
const script=u=>new Promise((ok,no)=>{if(window.ZXing)return ok();const x=document.createElement('script');x.src=u;x.onload=ok;x.onerror=()=>{x.remove();no(Error('script'))};document.head.append(x)});
function camOff(){camRun++;const v=$('video');v.srcObject?.getTracks().forEach(t=>t.stop());v.srcObject=null}
const cv=document.createElement('canvas'),cx=cv.getContext('2d',{willReadFrequently:true});
const oneD=Z=>new Z.MultiFormatOneDReader(new Map([[Z.DecodeHintType.POSSIBLE_FORMATS,[Z.BarcodeFormat.EAN_13]],[Z.DecodeHintType.TRY_HARDER,true]]));
function decode(reader,Z){
  const w=cv.width,h=cv.height,d=cx.getImageData(0,0,w,h).data,g=new Uint8ClampedArray(w*h);
  for(let i=0,j=0;i<g.length;i++,j+=4)g[i]=(d[j]*77+d[j+1]*150+d[j+2]*29)>>8;
  try{return reader.decode(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.RGBLuminanceSource(g,w,h)))).getText()}catch{return ''}
}
// Liest den Streifen in der Bildmitte und gibt den Strichcode zurück, oder ''.
function readCode(v,reader,Z){
  const W=v.videoWidth,H=v.videoHeight;if(!W)return '';
  const sh=Math.round(H*.6),w=Math.min(1280,W),h=Math.round(sh*w/W);if(cv.width!=w||cv.height!=h){cv.width=w;cv.height=h}
  cx.drawImage(v,0,(H-sh)/2,W,sh,0,0,w,h);return decode(reader,Z);
}
async function readPhoto(f){
  await script('zxing.min.js');const Z=window.ZXing,reader=oneD(Z),u=URL.createObjectURL(f);
  try{
    const i=new Image();i.src=u;await i.decode();
    for(const max of [1600,1000,2400])for(const turn of [0,1]){
      const k=Math.min(1,max/Math.max(i.naturalWidth,i.naturalHeight)),w=Math.round(i.naturalWidth*k),h=Math.round(i.naturalHeight*k);
      cv.width=turn?h:w;cv.height=turn?w:h;if(turn){cx.translate(h,0);cx.rotate(Math.PI/2)}
      cx.drawImage(i,0,0,w,h);cx.setTransform(1,0,0,1,0,0);
      const n=lookup.isbn(decode(reader,Z));if(n)return n;
    }
    return '';
  }finally{URL.revokeObjectURL(u)}
}
$('bimg').onchange=async()=>{
  const f=$('bimg').files[0];$('bimg').value='';if(!f)return;
  camOff();const me=camRun;$('vinfo').textContent='Foto wird gelesen …';let n='';try{n=await readPhoto(f)}catch{}
  if(me!=camRun)return;if(!n){$('vinfo').textContent='Kein Strichcode mit 978 oder 979 erkannt. Bitte näher ran und gerade halten.';return}
  $('vdlg').close();$('title').value=n;search(n);
};
$('scanb').onclick=async()=>{
  camOff();const me=camRun,v=$('video');$('vinfo').textContent='Kamera startet …';$('vdlg').showModal();
  try{
    if(!navigator.mediaDevices)throw Error('keine Kamera');
    const [stream]=await Promise.all([navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'environment',width:{ideal:1920},height:{ideal:1080}}}),script('zxing.min.js').catch(()=>{})]);
    if(me!=camRun||!window.ZXing){stream.getTracks().forEach(t=>t.stop());if(me!=camRun)return;throw Error('Leser fehlt')}
    v.srcObject=stream;await v.play();if(me!=camRun)return;
    const Z=window.ZXing,reader=oneD(Z);
    $('vinfo').textContent='Strichcode auf der Rückseite in den Rahmen halten.';
    (function tick(){
      if(me!=camRun)return;const t=readCode(v,reader,Z),i=lookup.isbn(t);
      if(i){$('vdlg').close();$('title').value=i;return search(i)}
      if(t)$('vinfo').textContent='Das ist keine Buchnummer. Gesucht ist der Strichcode mit 978 oder 979.';
      setTimeout(tick,150);
    })();
  }catch(e){if(me==camRun){camOff();$('vinfo').textContent=(e?.name=='NotAllowedError'?'Die Kamera ist nicht erlaubt.':'Die Kamera ließ sich nicht starten.')+' Fotografiere den Strichcode oder gib die ISBN ins Titelfeld ein.'}}
};
$('vstop').onclick=()=>$('vdlg').close();
$('vdlg').onclose=camOff;
document.addEventListener('visibilitychange',()=>{if(document.hidden&&$('vdlg').open)$('vdlg').close()});
$('dlg').onclose=()=>{run++;krun++;photo=K=null};
// --- Sicherung
const plain=m=>Object.fromEntries(m);
function pack(){
  const used=new Set(books.map(b=>b.cover));
  return JSON.stringify({app:'mein-buecherregal',version:1,exported:new Date().toISOString(),books:plain(store.mem.books),goals:plain(store.mem.goals),covers:Object.fromEntries([...store.mem.covers].filter(([k])=>used.has(k)))});
}
const days=()=>{const t=+keep('saved');return t?Math.floor((Date.now()-t)/864e5):null};
function nudge(){
  const d=days();$('last').textContent='Deine Bücher liegen nur auf diesem Gerät. '+(d==null?'Es gibt noch keine Sicherung.':d<1?'Letzte Sicherung: heute.':`Letzte Sicherung: vor ${d} ${d==1?'Tag':'Tagen'}.`);
  $('nudge').hidden=!(books.length>=5&&(d==null||d>=30));$('nudge').textContent='Zeit für eine Sicherung: Ganz unten auf „Exportieren“ tippen und die Datei in iCloud Drive ablegen.';
}
/*give*/
// Gibt eine Datei über das Teilen-Menü oder als Download heraus; false heißt abgebrochen.
async function give(f){
  if(navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]});return true}catch(e){if(e?.name=='AbortError')return false}}
  const u=URL.createObjectURL(f),a=document.createElement('a');a.href=u;a.download=f.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);return true;
}
/*end*/
$('exp').onclick=async()=>{
  const name=`Buecherregal-${today()}.json`,f=new File([pack()],name,{type:'application/json'});
  if(await give(f)){keep('saved',Date.now());nudge();toast('Sicherung erstellt')}
};
const obj=x=>x&&typeof x=='object'&&!Array.isArray(x)?x:{};
const str=(x,n)=>typeof x=='string'?x.slice(0,n):'',int=(x,n)=>Math.max(0,Math.min(n,Math.floor(+x)||0));
function unpack(text){
  const j=JSON.parse(text);if(j?.app!='mein-buecherregal'||j.version!=1)throw Error('format');
  const ops=[],C=obj(j.covers);let neu=0,upd=0;
  for(const [id,v] of Object.entries(obj(j.books))){
    const title=str(v?.title,200).trim();if(!okId(id)||!title)continue;
    const old=store.mem.books.get(id),updated=int(v.updated,9e15);if(old&&(old.updated||0)>=updated)continue;
    let c=okCover(v.cover);
    if(okId(c)){if(typeof C[c]=='string'&&C[c].length<8e6&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(C[c]))ops.push(['covers',c,C[c]]);else if(!store.mem.covers.has(c))c=''}
    ops.push(['books',id,{title,author:str(v.author,150),genre:str(v.genre,60),status:NAMES[v.status]?v.status:'want',rating:int(v.rating,5),done:nice(v.done)?v.done:'',note:str(v.note,2000),page:int(v.page,99999),pages:int(v.pages,99999),cover:c,added:int(v.added,9e15),updated,
      series:str(v.series,120).trim(),vol:Math.max(0,Math.min(999,Math.round((+v.vol||0)*10)/10)),seriesTotal:int(v.seriesTotal,999),lent:str(v.lent,80).trim(),lentOn:nice(v.lentOn)?v.lentOn:'',
      log:(Array.isArray(v.log)?v.log:[]).filter(x=>Array.isArray(x)&&nice(x[0])).map(x=>[x[0],int(x[1],99999)]).slice(-400)}]);
    old?upd++:neu++;
  }
  for(const [y,v] of Object.entries(obj(j.goals)))if(/^\d{4}$/.test(y)&&int(v?.updated,9e15)>(store.mem.goals.get(y)?.updated||0))ops.push(['goals',y,{count:int(v.count,999),updated:int(v.updated,9e15)}]);
  return {ops,neu,upd};
}
$('imp').onchange=async()=>{
  const f=$('imp').files[0];if(!f)return;let r;
  try{r=unpack(await f.text())}catch{$('imp').value='';return toast('Das ist keine Sicherung aus dieser App.')}
  $('imp').value='';
  if(await save(()=>store.write(r.ops)))toast(r.neu+r.upd?`Importiert: ${r.neu} neu, ${r.upd} aktualisiert`:'Alles schon auf dem neuesten Stand.');
};
$('nopic').onclick=()=>{$('pinfo').textContent='';blob=null;photo=null;cover='';$('file').value='';preview()};
$('gf').onsubmit=e=>{e.preventDefault();const v=+$('goal').value||0;if(goals)save(()=>goals.doc(today().slice(0,4)).set({count:v}),v?'Jahresziel gespeichert':'Jahresziel entfernt').then(ok=>ok&&$('goal').blur())};
$('add').onclick=()=>open();
$('tabs').onclick=e=>{const t=e.target.closest('[data-tab]');if(t){tab=t.dataset.tab;$('q').value='';keep('tab',tab);draw()}};
$('q').oninput=draw;
$('stats').onclick=e=>{
  const sec=e.target.closest('[data-fold]'),id=sec?.dataset.fold,head=e.target.closest('[aria-expanded]');
  if(head){const o=head.getAttribute('aria-expanded')!='true';head.setAttribute('aria-expanded',o);sec.querySelector('.body').inert=!o;folds[id]=o;keep('folds',JSON.stringify(folds));return}
  const nv=e.target.closest('[data-vol]');if(nv){const x=sagas().find(x=>x.name==nv.dataset.vol);if(x?.next)open(null,{title:'',author:x.author,genre:x.genre,series:x.name,vol:x.next.vol,seriesTotal:x.total,status:'want'});return}
  const bk=e.target.closest('[data-id]');if(bk&&find(bk.dataset.id))return open(find(bk.dataset.id));
  if(e.target.closest('#chron'))return chronicle();
  const more=e.target.closest('.more');
  if(more){const all=!full.has(id);all?full.add(id):full.delete(id);const rows=sec.querySelectorAll('.it');rows.forEach((x,i)=>x.hidden=!all&&i>=FEW);more.textContent=all?'Weniger zeigen':`Alle ${rows.length} zeigen`;if(!all)sec.scrollIntoView({block:'nearest'});return}
  const f=e.target.closest('[data-find]');if(f){$('q').value=f.dataset.find;draw();scrollTo(0,0)}};
$('sort').onchange=()=>{keep('sort',$('sort').value);draw()};
$('stars').onclick=e=>{const s=e.target.closest('[data-s]');if(s){rating=rating==s.dataset.s?0:+s.dataset.s;stars()}};
$('cancel').onclick=()=>$('dlg').close();
$('form').oninput=()=>{fields()};
$('lent').oninput=()=>{if($('lent').value.trim()&&!$('lentOn').value)$('lentOn').value=today()};
$('series').onchange=()=>{const x=sagas().find(x=>norm(x.name)==norm($('series').value));if(!x)return;$('series').value=x.name;if(!$('vol').value)$('vol').value=x.next?.vol||Math.floor(x.top)+1;if(!$('seriesTotal').value)$('seriesTotal').value=x.total||'';if(!$('author').value)$('author').value=x.author};
$('form').onsubmit=async e=>{
  e.preventDefault();const title=$('title').value.trim();if(!title||!col)return;
  const s=$('status').value,old=edit&&find(edit),id=edit||crypto.randomUUID(),btn=e.submitter||$('form').querySelector('.main');
  const b={...(old?strip(old):{added:Date.now()}),title,author:$('author').value.trim(),genre:$('genre').value,status:s,rating:s=='read'?rating:0,done:s=='read'?$('done').value:'',note:$('note').value.trim(),page:s=='reading'?+$('page').value||0:old?.page||0,pages:+$('pages').value||0,cover,
    series:$('series').value.trim(),vol:$('series').value.trim()?+$('vol').value||0:0,seriesTotal:$('series').value.trim()?+$('seriesTotal').value||0:0,lent:$('lent').value.trim(),lentOn:$('lent').value.trim()?$('lentOn').value:''};
  const was=deeds();
  if(s=='reading'&&(!old||st(old)!='reading'))b.log=[[today(),b.page]];else if(s=='reading'&&(b.page!=old.page||!old.log?.length))b.log=jot(old,b.page);else if(s=='read'&&old&&st(old)=='reading'&&b.done==today()&&b.pages&&old.log?.length)b.log=jot(old,b.pages);
  btn.disabled=true;
  if(blob){try{const k=crypto.randomUUID();await store.write([['covers',k,await dataUrl(blob)]]);b.cover=cover=k;blob=null}catch{toast('Das Cover konnte nicht gespeichert werden. Ist auf dem iPhone noch Platz?');btn.disabled=false;return}}
  if(await save(()=>col.doc(id).set(b),'Gespeichert')){if(old?.cover&&old.cover!=b.cover)okId(old.cover)&&store.write([['covers',old.cover]]).catch(()=>{});$('dlg').close();tab=s;keep('tab',tab);$('q').value='';draw();cheer(was)}
  btn.disabled=false;
};
$('del').onclick=async()=>{const b=find(edit);if(!b||!col)return;if(await save(()=>col.doc(b.id).delete(),'Buch gelöscht',()=>save(()=>col.doc(b.id).set(strip(b)))))$('dlg').close()};
$('copy').onclick=async()=>{
  const t=Object.keys(NAMES).map(k=>NAMES[k]+'\n'+(books.filter(b=>st(b)==k).sort(SORT.title).map(b=>'- '+b.title+(b.author?', '+b.author:'')+(num(b)?` (${num(b)}/5)`:'')+(nice(b.done)?', '+nice(b.done):'')).join('\n')||'-')).join('\n\n');
  try{await navigator.clipboard.writeText(t);toast('Liste kopiert')}catch{toast('Kopieren wurde vom Browser abgelehnt.')}
};
// --- Vorname und Begrüßung, nur auf diesem Gerät
function greet(){
  const n=(keep('name')||'').trim(),h=new Date().getHours();$('hi').hidden=!n;$('ttl').textContent=n?'Dein Bücherregal':'Mein Bücherregal';
  $('hi').textContent=n?(h<5?`Noch wach, ${n}?`:h<11?`Guten Morgen, ${n}!`:h<18?`Hallo, ${n}!`:`Guten Abend, ${n}!`):'';
}
greet();
$('pen').onclick=()=>{$('name').value=keep('name')||'';$('ndlg').showModal();$('name').focus()};
$('nno').onclick=()=>$('ndlg').close();
$('nform').onsubmit=e=>{e.preventDefault();const n=$('name').value.trim();keep('name',n);$('ndlg').close();greet();if(!n)toast('Begrüßung ausgeschaltet')};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)greet()});
// --- Aussehen
const swatch=L=>{const c=L.col,wood=L.pic.board;return `<svg viewBox="0 0 100 74" aria-hidden="true"><path fill="${L.pic.bg}" d="M0 0h100v74H0z"/><path fill="${L.pic.wall}" d="M0 0h100v50H0z"/>${L.mini||''}${[[8,30,1],[20,36,2],[33,27,5],[45,33,0]].map(([x,h,i])=>`<path fill="${c[i][0]}" d="M${x} ${50-h}h10v${h}H${x}z"/>${L.plain?'':`<path fill="${L.pic.brass}" d="M${x} ${54-h}h10v2H${x}zM${x} 44h10v2H${x}z"/>`}`).join('')}<path fill="${wood}" d="M0 50h100v5H0z"/><path fill="${L.pic.num}" d="M8 61h34v6H8z"/></svg>`};
function dress(){
  const L=LK();$('askt').textContent=L.ask;$('oh').textContent=L.draw;$('ch').textContent=L.chron;
  $('looks').lastElementChild.innerHTML=Object.entries(LOOKS).map(([k,x])=>`<button data-look="${k}" aria-pressed="${k==look}">${swatch(x)}${x.name}</button>`).join('');
}
$('looks').onclick=e=>{const k=e.target.closest('[data-look]')?.dataset.look;if(!k||k==look)return;const y=$('looks').getBoundingClientRect().top;look=k;keep('look',k);wear();dress();draw();fonts();scrollBy(0,$('looks').getBoundingClientRect().top-y);$('looks').querySelector('[aria-pressed=true]').focus({preventScroll:true})};
dress();
if(NAMES[keep('tab')]||keep('tab')=='stats')tab=keep('tab');
if(SORT[keep('sort')])$('sort').value=keep('sort');
draw();stars();fonts();
(async()=>{
  try{
    await store.load();
    col=store.collection('books');goals=store.collection('goals');
    goals.onSnapshot(s=>{const d=s.docs.find(d=>d.id==today().slice(0,4));goal=Math.max(0,d?.data().count|0);if(document.activeElement!=$('goal'))$('goal').value=goal||'';draw()});
    col.onSnapshot(s=>{
      const first=!loaded;loaded=true;$('add').disabled=false;
      books=s.docs.map(d=>({...d.data(),id:d.id}));
      if(first&&NAMES[tab]&&!books.some(b=>st(b)==tab))tab=['reading','read','want'].find(k=>books.some(b=>st(b)==k))||tab;
      draw();if($('dlg').open)fields();
    });
    navigator.storage?.persist?.().catch(()=>{});
  }catch{$('sum').textContent='Der Speicher ist nicht verfügbar. Bitte den privaten Modus beenden und neu öffnen.'}
})();
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform=='MacIntel'&&navigator.maxTouchPoints>1);
$('inst').hidden=!ios||navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
navigator.serviceWorker?.register('sw.js').catch(()=>{});
// --- Patch Notes aus CHANGELOG.md, immer frisch aus dem Netz, damit auch eine noch nicht geladene Version drinsteht
let latest='';
const newer=(a,b)=>{const x=a.split('.'),y=b.split('.');for(let i=0;i<3;i++)if(+x[i]!=+y[i])return +x[i]>+y[i];return false};
const fresh=async u=>{const r=await fetch(u,{cache:'no-store',signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error(r.status);return r};
function notes(md){
  return md.split(/^## /m).slice(1).map(p=>{const [h,...l]=p.split('\n'),m=h.match(/^(\d+\.\d+\.\d+)\s*(?:\((.+?)\))?/);return m&&{v:m[1],d:m[2]||'',l:l.filter(x=>x.startsWith('- ')).map(x=>x.slice(2).trim())}}).filter(Boolean);
}
async function patch(){
  $('pgo').hidden=!latest;$('plist').innerHTML='<p role="status">Wird geladen …</p>';$('patch').showModal();
  try{
    const l=notes(await (await fresh('CHANGELOG.md')).text());if(!l.length)throw Error('leer');
    $('plist').innerHTML=l.map(x=>{const tag=newer(x.v,VERSION)?'Neu':x.v==VERSION?'Deine Version':'';return `<section${tag=='Neu'?' class="new"':''}><h3>Version ${esc(x.v)}${tag?`<em>${tag}</em>`:''}</h3><small>${esc(x.d)}</small><ul>${x.l.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></section>`}).join('');
  }catch{$('plist').innerHTML='<p role="status">Die Patch Notes lassen sich gerade nicht laden. Bist du online?</p>'}
}
$('vnotes').onclick=patch;$('pno').onclick=()=>$('patch').close();
$('patch').onclick=e=>{if(e.target==$('patch'))$('patch').close()};
// --- Version: vergleicht die laufende Fassung mit der veröffentlichten
$('ver').textContent=`Version ${VERSION} vom ${nice(STAND)}`;
let vbusy=false;
async function check(){
  if(vbusy)return;vbusy=true;$('vgo').disabled=true;$('vst').textContent='Wird geprüft …';
  try{
    const v=(await (await fresh('version.json')).json()).version;if(!/^\d+\.\d+\.\d+$/.test(v))throw Error('version');
    latest=newer(v,VERSION)?v:'';
    $('vst').textContent=latest?`Version ${latest} ist verfügbar.`:'Du hast die aktuelle Version.';
  }catch{latest='';$('vst').textContent='Gerade nicht prüfbar. Bist du online?'}
  $('vgo').textContent=latest?'Jetzt aktualisieren':'Erneut prüfen';$('vgo').className=latest?'main':'ghost';$('vnotes').textContent=latest?'Neu in '+latest:'Patch Notes';$('vgo').disabled=false;vbusy=false;
}
// Der Helfer (sw.js) lädt die neue Fassung vollständig, erst dann wird umgeschaltet. Bücher liegen in der Datenbank und bleiben unberührt.
async function update(){
  if(vbusy)return;vbusy=true;$('vgo').disabled=true;$('vst').textContent='Wird geladen …';
  try{
    const reg=await navigator.serviceWorker?.getRegistration();if(!reg)return location.reload();
    await reg.update();const w=reg.installing||reg.waiting;
    if(w)await new Promise(ok=>{const t=setTimeout(ok,30000),f=()=>{if(/activated|redundant/.test(w.state)){clearTimeout(t);ok()}};w.onstatechange=f;f()});
    if(await caches.has('buecherregal-'+latest))return location.reload();
    $('vst').textContent='Die neue Version wird gerade noch verteilt. Versuch es in ein paar Minuten noch einmal.';
  }catch{$('vst').textContent='Das Update hat nicht geklappt. Bitte mit Internet noch einmal versuchen.'}
  vbusy=false;$('vgo').disabled=false;
}
$('pgo').onclick=()=>{$('patch').close();update()};
$('vgo').onclick=()=>latest?update():check();
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!latest)check()});
check();
}

// Bewegte Szenen: an die Kopfgröße anpassen und anhalten, sobald sie nicht zu sehen sind
{const h=document.querySelector('header'),fx=[...h.querySelectorAll('.fx')];
new ResizeObserver(()=>h.style.setProperty('--fx',Math.max(h.clientWidth/800,h.clientHeight/360))).observe(h);
new IntersectionObserver(([e])=>fx.forEach(x=>x.classList.toggle('still',!e.isIntersecting))).observe(h)}
