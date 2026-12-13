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
  const total=Math.max(30, seconds||65)*1000;
  const hold=700;
  const ramp=800;
  const travel=total-hold;
  const startY=0;
  const t0=performance.now();
  function frame(t){
    if(autoScrollAbort) return;
    const elapsed=Math.max(0,Math.min(travel,t-t0-hold));
    // Short acceleration/deceleration; steady speed through the invitation.
    const distance=elapsed<ramp ? elapsed*elapsed/(2*ramp) : elapsed>travel-ramp ? travel-ramp-(travel-elapsed)**2/(2*ramp) : elapsed-ramp/2;
    const f=Math.max(0,Math.min(1,distance/(travel-ramp)));
    const maxY=Math.max(0,document.documentElement.scrollHeight-innerHeight);
    window.scrollTo({top:startY+maxY*f,behavior:'instant'});
    if(t-t0<total) requestAnimationFrame(frame);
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
    startAutoScroll(Number(document.body.dataset.scrollDuration)||65);
  }
}
document.querySelector('#open').onclick=()=>openInvitation(true);
document.querySelector('#silent').onclick=()=>openInvitation(false);

if(video){
  overlay.hidden=true;document.body.classList.remove('intro-lock');music.hidden=true;
}else if(params.has('abierta')){
  overlay.hidden=true;document.body.classList.remove('intro-lock');music.hidden=false;audio.play().catch(()=>{});startAutoScroll(Number(document.body.dataset.scrollDuration)||65);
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
