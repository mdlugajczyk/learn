import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { createDefaultProfile, makeCrashTask, createSeededRandom, createPlaygroundPlan } from '../public/numberblocks/game-model.js';
const require = createRequire(import.meta.url);
const engine = process.env.CRASH_TEST_BROWSER || 'chromium';
const browser = await require(process.env.PLAYWRIGHT_MODULE || 'playwright')[engine].launch({ executablePath: process.env.CHROME_PATH, headless: true });
const origin = process.env.CRASH_TEST_ORIGIN || 'http://127.0.0.1:48889';
const output = `/private/tmp/crash-polish/${engine}`;
await mkdir(output, {recursive:true});
try {
  for (const scene of ['car', 'plane', 'runner', 'system-reduced', 'parent-reduced', 'muted']) {
    const silent = scene === 'muted';
    const gentle = scene.includes('reduced') || silent;
    const profile = createDefaultProfile({ settings: { reducedMotion: scene === 'parent-reduced' || silent, effectsVolume: silent ? 0 : .55 } });
    const task = makeCrashTask(5, 3, { scene: gentle ? 'car' : scene, random: createSeededRandom('polish') });
    profile.checkpoint = { phase: 'question', session: {
      id:'qa', seed:'qa', mode:'crash', tasks:[task], index:0, completed:0, built:[],
      playground:createPlaygroundPlan('qa',1), cosmetics:{}, startedAt:Date.now()
    }, taskState:{wrongSubmissions:0,firstAttemptCorrect:null,assistance:[],disabledAnswers:[],guided:false,modelAnswer:false,resolutionId:null} };
    const context = await browser.newContext({viewport:engine === 'webkit' ? {width:1133,height:744} : {width:390,height:844}, reducedMotion:scene === 'system-reduced' ? 'reduce' : 'no-preference'});
    const page = await context.newPage();
    const errors=[];
    page.on('pageerror', e=>errors.push(e.message));
    await page.addInitScript(profile => {
      if (!sessionStorage.getItem('crash-fixture-installed')) {
        localStorage.setItem('tens-playground-v3',JSON.stringify(profile));
        sessionStorage.setItem('crash-fixture-installed', 'yes');
      }
      localStorage.setItem('tens-playground-welcomed-v1','yes');
      window.__soundCount=0;
      const original = AudioContext.prototype.createOscillator;
      AudioContext.prototype.createOscillator = function(...args) { window.__soundCount++; return original.apply(this,args); };
    }, profile);
    await page.goto(`${origin}/numberblocks/`);
    const started = Date.now();
    await page.locator('#resumeButton').click();
    {
      await page.locator('.crash-presenting').waitFor();
      const opening = await page.locator('.mystery-vehicle').evaluate(vehicle => {
        const stage = vehicle.closest('.crash-stage').getBoundingClientRect();
        const box = vehicle.getBoundingClientRect();
        return {x: box.x, onStage: box.right > stage.left && box.left < stage.right && box.bottom > stage.top && box.top < stage.bottom};
      });
      assert.ok(opening.onStage, 'Mystery vehicle must start visibly inside the stage');
      await page.screenshot({path:`${output}/${scene}-approach.png`});
      await page.waitForFunction(({x, gentle}) => {
        const stage = document.querySelector(gentle ? '.crash-gentle-approaching' : '.crash-approaching');
        return stage && stage.querySelector('.mystery-vehicle').getBoundingClientRect().x > x + 10;
      }, {x:opening.x, gentle}, {timeout: 2500});
      await page.locator('.crash-contact').waitFor();
      await page.screenshot({path:`${output}/${scene}-impact.png`});
      const gap = await page.evaluate(() => {
        const vehicle=document.querySelector('.mystery-vehicle').getBoundingClientRect();
        const wall=document.querySelector('.crash-barrier').getBoundingClientRect();
        return wall.left-vehicle.right;
      });
      assert.ok(gap < 12, `${scene} must visibly touch the obstacle (gap ${gap})`);
    }
    await page.locator('.crash-settled').waitFor();
    assert.ok(Date.now() - started >= 1200, 'Do not skip the crash story, including in reduced motion');
    assert.equal(await page.locator('.crash-stage .quantity-unit').count(), 5);
    const count=await page.evaluate(()=>window.__soundCount);
    assert.ok(silent ? count===0 : count >= (gentle ? 3 : 10), `${scene}: sound count ${count}`);
    assert.match(await page.locator('#promptText').textContent(), /^(Boom|Kaboom)!/);
    const firstCue = await page.locator('#promptText').textContent();
    await page.locator('.crash-replay').click();
    await page.locator('.crash-settled').waitFor();
    assert.notEqual(await page.locator('#promptText').textContent(), firstCue, 'Replay varies the spoken crash');
    if (scene === 'system-reduced') {
      await page.reload();
      await page.locator('#resumeButton').click();
      await page.locator('.crash-presenting').waitFor();
      await page.locator('.crash-contact').waitFor();
      await page.locator('.crash-settled').waitFor();
      assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('tens-playground-v3')).checkpoint.session.completed), 0, 'Resuming a crash never awards a job');
    }
    await page.locator('.answer-card[data-answer="5"]').click();
    await page.locator('.next-button').waitFor();
    // The former reward transition removed the reveal in under one second.
    await page.waitForTimeout(1200);
    const result = page.locator('.result-formation.revealed');
    assert.equal(await result.locator('.friend-number').textContent(), '5');
    assert.equal(await result.locator('.quantity-unit').count(), 5);
    assert.ok(await result.locator('.friend-number').isVisible());
    await page.screenshot({path:`${output}/${scene}-result.png`});
    if (scene === 'system-reduced') {
      await page.reload();
      await page.locator('#resumeButton').click();
      await page.locator('.next-button').waitFor();
      assert.equal(await result.locator('.friend-number').textContent(), '5');
      assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('tens-playground-v3')).checkpoint.session.completed), 1);
    }
    assert.deepEqual(errors, []);
    console.log(`${scene}: impact, sound, quantity and completion verified`);
    await context.close();
  }
} finally { await browser.close(); }
