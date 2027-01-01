'use strict';
// Speichert alles lokal auf dem Gerät (IndexedDB) und hält eine Kopie im Speicher.
const store=(()=>{
  const mem={books:new Map(),goals:new Map(),covers:new Map()},subs={books:[],goals:[]};let dbp;
  const open=()=>dbp??=new Promise((ok,no)=>{
    const q=indexedDB.open('buecherregal',1);
    q.onupgradeneeded=()=>{for(const n of Object.keys(mem))q.result.createObjectStore(n)};
    q.onerror=()=>no(q.error);
    q.onsuccess=()=>{q.result.onclose=()=>{dbp=null};ok(q.result)};
  }).catch(e=>{dbp=null;throw e});
  // ops: [Speicher, id, Wert]; Wert undefined löscht. Alles oder nichts.
  async function write(ops){
    if(!ops.length)return;
    const run=async()=>{const db=await open();await new Promise((ok,no)=>{const t=db.transaction(Object.keys(mem),'readwrite');t.oncomplete=ok;t.onerror=t.onabort=()=>no(t.error);for(const [s,id,v] of ops)v===undefined?t.objectStore(s).delete(id):t.objectStore(s).put(v,id)})};
    try{await run()}catch(e){if(e?.name!='InvalidStateError')throw e;dbp=null;await run()}
    for(const [s,id,v] of ops)v===undefined?mem[s].delete(id):mem[s].set(id,v);
    for(const s of new Set(ops.map(o=>o[0])))subs[s]?.forEach(f=>f());
  }
  async function load(){
    const db=await open();
    await Promise.all(Object.keys(mem).map(s=>new Promise((ok,no)=>{const q=db.transaction(s).objectStore(s).openCursor();q.onerror=()=>no(q.error);q.onsuccess=()=>{const c=q.result;if(c){mem[s].set(c.key,c.value);c.continue()}else ok()}})));
  }
  const collection=s=>({
    onSnapshot(f){const go=()=>f({docs:[...mem[s]].map(([id,v])=>({id,data:()=>v}))});subs[s].push(go);go()},
    doc:id=>({set:v=>write([[s,id,{...v,updated:Date.now()}]]),update:v=>write([[s,id,{...mem[s].get(id),...v,updated:Date.now()}]]),delete:()=>write([[s,id]])})
  });
  return {load,write,collection,mem};
})();
