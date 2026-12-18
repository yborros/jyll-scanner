'use strict';
const $ = id => document.getElementById(id);
const ui = Object.fromEntries(['video','cameraIntro','cameraStatus','start','stop','torch','next','result','resultStatus','model','collection','details','sku','fnsku','ean','asin','scanCode','manual','code','sound','vibrate','voice','search','list','catalogCount','offline','install'].map(k=>[k,$(k)]));
let products=[], index=new Map(), stream=null, run=0, timer=null, starting=false, flashlight=false, lastKey='', lastSeen=0, lastResult=null, audio=null, installEvent=null;
const canvas=document.createElement('canvas');
const ctx=canvas.getContext('2d',{willReadFrequently:true});
const hints=new Map([[ZXing.DecodeHintType.POSSIBLE_FORMATS,[ZXing.BarcodeFormat.CODE_128,ZXing.BarcodeFormat.EAN_13]],[ZXing.DecodeHintType.TRY_HARDER,true]]);
const reader=new ZXing.MultiFormatReader();
reader.setHints(hints);
const normalize=s=>String(s||'').trim().toUpperCase();
function decodeCanvas(c){
  const source=new ZXing.HTMLCanvasElementLuminanceSource(c);
  const bitmap=new ZXing.BinaryBitmap(new ZXing.HybridBinarizer(source));
  try{return reader.decodeWithState(bitmap).getText()}finally{reader.reset()}
}
function activateAudio(){
  try{const C=window.AudioContext||window.webkitAudioContext;if(C){audio ||= new C(); if(audio.state==='suspended') audio.resume().catch(()=>{});}}catch{}
}
function feedback(p){
  if(ui.sound.checked&&audio?.state==='running'){
    const beep=(hz,offset)=>{const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+offset;o.frequency.value=hz;o.connect(g);g.connect(audio.destination);g.gain.setValueAtTime(.11,t);g.gain.exponentialRampToValueAtTime(.001,t+.13);o.start(t);o.stop(t+.14)};
    beep(p?960:270,0);if(!p)beep(220,.16);
  }
  if(ui.vibrate.checked&&navigator.vibrate)navigator.vibrate(p?70:[110,70,110]);
  if(ui.voice.checked&&'speechSynthesis' in window){try{speechSynthesis.cancel();const phrase=new SpeechSynthesisUtterance(p?p.nom:'Code inconnu');phrase.lang='fr-FR';phrase.rate=1;speechSynthesis.speak(phrase)}catch{}}
}
function show(raw,manual=false,now=performance.now()){
  const code=normalize(raw);if(!code)return;
  const p=index.get(code);const key=p?p.sku:code;
  if(!manual&&key===lastKey&&now-lastSeen<1500){lastSeen=now;return;}
  lastKey=key;lastSeen=now;lastResult=p||null;
  ui.result.className='result '+(p?'ok':'error');
  ui.resultStatus.textContent=p?'✓ Produit reconnu':'⚠ Code inconnu';
  ui.model.textContent=p?p.nom:'Non reconnu';
  ui.collection.textContent=p?p.collection:'Ce code ne figure pas dans le catalogue JYLL.';
  ui.details.hidden=!p;
  for(const k of ['sku','fnsku','ean','asin'])ui[k].textContent=p?p[k]:'';
  ui.scanCode.textContent='Code lu : '+code;
  ui.next.disabled=false;
  feedback(p);
}
function rearm(){
  lastKey='';lastSeen=0;lastResult=null;ui.result.className='result idle';ui.resultStatus.textContent='En attente d’un code';ui.model.textContent='—';ui.collection.textContent='';ui.details.hidden=true;ui.scanCode.textContent='';ui.next.disabled=true;
}
function setCameraStatus(txt){ui.cameraStatus.textContent=txt}
function stop(){
  run++;starting=false;clearTimeout(timer);timer=null;
  if(stream){stream.getTracks().forEach(t=>t.stop());stream=null;}
  ui.video.srcObject=null;flashlight=false;ui.torch.textContent='Lampe';ui.torch.disabled=true;ui.stop.disabled=true;ui.start.disabled=!products.length;ui.cameraIntro.hidden=false;setCameraStatus('Caméra arrêtée');
  lastKey='';lastSeen=0;
}
function tick(id){
  if(id!==run||!stream)return;
  try{
    const v=ui.video;
    if(v.readyState>=2&&v.videoWidth&&v.videoHeight){
      // The central crop corresponds to the guide; keep enough resolution for dense Code 128.
      const sw=v.videoWidth,sh=v.videoHeight;const cropH=Math.round(sh*.7),sy=Math.round((sh-cropH)/2);
      const scale=Math.min(1,1280/sw);canvas.width=Math.round(sw*scale);canvas.height=Math.round(cropH*scale);
      ctx.drawImage(v,0,sy,sw,cropH,0,0,canvas.width,canvas.height);
      try{show(decodeCanvas(canvas));}catch(e){if(!(e instanceof ZXing.ReaderException)&&!(e instanceof ZXing.NotFoundException)&&!(e instanceof ZXing.ChecksumException)&&!(e instanceof ZXing.FormatException))console.debug('Décodage:',e);}
    }
  }catch(e){console.debug('Image caméra:',e)}
  timer=setTimeout(()=>tick(id),160);
}
async function start(){
  if(starting||stream||!products.length)return;
  activateAudio();
  if(!isSecureContext||!navigator.mediaDevices?.getUserMedia){setCameraStatus('Ouvrez le site en HTTPS pour accéder à la caméra.');return;}
  const id=++run;starting=true;ui.start.disabled=true;ui.stop.disabled=false;setCameraStatus('Autorisez la caméra…');
  try{
    const s=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}}});
    if(id!==run){s.getTracks().forEach(t=>t.stop());return;}
    stream=s;ui.video.srcObject=s;await ui.video.play();
    if(id!==run)return;
    ui.cameraIntro.hidden=true;setCameraStatus('Alignez le code dans le cadre');
    const track=s.getVideoTracks()[0];ui.torch.disabled=!track.getCapabilities?.().torch;
    track.addEventListener('ended',()=>{if(id===run)stop()});
    starting=false;tick(id);
  }catch(e){
    if(id!==run)return;
    stop();setCameraStatus(e.name==='NotAllowedError'?'Caméra refusée : autorisez-la dans le navigateur.':e.name==='NotFoundError'?'Aucune caméra détectée. Utilisez la saisie manuelle.':'Caméra indisponible. Réessayez ou saisissez le code.');
  }
}
ui.start.addEventListener('click',start);ui.stop.addEventListener('click',stop);ui.next.addEventListener('click',()=>{activateAudio();rearm()});
ui.torch.addEventListener('click',async()=>{try{const t=stream?.getVideoTracks()[0];if(!t)return;await t.applyConstraints({advanced:[{torch:!flashlight}]});flashlight=!flashlight;ui.torch.textContent=flashlight?'Éteindre':'Lampe'}catch{setCameraStatus('Lampe indisponible sur cet appareil.')}});
ui.manual.addEventListener('submit',e=>{e.preventDefault();activateAudio();if(products.length){show(ui.code.value,true);ui.code.select()}});
for(const k of ['sound','vibrate','voice']){
 try{const v=localStorage.getItem('jyll-'+k);if(v!==null)ui[k].checked=v==='true'}catch{}
 ui[k].addEventListener('change',()=>{activateAudio();try{localStorage.setItem('jyll-'+k,String(ui[k].checked))}catch{}});
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(stream||starting))stop()});
window.addEventListener('pagehide',stop);
function renderList(){
  const q=normalize(ui.search.value);ui.list.replaceChildren();
  for(const p of products.filter(p=>Object.values(p).some(v=>normalize(v).includes(q)))){
    const li=document.createElement('li'),name=document.createElement('strong'),small=document.createElement('small'),codes=document.createElement('small');
    name.textContent=p.nom;small.textContent=p.collection+' · '+p.sku;codes.textContent=p.fnsku+' · '+p.ean;li.append(name,small,codes);ui.list.append(li);
  }
}
ui.search.addEventListener('input',renderList);
function connection(){
  if(!navigator.onLine)ui.offline.textContent='Hors connexion';
  else if(navigator.serviceWorker?.controller)ui.offline.textContent='Disponible hors ligne';
  else ui.offline.textContent='En ligne';
}
window.addEventListener('online',connection);window.addEventListener('offline',connection);
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;ui.install.hidden=false});
ui.install.addEventListener('click',async()=>{if(!installEvent)return;await installEvent.prompt();installEvent=null;ui.install.hidden=true});
window.addEventListener('appinstalled',()=>{ui.install.hidden=true});
async function init(){
  try{
    const res=await fetch('./produits.json');if(!res.ok)throw Error('Catalogue indisponible');products=await res.json();
    for(const p of products)for(const k of ['ean','fnsku','sku','asin']){const c=normalize(p[k]);if(index.has(c))throw Error('Code en double');index.set(c,p)}
    ui.catalogCount.textContent=products.length+' références';renderList();ui.start.disabled=false;
  }catch(e){products=[];index.clear();setCameraStatus('Catalogue indisponible. Rechargez la page en ligne.');console.error(e)}
  connection();
  if('serviceWorker' in navigator&&isSecureContext){
    try{await navigator.serviceWorker.register('./service-worker.js');navigator.serviceWorker.addEventListener('controllerchange',connection);await navigator.serviceWorker.ready;connection()}catch(e){console.warn('Hors ligne indisponible :',e)}
  }
}
init();
