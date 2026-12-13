const main=document.querySelector('main'), audio=document.querySelector('#song'), music=document.querySelector('#music'), overlay=document.querySelector('#opening');
const video=document.body.classList.contains('video-mode');
const params=new URLSearchParams(location.search);
const n=Number(document.body.dataset.pass)||1;
const guests=document.querySelector('#guests');
const confirmLabel=document.querySelector('label[for="guests"]');
let autoScrollAbort=false, autoScrollStarted=false;

function selectedGuests(){
  return n===1 ? 1 : Number((guests && guests.value) || 1);
}

function buildConfirmLink(){
  const count=selectedGuests();
  const link=document.querySelector('#confirm-link');
  if(!link) return;
  link.href='https://wa.me/525539814682?text='+encodeURIComponent(
    'Hola, confirmo mi asistencia a los XV años de Paula Carmina el 6 de febrero de 2027. Mi pase es para '+n+' y asistiremos '+count+' persona(s). Mi nombre es: '
  );
}

if(!video){
  document.querySelector('#number').textContent=n;
  document.querySelector('#persons').textContent=n===1?'Persona':'Personas';
  if(n===1){
    if(confirmLabel) confirmLabel.hidden=true;
    if(guests){ guests.hidden=true; guests.disabled=true; }
  } else if(guests){
    for(let i=1;i<=n;i++) guests.add(new Option(i===1?'1 persona':i+' personas',i));
    guests.value=n;
    guests.addEventListener('change', buildConfirmLink);
  }
  buildConfirmLink();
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
  const total=Math.max(30, seconds||82)*1000;
  const hold=2600;
  const startY=0;
  const maxY=Math.max(0, document.documentElement.scrollHeight - innerHeight);
  const t0=performance.now();
  function frame(t){
    if(autoScrollAbort) return;
    const raw=(t-t0-hold)/(total-hold*1.35);
    const f=Math.max(0, Math.min(1, raw));
    const eased = f < 0.5 ? 4*f*f*f : 1 - Math.pow(-2*f + 2, 3)/2;
    window.scrollTo({top:startY + maxY*eased, behavior:'instant'});
    if(t-t0 < total) requestAnimationFrame(frame);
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
    startAutoScroll(Number(document.body.dataset.scrollDuration)||82);
  }
}
document.querySelector('#open').onclick=()=>openInvitation(true);
document.querySelector('#silent').onclick=()=>openInvitation(false);

if(video){
  overlay.hidden=true;document.body.classList.remove('intro-lock');music.hidden=true;
}else if(params.has('abierta')){
  overlay.hidden=true;document.body.classList.remove('intro-lock');music.hidden=false;audio.play().catch(()=>{});startAutoScroll(Number(document.body.dataset.scrollDuration)||82);
}else{
  document.body.classList.add('intro-lock');
}

if(video&&params.has('auto')){
  const seconds=Math.max(15,Math.min(240,Number(params.get('duracion'))||75));
  let started=false;
  function start(){
    if(started) return; started=true; audio.play().catch(()=>{});
    const t0=performance.now();
    function frame(t){
      const f=Math.max(0,Math.min(1,(t-t0-3000)/(seconds*1000-6000)));
      window.scrollTo({top:f*(document.documentElement.scrollHeight-innerHeight),behavior:'instant'});
      if(t-t0<seconds*1000) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  document.addEventListener('click',start,{once:true});
  document.addEventListener('keydown',start,{once:true});
}
