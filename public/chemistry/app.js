import { COPY, EXTRA_AUDIO } from './content.js';
import { emptyBonds, share, counts, nearbyTarget, toStagePoint, TARGETS, SOURCES } from './engine.js';
import { hydrogen, oxygen, oxygenNucleus, particle, tag, badge, svg, speaker, muted, grownup, friendButton, face, celebration } from './art.js';
import { Narrator } from './audio.js';

const $ = id => document.getElementById(id);
const get = key => { try { return localStorage.getItem(key); } catch { return null; } };
const set = (key,value) => { try { localStorage.setItem(key,value); } catch {} };
let lang = get('atom-friends-language') === 'pl' ? 'pl' : 'en';
let scene = 0, nucleusReady = false, oxygenReady = false, bonds = emptyBonds(), selected = null, drag = null, entered = false, lastSpeech = null;
let suppressClick = false, offlineReady = false;
let joiningHydrogen = null;
let reactionTimer;
let sunReady=false, twinReady=false, airReady=false, bubbleReady=false;
const narrator = new Narrator((active,error) => { $('replay').classList.toggle('speaking',active); $('stage').classList.toggle('is-speaking',active); if(error)$('caption').textContent=c().audioError; });
narrator.enabled = get('atom-friends-sound') !== 'off';
const c = () => COPY[lang];
const stage = $('stage');
function narrate(id, text) { lastSpeech = { id,text }; $('caption').textContent = text; narrator.speak(lang,id,text); }
function extra(id) { narrate(id,EXTRA_AUDIO[lang][id]); }
function moveTo(next) {
  narrator.stop(); cancelDrag(); scene = next; selected = null;
  if (scene === 1) nucleusReady = false;
  if (scene === 4) oxygenReady = false;
  if (scene === 6) bonds = emptyBonds();
  if (scene === 8) sunReady=false;
  if (scene === 9) twinReady=false;
  if (scene === 10) airReady=false;
  if (scene === 11) bubbleReady=false;
  render(); if (entered) narrate(`scene-${scene}`,c().scenes[scene].text);
}
function render() {
  document.documentElement.lang = lang;
  const text = c(), step = text.scenes[scene];
  $('title').textContent = step.title; $('eyebrow').textContent = step.tag; $('subtitle').textContent = step.sub;
  $('caption').textContent = step.text; $('parentTitle').textContent = text.parentTitle; $('parentCopy').innerHTML = text.parentCopy;
  $('lessons').setAttribute('aria-label',text.menu); $('parentClose').textContent = text.close; $('parent').setAttribute('aria-label',text.parent); $('replay').setAttribute('aria-label',text.listen);
  $('parent').innerHTML = grownup; $('replay').innerHTML = speaker;
  $('language').textContent = lang === 'en' ? 'PL' : 'EN'; $('language').setAttribute('aria-label',lang==='en'?'Switch to Polish':'Zmień na angielski');
  document.querySelector('.brand small').textContent = text.brand;
  $('allGames').textContent = text.games; $('offline').textContent = text[offlineReady ? 'offline':'preparing'];
  $('sound').innerHTML = narrator.enabled ? speaker : muted; $('sound').setAttribute('aria-label',text[narrator.enabled?'soundOn':'soundOff']); $('sound').setAttribute('aria-pressed',String(narrator.enabled));
  $('progress').innerHTML = text.scenes.slice(1).map((_,i)=>`<span class="step ${scene > i?'passed':''} ${scene===i+1?'current':''}" ${scene===i+1?'aria-current="step"':''}><span class="sr-only">${i+1}: ${text.scenes[i+1].title}</span></span>`).join('');
  $('progress').hidden = scene === 0;
  $('back').textContent = text.back; $('back').hidden = scene === 0;
  $('next').textContent = scene === 0 ? text.start : scene === 11 ? text.playAgain : text.next;
  $('next').hidden = scene === 1 && !nucleusReady || scene === 4 && !oxygenReady || scene === 6 && bonds.some(value=>value===null) || scene === 8 && !sunReady || scene === 9 && !twinReady || scene === 10 && !airReady || scene === 11 && !bubbleReady;
  $('hint').textContent = scene === 6 ? text.drag : '';
  stage.className = `stage scene-${scene}`;
  draw(); lastSpeech = {id:`scene-${scene}`,text:step.text};
}
function control(x,y,cls,label,attrs='',symbol='−') {
  return `<button class="stage-control ${cls}" style="left:${x/10}%;top:${y/5.4}%" aria-label="${label}" ${attrs}>${symbol}</button>`;
}
function draw() {
  const text=c(); let art='', controls='';
  if(scene===0) {
    art=`<ellipse cx="500" cy="450" rx="275" ry="22" class="ground-shadow"/>${hydrogen(280,270,{r:112,orbit:true})}${oxygen(500,190,{mood:'happy',shells:false})}${hydrogen(720,270,{r:112,orbit:true})}<path d="M327 258 442 212M558 212 673 258" class="welcome-bond"/>${tag(280,433,'H')}${tag(500,370,'O')}${tag(720,433,'H')}<text x="145" y="125" class="sparkle">✧</text><text x="825" y="165" class="sparkle">✦</text>`;
  } else if(scene===1) {
    art=`<circle cx="500" cy="250" r="89" class="nucleus-dock"/>${tag(500,402,text.nucleus)}${nucleusReady?`<g class="first-nucleus">${particle(500,250,'proton',58)}${face(500,250,'happy',1.2)}</g>`:''}${!nucleusReady?'<path d="M285 255 Q360 160 427 228" class="guide-path"/>':''}${tag(220,385,text.proton)}${tag(795,385,text.neutron)}${tag(795,425,text.neutronLater,'small-label')}${tag(500,465,text.noNeutron,'small-label')}`;
    if(!nucleusReady) controls=control(220,250,'proton-button',text.put,'data-action="proton"',friendButton('proton'));
    controls+=control(795,250,'neutron-button',text.meetNeutron,'data-action="neutron"',friendButton('neutron'));
  } else if(scene===2||scene===3) {
    art=`${hydrogen(500,255,{r:165,mood:scene===3?'sad':'happy',orbit:true,ghost:scene===3})}${tag(500,492,text.hydrogen)}${tag(245,257,text.nucleus)}<path d="M300 251H443" class="label-line"/>${tag(740,105,text.electron)}<path d="M676 104 550 90" class="label-line"/>${scene===3?badge(735,333,'1 / 2'):''}`;
  } else if(scene===4) {
    art=`${oxygenReady?'<circle cx="500" cy="240" r="90" class="join-flash"/>':'<circle cx="500" cy="240" r="90" class="nucleus-dock"/>'}${oxygenNucleus(500,240,{loose:!oxygenReady,assemble:oxygenReady})}${tag(500,465,text.nucleus)}<g transform="translate(160 420)">${particle(0,0,'proton',20)}${tag(0,51,`8 ${text.protons}`)}</g><g transform="translate(840 420)">${particle(0,0,'neutron',20)}${tag(0,51,`8 ${text.neutrons}`)}</g>`;
    if(!oxygenReady) controls=`<button class="stage-action primary" data-action="oxygen">${text.join}</button>`;
  } else if(scene===5) {
    art=`${oxygen(500,260,{orbit:true})}<circle cx="390" cy="370" r="18" class="electron-ghost"/><circle cx="610" cy="370" r="18" class="electron-ghost"/>${tag(500,490,text.oxygen)}${badge(235,230,'2 / 2',true)}${badge(765,350,'6 / 8')}<path d="M285 230H400M710 350 632 338" class="label-line"/>`;
  } else if (scene===8) {
    art=`<circle cx="500" cy="245" r="190" class="sun-halo"/><circle cx="500" cy="245" r="150" class="sun-disc"/>${sunReady ? `<g class="fusion-flying">${[[-115,-70],[115,-70],[-115,70],[115,70]].map(([x,y])=>`<g style="--fly-x:${x}px;--fly-y:${y}px">${particle(500,245,'proton',35)}</g>`).join('')}</g><g class="fusion-result">${particle(480,225,'proton',34)}${particle(520,225,'neutron',34)}${particle(480,265,'neutron',34)}${particle(520,265,'proton',34)}${face(500,245,'happy',.8)}</g><text x="500" y="460" class="atom-label">${lang==='en'?'helium nucleus · 2 protons + 2 neutrons':'jądro helu · 2 protony + 2 neutrony'}</text>${celebration()}` : `<g class="fusion-input">${[[-115,-70],[115,-70],[-115,70],[115,70]].map(([x,y])=>particle(500+x,245+y,'proton',35)).join('')}</g><text x="500" y="465" class="atom-label">${lang==='en'?'4 hydrogen nuclei':'4 jądra wodoru'}</text>`}`;
    if(!sunReady) controls=`<button class="stage-action primary" data-action="sun">${text.sunButton}</button>`;
  } else if (scene===9) {
    art=`${twinReady ? `<g class="twin-joined">${hydrogen(400,250,{r:120,electron:false})}${hydrogen(600,250,{r:120,electron:false})}<g class="shared-pair">${particle(480,250,'electron',16)}${particle(520,250,'electron',16)}</g></g><text x="500" y="465" class="formula">H₂</text>${celebration()}` : `${hydrogen(260,250,{r:120,orbit:true})}${hydrogen(740,250,{r:120,orbit:true})}${tag(260,445,text.hydrogen)}${tag(740,445,text.hydrogen)}`}`;
    if(!twinReady) controls=`<button class="stage-action primary" data-action="twins">${text.twinButton}</button>`;
  } else if (scene===10 || scene===11) {
    const ready=scene===10?airReady:bubbleReady;
    const centers=scene===10?(ready?[405,595]:[260,740]):(ready?[300,500,700]:[200,500,800]);
    const types=scene===10?['O','O']:['O','C','O'];
    art=centers.map((x,i)=>`<g class="molecule-piece ${ready?'molecule-arrive':''}" style="--piece-delay:${i*.12}s" transform="translate(${x} 250)"><circle r="${types[i]==='C'?68:75}" class="molecule-ball ${types[i]==='C'?'carbon-ball':'oxygen-ball'}"/><text y="13" class="molecule-letter">${types[i]}</text></g>`).join('');
    if(ready){
      art+=centers.slice(0,-1).map((x,i)=>`<g class="bond-lines"><line x1="${x+72}" y1="240" x2="${centers[i+1]-72}" y2="240"/><line x1="${x+72}" y1="260" x2="${centers[i+1]-72}" y2="260"/></g>`).join('');
      art+=`<text x="500" y="445" class="formula">${scene===10?'O₂':'CO₂'}</text>${celebration()}`;
    }
    if(!ready)controls=`<button class="stage-action primary" data-action="${scene===10?'air':'bubble'}">${text.makeMolecule}</button>`;
  } else {
    const complete = scene===7 || bonds.every(value=>value!==null);
    const active = scene===7 ? [0,1] : bonds;
    const nums=counts(active);
    art=`<ellipse cx="500" cy="491" rx="350" ry="19" class="ground-shadow"/>`;
    // Hydrogen atoms travel to their chosen bond; a shared pair stays between the nuclei.
    for(let id=0;id<2;id++) {
      const target=active.indexOf(id), joined=target!==-1;
      const x=joined?(target===0?300:700):(id===0?140:860);
      art+=hydrogen(x,345,{r:100,mood:joined?'happy':'sad',electron:false,arrival:joiningHydrogen===id?{x:(id===0?140:860)-x,y:0}:null});
      art+=tag(x,485,text.hydrogen)+badge(x,430,`${nums.hydrogen[id]} / 2`,joined);
    }
    art+=oxygen(500,210,{mood:complete?'happy':'sad',bonded:active.map(value=>value!==null)});
    art+=badge(500,425,`${nums.oxygenOuter} / 8`,complete)+tag(500,485,text.oxygen);
    TARGETS.forEach((target,index)=>{
      if(active[index]!==null) {
        art+=`<g class="shared-pair"><rect x="${target.x-37}" y="${target.y-24}" width="74" height="48" rx="24" class="pair-cloud"/>${particle(target.x-15,target.y,'electron',13)}${particle(target.x+15,target.y,'electron',13)}</g>`;
      } else {
        art+=`<path d="M${index?785:215} 285 Q${index?730:270} 340 ${target.x} ${target.y}" class="guide-path"/>`;
        controls+=control(target.x,target.y,`drop-target ${selected!==null?'ready':''}`,lang==='en'?'Share electrons here':'Tutaj podziel się elektronami',`data-target="${index}"`,'<span aria-hidden="true">+ −</span>');
      }
    });
    if(scene===6) SOURCES.forEach((source,id)=>{
      if(!active.includes(id)) controls+=control(source.x,source.y,`electron-handle ${selected===id?'selected':''}`,`${text.hydrogen}: ${text.electron} ${id+1}`,`data-electron="${id}" aria-pressed="${selected===id}"`);
    });
    if(complete) art+=`<text x="500" y="45" class="formula">H₂O</text><text x="170" y="100" class="sparkle">✦</text><text x="810" y="125" class="sparkle">✧</text>${celebration()}`;
  }
  stage.innerHTML=svg(`<g class="scene-art ${scene===7?'molecule-dance':''}">${art}</g>`,scene===6?text.drag:text.scenes[scene].sub)+controls;
}
function reactToTouch(event) {
  const canvas=stage.querySelector('svg'); if(!canvas)return;
  const rect=stage.getBoundingClientRect();
  const point=event.clientX||event.clientY?toStagePoint(event.clientX,event.clientY,rect):{x:500,y:250};
  const burst=document.createElementNS('http://www.w3.org/2000/svg','g');
  burst.setAttribute('transform',`translate(${point.x} ${point.y})`);burst.setAttribute('class','touch-sparkles');burst.setAttribute('aria-hidden','true');
  burst.innerHTML=Array.from({length:8},(_,i)=>{const angle=i/8*Math.PI*2;return `<circle r="5" class="touch-spark" style="--spark-x:${Math.cos(angle)*70}px;--spark-y:${Math.sin(angle)*70}px" fill="${i%2?'#b3a0e5':'#edbd49'}"/>`;}).join('');
  canvas.append(burst);setTimeout(()=>burst.remove(),1000);
  stage.classList.remove('tickled');void stage.offsetWidth;stage.classList.add('tickled');
  clearTimeout(reactionTimer);reactionTimer=setTimeout(()=>stage.classList.remove('tickled'),850);
}
function bond(id,target) {
  const updated=share(bonds,id,target);
  if(updated===bonds) return;
  bonds=updated; selected=null; joiningHydrogen=id; draw(); joiningHydrogen=null;
  const complete=bonds.every(value=>value!==null);
  $('next').hidden=!complete; $('hint').textContent=complete?c().done:c().drag;
  extra(complete?'done':'one');
}
function cancelDrag() {
  if(drag) { try{drag.element.releasePointerCapture(drag.pointerId);}catch{} drag=null; }
}
stage.addEventListener('pointerdown',event=>{
  const button=event.target.closest('[data-electron]');
  if(!button||drag||event.isPrimary===false||event.button>0) return;
  const id=Number(button.dataset.electron);
  drag={id,element:button,pointerId:event.pointerId,start:{x:event.clientX,y:event.clientY},moved:false};
  selected=id; button.classList.add('selected'); button.setAttribute('aria-pressed','true');
  stage.querySelectorAll('.drop-target').forEach(target=>target.classList.add('ready'));
  $('hint').textContent=c().selected;
  button.setPointerCapture(event.pointerId);
});
stage.addEventListener('pointermove',event=>{
  if(!drag||event.pointerId!==drag.pointerId) return;
  const dx=event.clientX-drag.start.x,dy=event.clientY-drag.start.y;
  if(Math.hypot(dx,dy)>8) drag.moved=true;
  if(!drag.moved) return;
  event.preventDefault();
  drag.element.classList.add('dragging'); drag.element.style.transform=`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px))`;
  const point=toStagePoint(event.clientX,event.clientY,stage.getBoundingClientRect());
  const target=nearbyTarget(point,bonds);
  stage.querySelectorAll('[data-target]').forEach(button=>button.classList.toggle('near',Number(button.dataset.target)===target));
});
stage.addEventListener('pointerup',event=>{
  if(!drag||event.pointerId!==drag.pointerId) return;
  const {id,moved}=drag; cancelDrag();
  if(!moved) return;
  suppressClick=true; setTimeout(()=>suppressClick=false,0);
  const target=nearbyTarget(toStagePoint(event.clientX,event.clientY,stage.getBoundingClientRect()),bonds);
  if(target!==null) bond(id,target);
  else {draw();$('hint').textContent=c().gentle;extra('gentle');}
});
stage.addEventListener('pointercancel',()=>{cancelDrag();draw();});
stage.addEventListener('lostpointercapture',()=>{if(drag){drag=null;draw();}});
stage.addEventListener('click',event=>{
  if(suppressClick) return;
  const button=event.target.closest('button');
  if(!button){reactToTouch(event);return;}
  if(button.dataset.action==='proton') {nucleusReady=true;draw();$('next').hidden=false;extra('nucleusReady');}
  if(button.dataset.action==='oxygen') {oxygenReady=true;draw();$('next').hidden=false;extra('oxygenReady');}
  if(button.dataset.action==='sun') {sunReady=true;draw();$('next').hidden=false;extra('sunDone');}
  if(button.dataset.action==='air') {airReady=true;draw();$('next').hidden=false;extra('airDone');}
  if(button.dataset.action==='bubble') {bubbleReady=true;draw();$('next').hidden=false;extra('bubbleDone');}
  if(button.dataset.action==='twins') {twinReady=true;draw();$('next').hidden=false;extra('twinDone');}
  if(button.dataset.action==='neutron') {button.classList.remove('waving');void button.offsetWidth;button.classList.add('waving');extra('neutronHello');}
  if(button.dataset.electron!==undefined) {selected=Number(button.dataset.electron);draw();$('hint').textContent=c().selected;}
  if(button.dataset.target!==undefined) {
    const target=Number(button.dataset.target);
    if(selected!==null) bond(selected,target);
    else {$('hint').textContent=c().drag;stage.querySelector('.electron-handle')?.focus();}
  }
  if(button.dataset.action)reactToTouch(event);
});
$('next').addEventListener('click',()=>{entered=true;moveTo(scene===11?0:scene+1);});
$('lessons').addEventListener('click',()=>{narrator.stop();cancelDrag();const t=c();$('lessonsTitle').textContent=t.menu;$('lessonChoices').innerHTML=[1,6,8,9,10,11].map((id,i)=>`<button class="lesson-choice" data-lesson="${id}"><span class="lesson-symbol">${['⚛','💧','☀','H₂','O₂','CO₂'][i]}</span><span>${t.menuLabels[i]}</span></button>`).join('');$('lessonsDialog').showModal();});
$('lessonsClose').addEventListener('click',()=>$('lessonsDialog').close());
$('lessonChoices').addEventListener('click',event=>{const target=event.target.closest('[data-lesson]');if(!target)return;$('lessonsDialog').close();entered=true;moveTo(Number(target.dataset.lesson));});
$('lessonsDialog').addEventListener('click',event=>{if(event.target===$('lessonsDialog'))$('lessonsDialog').close();});
$('back').addEventListener('click',()=>moveTo(Math.max(0,scene-1)));
$('home').addEventListener('click',()=>moveTo(0));
$('language').addEventListener('click',()=>{cancelDrag();narrator.stop();lang=lang==='en'?'pl':'en';set('atom-friends-language',lang);render();if(entered)narrate(`scene-${scene}`,c().scenes[scene].text);});
$('replay').addEventListener('click',()=>{entered=true;draw();if(lastSpeech)narrate(lastSpeech.id,lastSpeech.text);else narrate(`scene-${scene}`,c().scenes[scene].text);});
$('sound').addEventListener('click',()=>{narrator.enabled=!narrator.enabled;set('atom-friends-sound',narrator.enabled?'on':'off');narrator.stop();$('sound').innerHTML=narrator.enabled?speaker:muted;$('sound').setAttribute('aria-pressed',String(narrator.enabled));$('sound').setAttribute('aria-label',c()[narrator.enabled?'soundOn':'soundOff']);if(narrator.enabled&&entered&&lastSpeech)narrate(lastSpeech.id,lastSpeech.text);});
$('parent').addEventListener('click',()=>{narrator.stop();cancelDrag();draw();$('parentDialog').showModal();});
$('parentDialog').addEventListener('click',event=>{if(event.target===$('parentDialog'))$('parentDialog').close();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){narrator.stop();cancelDrag();draw();}});
window.addEventListener('blur',()=>{if(drag){cancelDrag();draw();}});
render();
if('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message',event=>{if(event.data?.type==='CHEMISTRY_OFFLINE_READY'){offlineReady=true;$('offline').textContent=c().offline;}});
  navigator.serviceWorker.register('./sw.js').then(async registration=>{
    const ready=await navigator.serviceWorker.ready;
    ready.active?.postMessage({type:'CHECK_PACK'});
  }).catch(()=>{$('offline').textContent=c().online;});
} else $('offline').textContent=c().online;
