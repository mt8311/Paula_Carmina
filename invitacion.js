const main=document.querySelector('main'), audio=document.querySelector('#song'), music=document.querySelector('#music'), overlay=document.querySelector('#opening');
const video=document.body.classList.contains('video-mode');
const params=new URLSearchParams(location.search);
const n=Number(document.body.dataset.pass)||1;
let autoScrollAbort=false, autoScrollStarted=false;
if(!video){
  document.querySelector('#number').textContent=n;
  document.querySelector('#persons').textContent=n===1?'Persona':'Personas';
}

const target=Date.parse('2027-02-06T16:00:00-06:00');
function tick(){
  const d=document.querySelector('#cd-d');
  if(!d) return;
  let t=Math.max(0,Math.ceil((target-Date.now())/1000));
  const v=[Math.floor(t/86400),Math.floor(t/3600)%24,Math.floor(t/60)%60,t%60];
  ['d','h','m','s'].forEach((k,i)=>document.querySelector('#cd-'+k).textContent=String(v[i]).padStart(2,'0'));
  if(!t && document.querySelector('#cd-message')) document.querySelector('#cd-message').textContent='¡Llegó el gran día!';
}
if(!video){tick();setInterval(tick,1000);}

function sync(){music.textContent=audio.paused?'♫':'Ⅱ';music.setAttribute('aria-label',audio.paused?'Reproducir música':'Pausar música')}
audio.addEventListener('play',sync);audio.addEventListener('pause',sync);audio.addEventListener('ended',sync);
music.onclick=()=>audio.paused?audio.play().catch(()=>{}):audio.pause();

function startAutoScroll(seconds){
  if(autoScrollStarted || video) return;
  autoScrollStarted=true;
  autoScrollAbort=false;
  const total=Math.max(30, seconds||75)*1000;
  const t0=performance.now();
  let route=null;

  // Begin immediately. Give text-heavy sections more reading time without pauses.
  function buildRoute(maxY, height){
    const panels=Array.from(main.children).filter(el=>el.matches('section, footer'));
    const boxes=panels.map(el=>{
      const r=el.getBoundingClientRect();
      const top=r.top+window.scrollY;
      const weight=el.matches('.family')?1.45:
        el.matches('.venue, .medium, .light, footer')?1.20:0.85;
      return {top,bottom:top+r.height,weight};
    });
    const steps=Math.max(1,Math.ceil(maxY/16));
    const cumulative=[0];
    for(let i=1;i<=steps;i++){
      const center=(i-0.5)*maxY/steps+height/2;
      // Blend nearby section speeds so changes are gradual.
      const blend=Math.min(100,height*0.18);
      let w=0;
      for(const box of boxes){
        const overlap=Math.max(0,Math.min(center+blend,box.bottom)-Math.max(center-blend,box.top));
        w+=overlap*box.weight;
      }
      const covered=boxes.reduce((sum,box)=>sum+Math.max(0,Math.min(center+blend,box.bottom)-Math.max(center-blend,box.top)),0);
      cumulative.push(cumulative[i-1]+(covered?w/covered:1));
    }
    return {maxY,height,steps,cumulative,totalWeight:cumulative[steps]};
  }
  function frame(t){
    if(autoScrollAbort) return;
    const maxY=Math.max(0,document.documentElement.scrollHeight-innerHeight);
    if(!route || route.maxY!==maxY || route.height!==innerHeight) route=buildRoute(maxY,innerHeight);
    const f=Math.max(0,Math.min(1,(t-t0)/total));
    const goal=f*route.totalWeight;
    let lo=0,hi=route.steps;
    while(hi-lo>1){const mid=(lo+hi)>>1;if(route.cumulative[mid]<=goal)lo=mid;else hi=mid;}
    const fraction=(goal-route.cumulative[lo])/(route.cumulative[hi]-route.cumulative[lo]||1);
    const y=maxY*(lo+fraction)/route.steps;
    window.scrollTo({top:y,behavior:'instant'});
    if(f<1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
function stopAutoScroll(){ autoScrollAbort=true; }
['wheel','touchstart','keydown','mousedown'].forEach(ev=>window.addEventListener(ev, stopAutoScroll, {passive:true}));

function openInvitation(playMusic=true){
  overlay.hidden=true;
  document.body.classList.remove('intro-lock');
  if(!video){
    music.hidden=false;
    if(playMusic) audio.play().catch(()=>{});
    startAutoScroll(Number(document.body.dataset.scrollDuration)||75);
  }
}
document.querySelector('#open').onclick=()=>openInvitation(true);
document.querySelector('#silent').onclick=()=>openInvitation(false);

if(video){
  overlay.hidden=true;document.body.classList.remove('intro-lock');music.hidden=true;
}else if(params.has('abierta')){
  overlay.hidden=true;document.body.classList.remove('intro-lock');music.hidden=false;audio.play().catch(()=>{});startAutoScroll(Number(document.body.dataset.scrollDuration)||75);
}else{
  document.body.classList.add('intro-lock');
}

if(video){
  const startButton=document.querySelector('#video-start');
  const status=document.querySelector('#video-status');
  const seconds=Math.max(15,Math.min(240,Number(params.get('duracion'))||80));
  let started=false, pending=false;
  function beginScroll(){
    if(started) return;
    started=true;
    startButton.hidden=true; status.hidden=true;
    window.scrollTo({top:0,behavior:'instant'});
    const t0=performance.now();
    function frame(t){
      const f=Math.max(0,Math.min(1,(t-t0-3000)/(seconds*1000-6000)));
      window.scrollTo({top:f*Math.max(0,document.documentElement.scrollHeight-innerHeight),behavior:'instant'});
      if(t-t0<seconds*1000) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  async function start(){
    if(started||pending) return;
    pending=true;
    try { await audio.play(); beginScroll(); }
    catch(e){ startButton.hidden=false; status.hidden=false; status.textContent='Toca el botón para iniciar la música y el recorrido.'; }
    finally { pending=false; }
  }
  startButton.addEventListener('click',start);
  audio.addEventListener('error',()=>{status.hidden=false;status.textContent='No se pudo cargar la música. Comprueba que assets/musica.mp3 esté disponible.';});
  if(params.has('auto')) start();
}
