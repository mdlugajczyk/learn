import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {tasks,question,trainCheckQuestion} from '../public/christmas/catalog.js';
const require=createRequire(import.meta.url);
const browser=await require(process.env.PLAYWRIGHT_MODULE||'playwright').webkit.launch({headless:true});
try {for(const hintMode of ['wrong','button']) for(const viewport of [{width:320,height:568},{width:1133,height:744}]){
 const context=await browser.newContext({viewport});const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{HTMLMediaElement.prototype.play=function(){setTimeout(()=>this.dispatchEvent(new Event('ended')),20);return Promise.resolve()};});
 await page.goto('http://127.0.0.1:48901/christmas/');await page.locator('#settingsOpen').click();
 await page.locator('#maxSetting').selectOption('5');await page.locator('#threeMinSetting').selectOption('8');await page.locator('#threeMaxSetting').selectOption('10');await page.locator('#giftHintSetting').selectOption(hintMode);await page.locator('#settingsDone').click();
 await page.reload();await page.locator('#settingsOpen').click();assert.equal(await page.locator('#threeMinSetting').inputValue(),'8');assert.equal(await page.locator('#threeMaxSetting').inputValue(),'10');assert.equal(await page.locator('#giftHintSetting').inputValue(),hintMode);await page.locator('#settingsDone').click();await page.locator('#play').click();await page.locator('#game').waitFor({state:'visible'});
 const seen=new Set();for(let i=0;i<10;i++){
  const prompt=await page.locator('#question').textContent();const task=tasks.find(t=>question(t)===prompt);assert.ok(task);
  if(task.kind==='three')assert.ok(task.answer>=8&&task.answer<=10);
  if(task.kind==='gifts'||task.kind==='three'){
   seen.add(task.kind);const groups=page.locator('.present-group');assert.equal(await groups.count(),task.kind==='three'?3:2);assert.equal(await page.locator('.present-number').count(),task.kind==='three'?3:2);assert.equal(await page.locator('.gift-pieces:visible').count(),0);
   const wrong=page.locator('.answer').filter({hasNotText:new RegExp(`^${task.answer}$`)}).first();
   if(hintMode==='wrong'){assert.equal(await page.locator('#giftHint').isVisible(),false);await wrong.click();assert.equal(await page.locator('.gift-pieces:visible').count(),task.kind==='three'?3:2);}
   else {assert.equal(await page.locator('#giftHint').isVisible(),true);await wrong.click();assert.equal(await page.locator('.gift-pieces:visible').count(),0);await page.locator('#giftHint').click();assert.equal(await page.locator('.gift-pieces:visible').count(),task.kind==='three'?3:2);}
   assert.equal(await page.locator('.gift-pieces .piece').count(),task.answer);await page.screenshot({path:`/private/tmp/christmas-hint-${hintMode}-${viewport.width}.png`});
  }
  await page.locator('.answer').filter({hasText:new RegExp(`^${task.answer}$`)}).click();if(task.kind==='train'){await page.getByText(trainCheckQuestion(task),{exact:true}).first().waitFor();await page.locator('.answer').filter({hasText:new RegExp(`^${task.a}$`)}).click();}await page.locator('#next').click();
 }
 assert.deepEqual(seen,new Set(['gifts','three']));assert.deepEqual(errors,[]);await page.locator('#finale').waitFor({state:'visible'});console.log(`${hintMode} ${viewport.width}: settings, independent range, hint and full lesson passed`);await context.close();
}} finally {await browser.close()}
