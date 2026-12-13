const N=NOTITIES.length,s=document.getElementById('s'),film=document.getElementById('film'),zw=document.getElementById('zw'),V=new Map();
const nr=i=>String(i+1).padStart(2,0),IN=i=>`clips/${nr(i)}.mp4?v=321bd7a6`,LUS=i=>`clips/${nr(i)}-loop.mp4?v=321bd7a6`,FOTO=i=>`clips/${nr(i)}.jpg?v=321bd7a6`;
let nu=-1,z=1,beurt=0,start=0,pop=null,boven=null;
const pak=u=>{let v=V.get(u);if(!v){v=/\.jpg/.test(u)?new Image():document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';v.loop=u.includes('loop');v.src=u;V.set(u,v);s.prepend(v)}return v};
// pas naar voren als het eerste beeld er echt staat, zo flitst er niets.
// Een clip die al eens speelde, toont na currentTime=0 soms eerst nog zijn oude beeld: wacht dan op het volgende.
const naarVoor=v=>{v.style.zIndex=++z;boven=v};
const toon=(v,b)=>{v.onended=null;v.currentTime=0;const k=(_,m)=>{if(b!==beurt)return;if(v.seeking||m.mediaTime>.5)return v.requestVideoFrameCallback(k);naarVoor(v);for(const w of V.values())if(w!==v&&w.pause)w.pause()};v.requestVideoFrameCallback(k);v.play().catch(()=>{})};
const lus=(i,b)=>toon(pak(LUS(i)),b);
function ga(i,film_=true){if(i<0||i>=N||i===nu)return;const vooruit=i===nu+1&&film_;if(nu>=0&&!start&&vooruit)start=Date.now();nu=i;const b=++beurt;
 if(vooruit){const v=pak(IN(i));toon(v,b);v.onended=()=>b===beurt&&lus(i,b)}
 else{const f=pak(FOTO(i)),op=()=>{if(b===beurt){naarVoor(f);lus(i,b)}};f.decode().then(op,op)}
 const houd=new Set;for(const j of[i-1,i,i+1,i+2])if(j>=0&&j<N){houd.add(FOTO(j));if(j>=i)houd.add(IN(j));if(j<i+2)houd.add(LUS(j))}
 setTimeout(()=>{if(b!==beurt)return;for(const u of houd)pak(u);for(const[u,v]of V)if(!houd.has(u)&&v!==boven){if(v.pause){v.pause();v.removeAttribute('src');v.load()}v.remove();V.delete(u)}},vooruit?700:50);
 history.replaceState(0,'','#'+(i+1));meld()}
const meld=()=>pop&&!pop.closed&&pop.postMessage({nu,start},'*');
const sluit=()=>{film.pause();film.style.display='none'};
const scherm=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{});
function toets(k){
 if(['ArrowRight','ArrowDown','PageDown',' ','Enter','klik'].includes(k)){if(zw.style.display==='block')zw.style.display='none';else{sluit();ga(nu+1)}}
 else if(['ArrowLeft','ArrowUp','PageUp','Backspace'].includes(k)){if(film.style.display==='block')sluit();else ga(nu-1)}
 else if(k==='Home')ga(0);else if(k==='End')ga(N-1);
 else if(k==='b'||k==='.')zw.style.display=zw.style.display==='block'?'none':'block';
 else if(k==='f'||k==='F5')scherm();
 else if(k==='r'){start=0;meld()}
 else if(k==='v'){if(film.style.display==='block')sluit();else if(film.readyState>1){film.style.display='block';film.currentTime=0;film.play()}}
 else if(k==='p'){pop=window.open('spreker.html','spreker','width=1100,height=760')}
 else return false;return true}
addEventListener('keydown',e=>{if(e.ctrlKey||e.altKey||e.metaKey)return;const k=e.key.length===1?e.key.toLowerCase():e.key;if(e.repeat){e.preventDefault();return}if(toets(k))e.preventDefault()});
// op een gsm: tik links om terug te gaan
addEventListener('click',e=>toets(e.clientX<innerWidth/4&&matchMedia('(pointer:coarse)').matches?'ArrowLeft':'klik'));
addEventListener('message',e=>{if(e.source!==pop&&e.data?.hallo)pop=e.source;if(e.source!==pop)return;if(e.data?.hallo)meld();else if(e.data?.toets)toets(e.data.toets)});
let m;addEventListener('mousemove',()=>{document.body.classList.remove('op');clearTimeout(m);m=setTimeout(()=>document.body.classList.add('op'),1200)});document.body.classList.add('op');
const wakker=()=>navigator.wakeLock?.request('screen').catch(()=>{});wakker();addEventListener('visibilitychange',()=>document.hidden||wakker());
const h=Math.min(N,parseInt(location.hash.slice(1))||1)-1;ga(h,h===0);
