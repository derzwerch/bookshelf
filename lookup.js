'use strict';
// Buchsuche: Deutsche Nationalbibliothek und Open Library.
const lookup=(()=>{
  const MAP=[[/romantasy/,'Romantasy'],[/fantasy/,'Fantasy'],[/science.?fiction/,'Science-Fiction'],[/true.?crime|wahre verbrechen|wahrer kriminalfall/,'True Crime'],[/dystop/,'Dystopie'],[/new.?adult/,'New Adult'],[/thriller/,'Thriller'],[/krimi|crime|detective|mystery/,'Krimi'],[/horror/,'Horror'],[/historische[rn]? roman|historical fiction|fiction.*historical/,'Historischer Roman'],[/erotik|erotic/,'Erotik'],[/liebesroman|romance/,'Liebesroman'],[/biogra|memoir/,'Biografie'],[/manga|comic|graphic novel/,'Comic und Manga'],[/humor/,'Humor'],[/lyrik|poetry|gedicht/,'Lyrik'],[/kurzgeschichte|short stor/,'Kurzgeschichten'],[/self-help|ratgeber/,'Ratgeber'],[/travel|reiseführer|reisebericht/,'Reise'],[/jugendbuch|young adult/,'Jugendbuch'],[/kinderbuch|juvenile/,'Kinderbuch'],[/non-?fiction|sachbuch/,'Sachbuch'],[/belletristik|fiction|fiktionale|literatur/,'Belletristik']];
  const genre=l=>{const t=l.join(' | ').toLowerCase();return MAP.find(([r])=>r.test(t))?.[1]||''};
  const get=async(u,kind)=>{const r=await fetch(u,{signal:AbortSignal.timeout(9000),credentials:'omit',referrerPolicy:'no-referrer'});if(!r.ok)throw Error(r.status);return r[kind]()};
  const digits=v=>String(v||'').replace(/[^\dXx]/g,'').toUpperCase();
  function isbn(v){
    if(/[^\d\sXx–-]/.test(String(v||'')))return '';
    const d=digits(v);
    if(/^97[89]\d{10}$/.test(d))return [...d].reduce((a,c,i)=>a+c*(i%2?3:1),0)%10?'':d;
    if(/^\d{9}[\dX]$/.test(d)&&[...d].reduce((a,c,i)=>a+(c=='X'?10:+c)*(10-i),0)%11==0){const b='978'+d.slice(0,9);return b+(10-[...b].reduce((a,c,i)=>a+c*(i%2?3:1),0)%10)%10}
    return '';
  }
  const ol=(k,v)=>`https://covers.openlibrary.org/b/${k}/${v}-L.jpg?default=false`;
  async function open(i,q){
    const j=await get('https://openlibrary.org/search.json?limit=8&fields=title,author_name,cover_i,number_of_pages_median,subject&q='+encodeURIComponent(i?'isbn:'+i:q),'json');
    return (j.docs||[]).filter(d=>d.title).map(d=>({title:d.title,author:(d.author_name||[]).slice(0,2).join(', '),pages:d.number_of_pages_median||0,genre:genre((d.subject||[]).slice(0,25)),isbn:i,covers:d.cover_i>0?[ol('id',d.cover_i)]:[]}));
  }
  const clean=s=>s.replace(/[\u0080-\u009f]/g,'').normalize('NFC').replace(/\s*[\/:;,=]\s*$/,'').trim();
  async function dnb(i,q){
    const words=q.replace(/[^\p{L}\p{N}\s]/gu,' ').split(/\s+/).filter(w=>w.length>1&&!/^(and|or|not|und)$/i.test(w)).slice(0,8);
    if(!i&&!words.length)return [];
    const t=await get('https://services.dnb.de/sru/dnb?version=1.1&operation=searchRetrieve&recordSchema=MARC21-xml&maximumRecords=8&query='+encodeURIComponent(i?'num='+i:words.map(w=>'woe='+w).join(' and ')),'text');
    const x=new DOMParser().parseFromString(t,'text/xml');
    return [...x.getElementsByTagNameNS('*','record')].filter(r=>r.getElementsByTagNameNS('*','leader').length).map(r=>{
      const all=(tag,c)=>[...r.getElementsByTagNameNS('*','datafield')].filter(f=>f.getAttribute('tag')==tag).flatMap(f=>[...f.children].filter(s=>s.getAttribute('code')==c).map(s=>clean(s.textContent)));
      const who=(all('100','a')[0]||all('700','a')[0]||'').split(/,\s*/);
      const part=all('245','n')[0],sub=all('245','p')[0];
      return {title:[all('245','a')[0],part,sub].filter(Boolean).join(', '),author:who.length==2?who[1]+' '+who[0]:who.join(' '),pages:+(all('300','a').join(' ').match(/(\d+)\s*(?:S\.|Seiten)/)?.[1]||0),genre:genre([...all('655','a'),...all('650','a'),...all('653','a')]),isbn:i||all('020','a').map(isbn).find(Boolean)||'',covers:[],series:all('800','t')[0]||'',vol:+(all('800','v')[0]?.match(/\d+/)?.[0]||0)};
    }).filter(b=>b.title);
  }
  const key=b=>(b.title.split(/[:.(]/)[0]+'|'+b.author.split(',')[0].split(' ').pop()).toLowerCase().replace(/ß/g,'ss').replace(/[^\p{L}\p{N}|]/gu,'');
  const fill=(a,b)=>({title:a.title||b.title,author:a.author||b.author,pages:a.pages||b.pages,genre:!a.genre||(a.genre=='Belletristik'&&b.genre)?b.genre||a.genre:a.genre,isbn:a.isbn||b.isbn,series:a.series||b.series||'',vol:a.series?a.vol:b.vol||0,covers:[...new Set([...a.covers,...b.covers])]});
  // Liefert {books, failed}: failed heißt, dass keine einzige Datenbank erreichbar war.
  async function find(text){
    const i=isbn(text),res=await Promise.allSettled([dnb(i,text),open(i,text)]);
    const failed=res.every(r=>r.status=='rejected'),lists=res.map(r=>r.value||[]);
    if(i){
      const hit=lists.map(l=>l[0]).filter(Boolean);if(!hit.length)return {books:[],failed};
      const b=hit.reduce(fill);b.isbn=i;b.covers.unshift(ol('isbn',i));return {books:[b],failed};
    }
    const m=new Map();
    for(let n=0;n<8;n++)for(const l of lists)if(l[n]){const k=key(l[n]);m.set(k,m.has(k)?fill(m.get(k),l[n]):l[n])}
    return {books:[...m.values()].slice(0,10),failed};
  }
  const loads=u=>new Promise(ok=>{const i=new Image(),t=setTimeout(()=>ok(false),8000);i.referrerPolicy='no-referrer';i.onload=()=>{clearTimeout(t);ok(i.naturalWidth>20)};i.onerror=()=>{clearTimeout(t);ok(false)};i.src=u});
  async function cover(urls){for(const u of urls)if(await loads(u))return u;return ''}
  return {find,cover,isbn};
})();
