// Run after npm run build, against a static server for dist/client.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
const require=createRequire(import.meta.url);
const { chromium }=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
const origin=process.env.CHEMISTRY_TEST_ORIGIN||'http://127.0.0.1:4173';
const output=process.env.CHEMISTRY_TEST_OUTPUT||'/private/tmp/chemistry-checks';
await mkdir(output,{recursive:true});
const errors=[];
try {
  const context=await browser.newContext({viewport:{width:1024,height:768},hasTouch:true,isMobile:true,deviceScaleFactor:1});
  const page=await context.newPage();
  await page.addInitScript(()=>{
    const play=HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play=function(...args){window.__narration=this;return play.apply(this,args);};
  });
  page.on('pageerror',error=>errors.push(error.message));
  const response=await page.goto(`${origin}/chemistry/`);
  assert.equal(response.status(),200);
  await page.locator('#offline').filter({hasText:'Ready for offline play'}).waitFor();
  async function fit(label) {
    const metrics=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,next:document.querySelector('#next').getBoundingClientRect().bottom,height:innerHeight,buttons:[...document.querySelectorAll('.stage-control')].map(button=>{const r=button.getBoundingClientRect();return {width:r.width,height:r.height,left:r.left,right:r.right,top:r.top,bottom:r.bottom};})}));
    assert.equal(metrics.overflow,false,`${label}: horizontal overflow`);
    if(metrics.next>0) assert.ok(metrics.next<=metrics.height,`${label}: next below viewport ${metrics.next}/${metrics.height}`);
    for(const r of metrics.buttons) {assert.ok(r.width>=44&&r.height>=44,`${label}: small target`);assert.ok(r.left>=0&&r.right<=1024,`${label}: off-screen target`);}
  }
  await fit('iPad landscape home');
  await page.screenshot({path:`${output}/ipad-home.png`});
  await page.locator('#next').tap();
  await page.locator('[data-action=neutron]').tap();
  assert.match(await page.locator('#caption').textContent(),/hydrogen has no neutrons/);
  await page.screenshot({path:`${output}/ipad-neutron-greeting.png`});
  await page.locator('[data-action=proton]').tap();
  assert.equal(await page.locator('.first-nucleus .proton').count(),1);
  assert.equal(await page.locator('.first-nucleus .neutron').count(),0);
  await page.waitForFunction(()=>window.__narration?.currentTime>0&&window.__narration?.readyState>=2);
  assert.equal(await page.locator('#replay').evaluate(el=>el.classList.contains('speaking')),true);
  await fit('hydrogen nucleus');
  await page.locator('#next').tap(); await fit('electron orbit');
  const orbitBefore=await page.locator('.orbiting .electron').boundingBox();
  await page.waitForTimeout(350);
  const orbitAfter=await page.locator('.orbiting .electron').boundingBox();
  assert.ok(Math.hypot(orbitAfter.x-orbitBefore.x,orbitAfter.y-orbitBefore.y)>8,'Electron should visibly move');
  await page.locator('#stage').tap({position:{x:200,y:160}});
  assert.equal(await page.locator('.touch-sparkles').count(),1);
  await page.locator('#next').tap(); await fit('lonely hydrogen');
  await page.locator('#next').tap();
  assert.equal(await page.locator('.oxygen-nucleus>.proton').count(),8);
  assert.equal(await page.locator('.oxygen-nucleus>.neutron').count(),8);
  const protonGroup=await page.locator('.oxygen-nucleus>.proton').first().boundingBox();
  const neutronGroup=await page.locator('.oxygen-nucleus>.neutron').first().boundingBox();
  assert.ok(protonGroup.x<neutronGroup.x,'Separate groups introduce protons and neutrons');
  await page.screenshot({path:`${output}/ipad-nucleus-before.png`});
  await page.locator('[data-action=oxygen]').tap(); await fit('oxygen nucleus');
  await page.waitForTimeout(2800);
  await page.screenshot({path:`${output}/ipad-nucleus-together.png`});
  await page.locator('#next').tap(); await fit('oxygen shells');
  await page.screenshot({path:`${output}/ipad-oxygen.png`});
  await page.locator('#next').tap(); await fit('sharing');
  await page.screenshot({path:`${output}/ipad-sharing.png`});
  const handleBefore=await page.locator('[data-electron="0"]').boundingBox();
  await page.waitForTimeout(350);
  assert.deepEqual(await page.locator('[data-electron="0"]').boundingBox(),handleBefore,'Electron handles remain still and easy to grab');
  // Touch-only selection path, including selecting the same handle twice.
  await page.locator('[data-electron="0"]').tap();
  await page.locator('[data-electron="0"]').tap();
  await page.locator('[data-target="0"]').tap();
  assert.equal(await page.locator('.shared-pair').count(),1);
  assert.equal(await page.locator('#next').isVisible(),false);
  await page.locator('[data-electron="1"]').tap();
  await page.locator('[data-target="1"]').tap();
  assert.equal(await page.locator('.shared-pair').count(),2);
  assert.deepEqual(await page.locator('.count-label').allTextContents(),['2 / 2','2 / 2','8 / 8']);
  await page.locator('#next').tap(); await fit('water');
  assert.equal(await page.locator('.celebration .confetti').count(),20);
  await page.screenshot({path:`${output}/ipad-water.png`});
  await page.locator('#next').tap();
  // Pointer capture: a distant release keeps both handles available.
  async function dragTo(id,x,y) {
    const box=await page.locator(`[data-electron="${id}"]`).boundingBox();
    await page.mouse.move(box.x+box.width/2,box.y+box.height/2); await page.mouse.down();
    await page.mouse.move(x,y,{steps:12}); await page.mouse.up();
  }
  let rect=await page.locator('#stage').boundingBox();
  await dragTo(0,rect.x+15,rect.y+15);
  assert.equal(await page.locator('.electron-handle').count(),2);
  // Both source electrons can go to either target. A drop outside the target
  // button itself still snaps into its generous catchment area.
  rect=await page.locator('#stage').boundingBox();
  await dragTo(0,rect.x+rect.width*.645+rect.width*.09,rect.y+rect.height*305/540);
  assert.equal(await page.locator('.shared-pair').count(),1);
  await dragTo(1,rect.x+rect.width*.355,rect.y+rect.height*305/540);
  assert.equal(await page.locator('.shared-pair').count(),2);
  await page.locator('#next').tap();
  await page.locator('#language').tap();
  assert.match(await page.locator('#title').textContent(),/Odrobina/);
  await page.locator('#parent').tap(); await page.locator('#parentDialog').waitFor({state:'visible'});await page.locator('#parentClose').tap();
  await page.locator('#sound').tap();
  assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'false');
  for(const [width,height] of [[768,1024],[820,1180],[1180,820],[390,844],[375,667]]) {
    await page.setViewportSize({width,height}); await fit(`${width}x${height} water`);
    await page.locator('#next').tap(); await fit(`${width}x${height} sharing`);
    await page.screenshot({path:`${output}/${width}x${height}-sharing.png`});
    await page.locator('[data-electron="0"]').tap();await page.locator('[data-target="0"]').tap();
    await page.locator('[data-electron="1"]').tap();await page.locator('[data-target="1"]').tap();
    await page.locator('#next').tap();
  }
  await context.setOffline(true);
  await page.reload();
  await page.locator('#next').tap();await page.locator('[data-action=proton]').tap();
  const range=await page.evaluate(async()=>{const response=await fetch('./audio/en-scene-1.mp3',{headers:{Range:'bytes=0-99'}});return {status:response.status,size:(await response.arrayBuffer()).byteLength};});
  assert.deepEqual(range,{status:206,size:100});
  await page.locator('#sound').tap();
  await page.waitForFunction(()=>window.__narration?.currentTime>0&&window.__narration?.readyState>=2);
  await page.locator('#sound').tap();
  assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'false');
  assert.equal(await page.locator('html').getAttribute('lang'),'pl');
  await page.emulateMedia({reducedMotion:'reduce'});
  assert.equal(await page.locator('.eyes').first().evaluate(el=>getComputedStyle(el).animationName),'none');
  assert.deepEqual(errors,[]);
  console.log('PASS: narration starts; full story; touch and repeated selection; drag, near miss and swapped targets; electron counts; both languages; parent panel; iPad orientations; small screens; offline reload and Safari audio byte ranges.');
}finally{await browser.close();}
