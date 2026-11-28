/* PomBuddy — configurações funcionais, sem painel Pomodoro. */
(()=>{'use strict';
const ID='pb-settings-functional-20261128';

/* Ajustes pontuais de Foco e Agenda; independentes da tela Configurações. */
function adjustAgendaTabs(){
 const agenda=document.querySelector('#agenda');if(!agenda)return;
 const buttons=[...agenda.querySelectorAll('button')];
 for(const b of buttons){
  if(!/^(planejamento por ia|planejamento com ia)$/i.test(b.textContent.trim()))continue;
  const wasActive=b.classList.contains('active')||b.getAttribute('aria-selected')==='true';
  const planning=buttons.find(x=>x.textContent.trim()==='Planejamento');
  if(wasActive&&planning)planning.click();
  b.remove();
 }
}
function keepFocusLayout(){
 for(const room of document.querySelectorAll('#pomodoro .pb-room,#games .pb-room')){
  if(room.dataset.pbStableFocus==='1')continue;
  const panel=room.querySelector('.pb-room-panel');if(!panel)continue;
  room.dataset.pbStableFocus='1';
  const parts=[room,room.querySelector('.pb-ring'),room.querySelector('.pb-room-art')].filter(Boolean);
  let saved=[];
  const freeze=()=>{
   if(saved.length)return;
   saved=parts.map(el=>({el,width:el.style.getPropertyValue('width'),widthPriority:el.style.getPropertyPriority('width'),height:el.style.getPropertyValue('height'),heightPriority:el.style.getPropertyPriority('height'),minHeight:el.style.getPropertyValue('min-height'),minPriority:el.style.getPropertyPriority('min-height'),rect:el.getBoundingClientRect()}));
   for(const x of saved){
    if(x.el===room){x.el.style.setProperty('height',x.rect.height+'px','important');x.el.style.setProperty('min-height',x.rect.height+'px','important')}
    else {x.el.style.setProperty('width',x.rect.width+'px','important');x.el.style.setProperty('height',x.rect.height+'px','important')}
   }
  };
  const unfreeze=()=>{
   for(const x of saved){
    if(x.width)x.el.style.setProperty('width',x.width,x.widthPriority);else x.el.style.removeProperty('width');
    if(x.height)x.el.style.setProperty('height',x.height,x.heightPriority);else x.el.style.removeProperty('height');
    if(x.minHeight)x.el.style.setProperty('min-height',x.minHeight,x.minPriority);else x.el.style.removeProperty('min-height');
   }
   saved=[];
  };
  room.addEventListener('click',e=>{
   if(!panel.hidden)return;
   if(e.target.closest('.v8-gear,.pb-room-gear,.pb-ring'))freeze();
  },true);
  new MutationObserver(()=>{if(panel.hidden)unfreeze();else if(!saved.length)freeze()}).observe(panel,{attributes:true,attributeFilter:['hidden']});
 }
}
setInterval(()=>{adjustAgendaTabs();keepFocusLayout()},1000);
document.addEventListener('DOMContentLoaded',()=>{adjustAgendaTabs();keepFocusLayout()});

function init(){
const root=document.querySelector('#settings .pb-settings-grid');if(!root||root.dataset.functional)return;
root.dataset.functional='1';
const bodies=[...root.querySelectorAll('.pb-setting-body')];if(bodies.length<5)return;
const store='pb-functional-prefs-v1';
let prefs={};try{prefs=JSON.parse(localStorage.getItem(store)||'{}')}catch{}
const save=()=>localStorage.setItem(store,JSON.stringify(prefs));
const inform=t=>{if(typeof notify==='function')notify(t);else alert(t)};
const settings=document.querySelector('#settings');
const timer=bodies[0].closest('details');if(timer)timer.remove();
const originalSave=[...root.querySelectorAll('button')].find(b=>b.textContent.trim()==='Salvar');
const allThemeButtons=[...bodies[2].querySelectorAll('.cfg-themes button')];allThemeButtons.slice(2).forEach(b=>b.remove());const themeButtons=allThemeButtons.slice(0,2);
const colors={default:['#fff7eb','#663716','#f18b25'],dark:['#251e1b','#f7e8d6','#b87d53'],green:['#f2f7e7','#345326','#81a64d'],purple:['#f6efff','#553477','#aa80db']};
let activeTheme=prefs.theme==='dark'?'dark':'default';if(prefs.theme!==activeTheme){prefs.theme=activeTheme;save()}
const applyTheme=()=>{const c=colors[activeTheme]||colors.default;document.documentElement.style.setProperty('--pb-user-bg',c[0]);document.documentElement.style.setProperty('--pb-user-text',c[1]);document.documentElement.style.setProperty('--pb-user-accent',c[2]);document.body.dataset.pbTheme=activeTheme;themeButtons.forEach((b,i)=>{b.classList.toggle('pb-theme-selected',['default','dark'][i]===activeTheme);b.setAttribute('aria-pressed',String(['default','dark'][i]===activeTheme));const old=b.querySelector('.pb-theme-check');if(old)old.remove();if(['default','dark'][i]===activeTheme){const tick=document.createElement('span');tick.className='pb-theme-check';tick.textContent='✓';b.appendChild(tick)}})};
themeButtons.forEach(b=>{const img=b.querySelector('img');if(img){img.style.removeProperty('filter');img.style.removeProperty('opacity')}});themeButtons.forEach((b,i)=>b.onclick=()=>{activeTheme=['default','dark'][i];prefs.theme=activeTheme;save();applyTheme();inform('Tema aplicado')});
const pet=bodies[2].querySelector('.cfg-pet');if(pet){const row=pet.closest('.cfg-row');if(row)row.remove();else pet.remove()};
const compact=bodies[2].querySelector('input[type=checkbox]');if(compact){compact.checked=!!prefs.compact;compact.onchange=()=>{prefs.compact=compact.checked;save();document.body.classList.toggle('pb-compact-mode',compact.checked)};document.body.classList.toggle('pb-compact-mode',compact.checked)}
const sound=bodies[1],ambient=sound.querySelector('[data-pref=ambient]'),finish=sound.querySelector('[data-pref=finish]'),volume=sound.querySelector('[data-pref=volume]'),soundCheck=sound.querySelector('input[type=checkbox]');
if(ambient){ambient.innerHTML='<option>Chuva leve</option><option>Ruído branco</option><option>Silêncio</option>';ambient.value=prefs.ambient||'Chuva leve'}
if(finish){finish.innerHTML='<option>Sininho</option><option>Beep</option><option>Silêncio</option>';finish.value=prefs.finish||'Sininho'}
if(volume)volume.value=prefs.volume??80;
// O controle de volume deve alterar ganho de audio, nunca playbackRate.
const pbAudioState=window.__pbAudioState||(window.__pbAudioState={});
const syncVolume=()=>{const level=Math.max(0,Math.min(1,Number(volume?.value??80)/100));pbAudioState.volume=level;rain.volume=level;rain.muted=!!(soundCheck&&!soundCheck.checked);document.querySelectorAll('audio,video').forEach(el=>{try{el.volume=level;if(soundCheck&&!soundCheck.checked)el.muted=true;else el.muted=false}catch{}})};
if(!pbAudioState.installed){pbAudioState.installed=true;const origPlay=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...args){try{if(Number.isFinite(pbAudioState.volume))this.volume=pbAudioState.volume}catch{}return origPlay.apply(this,args)};new MutationObserver(()=>{document.querySelectorAll('audio,video').forEach(el=>{if(!el.dataset.pbVolumeManaged){el.dataset.pbVolumeManaged='1';if(Number.isFinite(pbAudioState.volume))el.volume=pbAudioState.volume}})}).observe(document.documentElement,{childList:true,subtree:true})}

if(soundCheck)soundCheck.checked=prefs.sounds!==false;
let audioCtx;
function tone(freq=880,duration=.2){if(soundCheck&&!soundCheck.checked)return;const A=window.AudioContext||window.webkitAudioContext;if(!A)return;audioCtx=audioCtx||new A();const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type='sine';o.frequency.value=freq;g.gain.setValueAtTime(.0001,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(Math.max(.001,(Number(volume?.value??80))/100*.12),audioCtx.currentTime+.02);g.gain.exponentialRampToValueAtTime(.0001,audioCtx.currentTime+duration);o.connect(g).connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+duration+.01)}
const rainFile="25 minutos som de chuva para dormir⧸barulho de chuva para relaxar 🌴🪴🍀🌳🌵🌿💤💤 [717InB8_LKI].opus";
const rain=window.__pbRainPlayer||(window.__pbRainPlayer=new Audio());
rain.loop=true;rain.preload='auto';rain.playbackRate=1;
const rainCandidates=[
 new URL(encodeURIComponent(rainFile),document.baseURI).href,
 'https://paribsantos-sketch.github.io/Proto_tipo_/'+encodeURIComponent(rainFile),
 'https://media.githubusercontent.com/media/paribsantos-sketch/Proto_tipo_/refs/heads/main/'+encodeURIComponent(rainFile),
 'https://raw.githubusercontent.com/paribsantos-sketch/Proto_tipo_/main/'+encodeURIComponent(rainFile)
];
let rainSourceIndex=0;
function setRainSource(i){rainSourceIndex=i;rain.src=rainCandidates[i];rain.load()}
if(!rain.src||!rain.src.includes(encodeURIComponent(rainFile)))setRainSource(0);
rain.addEventListener('error',()=>{console.warn('PomBuddy: fonte de chuva indisponível:',rain.currentSrc,'mediaError:',rain.error?.code)});
const rainButton=sound.querySelectorAll('.cfg-preview')[0];
function updateRainButton(){if(rainButton){rainButton.textContent=rain.paused?'▶':'❚❚';rainButton.setAttribute('aria-label',rain.paused?'Reproduzir chuva':'Pausar chuva');rainButton.title=rain.paused?'Reproduzir chuva':'Pausar chuva'}}
rain.addEventListener('play',updateRainButton);rain.addEventListener('pause',updateRainButton);rain.addEventListener('ended',updateRainButton);updateRainButton();
async function previewAmbient(){
 if(ambient?.value==='Silêncio'){rain.pause();updateRainButton();return}
 if(ambient?.value!=='Chuva leve'){rain.pause();updateRainButton();inform('Esse som ainda não está disponível');return}
 if(!rain.paused){rain.pause();updateRainButton();return}
 rain.volume=Math.max(0,Math.min(1,Number(volume?.value??80)/100));
 for(let i=0;i<rainCandidates.length;i++){
  try{
   if(i!==rainSourceIndex||!rain.src)setRainSource(i);
   await rain.play();
   updateRainButton();return;
  }catch(err){console.warn('PomBuddy: falha ao iniciar chuva',rainCandidates[i],err)}
 }
 updateRainButton();
 inform('Áudio indisponível neste navegador. Se persistir, precisamos verificar a URL publicada ou converter o arquivo para MP3.');
}
sound.querySelectorAll('.cfg-preview').forEach((b,i)=>b.onclick=()=>i===0?previewAmbient():finish?.value!=='Silêncio'&&tone(finish?.value==='Beep'?620:1100));
sound.querySelectorAll('[data-pref],input[type=checkbox]').forEach(e=>e.addEventListener('change',()=>{prefs[e.dataset.pref||'sounds']=e.type==='checkbox'?e.checked:e.value;save();syncVolume()}));
if(volume){syncVolume();setInterval(syncVolume,750);volume.addEventListener('input',()=>{syncVolume();const out=sound.querySelector('output');if(out)out.textContent=volume.value+'%';prefs.volume=volume.value;save()});const out=sound.querySelector('output');if(out)out.textContent=volume.value+'%'}
const notif=bodies[3];notif.querySelectorAll('input').forEach(e=>{const k=e.dataset.pref||'pause';e.checked=prefs[k]??e.checked;e.addEventListener('change',()=>{prefs[k]=e.checked;save();if(e.checked&&'Notification'in window&&Notification.permission==='default')Notification.requestPermission()})});
const acc=bodies[4],buttons=[...acc.querySelectorAll('.cfg-actions button')];
if(buttons[0])buttons[0].onclick=()=>{const current=typeof pbProfile!=='undefined'?pbProfile:null;const name=prompt('Nome do perfil:',current?.name||'');if(name===null)return;const clean=name.trim();if(!clean)return inform('Informe um nome válido');if(current){current.name=clean;try{localStorage.setItem('pb-profile',JSON.stringify(current))}catch{}}acc.querySelector('#pbSettingsName')&&(acc.querySelector('#pbSettingsName').textContent=clean);inform('Nome atualizado neste dispositivo')};
if(buttons[1])buttons[1].onclick=()=>{const email=typeof pbProfile!=='undefined'?pbProfile?.email:null;inform(email?'Para alterar a senha com segurança, use a recuperação de senha na tela de login.':'Entre na sua conta e use a recuperação de senha na tela de login.')};
if(buttons[2])buttons[2].onclick=()=>{if(typeof show==='function')show('profile');inform('Consulte seu plano na área de perfil')};
if(originalSave)originalSave.onclick=()=>{save();inform('Preferências salvas neste dispositivo')};
applyTheme();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(init,250));else setTimeout(init,250);
setInterval(()=>{const root=document.querySelector('#settings .pb-settings-grid');if(root&&!root.dataset.functional)init()},2000);
})();
