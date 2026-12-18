const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const dir=path.join(__dirname,'..');
const rows=JSON.parse(fs.readFileSync(path.join(dir,'produits.json'),'utf8'));
const ZXing=require(path.join(dir,'vendor/zxing.min.js'));
class Elem{
 constructor(){this.checked=false;this.disabled=false;this.hidden=false;this.textContent='';this.value='';this.children=[];this.className=''}
 addEventListener(){} replaceChildren(){this.children=[]} append(...c){this.children.push(...c)} getContext(){return {}} select(){}
}
const elems=new Map();
const doc={getElementById(k){if(!elems.has(k))elems.set(k,new Elem());return elems.get(k)},createElement(){return new Elem()},addEventListener(){}};
const env={document:doc,window:{addEventListener(){}},navigator:{onLine:true},localStorage:{getItem(){return null}},performance:{now:()=>0},fetch:async()=>({ok:true,json:async()=>rows}),isSecureContext:false,Map,console,ZXing,setTimeout,clearTimeout};
vm.createContext(env);vm.runInContext(fs.readFileSync(path.join(dir,'scanner.js'),'utf8'),env);
(async()=>{
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(rows.length,17);assert.equal(elems.get('catalogCount').textContent,'17 références');
 for(const field of ['sku','ean','fnsku','asin'])assert.equal(new Set(rows.map(p=>p[field])).size,17);
 for(const p of rows){
  assert.match(p.ean,/^\d{13}$/);assert.equal([...p.ean].reduce((a,d,i)=>a+Number(d)*(i%2?3:1),0)%10,0);
  for(const field of ['fnsku','ean','sku','asin']){
   vm.runInContext('show('+JSON.stringify(p[field])+',true)',env);
   assert.equal(elems.get('model').textContent,p.nom);
  }
 }
 vm.runInContext('let calls=0; feedback=()=>calls++; rearm(); show("X002RRW2ZN",false,1000); show("X002RRW2ZN",false,1300); show("7649988810725",false,1500)',env);
 assert.equal(vm.runInContext('calls',env),1,'Suppress same product even via another code');
 vm.runInContext('show("X002RRW2ZN",false,3100)',env);assert.equal(vm.runInContext('calls',env),2,'Rearm after 1.5 s without detection');
 vm.runInContext('show("X002RS3YDB",false,3200)',env);assert.equal(vm.runInContext('calls',env),3,'Different code immediately');
 vm.runInContext('show("UNKNOWN",true)',env);assert.equal(elems.get('model').textContent,'Non reconnu');
 assert.equal(elems.get('details').hidden,true);
 console.log('OK: 17 références, 68 correspondances, EAN, anti-répétition et code inconnu.');
})().catch(e=>{console.error(e);process.exit(1)});
