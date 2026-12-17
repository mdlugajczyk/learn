import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { emptyProgress, makeLesson, COURSE_REVISION, STORAGE_KEY } from '../public/mimi/course.js';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, headless: true });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
const origin = process.env.MIMI_TEST_ORIGIN || 'http://127.0.0.1:4173';
try {
  const progress = emptyProgress();
  progress.history = [{lesson:0, at:new Date().toISOString(), readingTrials:4, independent:4, supported:0, passed:true}];
  progress.active = { revision:COURSE_REVISION, lesson:1, steps:makeLesson(1), index:0, states:{}, answers:[], started:Date.now() };
  await page.addInitScript(({key, value}) => localStorage.setItem(key, value), { key: STORAGE_KEY, value: JSON.stringify(progress) });
  await page.goto(`${origin}/mimi/`);
  await page.waitForFunction(() => document.querySelector('#offlineStatus')?.textContent.includes('dostępna offline'));
  await page.waitForFunction(() => document.querySelector('#practiceStart') && !document.querySelector('#practiceStart').disabled);
  const saved = await page.evaluate(() => localStorage.getItem('mimi-reading-v1'));
  await page.context().setOffline(true);
  await page.evaluate(async () => {
    const { Narrator } = await import('/mimi/audio.js');
    const narrate = Narrator.prototype.play;
    window.practiceAudio = [];
    Narrator.prototype.play = function(id, options) { window.practiceAudio.push(id); return narrate.call(this, id, options); };
    // Load each actual offline file, then signal completion deterministically;
    // headless Chrome may stall its audio output in an offline context.
    HTMLMediaElement.prototype.play = function() {
      return fetch(this.src).then(response => {
        if (!response.ok) throw new Error(`Missing offline audio: ${this.src}`);
        setTimeout(() => this.dispatchEvent(new Event('ended')), 20);
      });
    };
  });
  await page.locator('#practiceStart').click();
  const targets = new Set();
  page.on('pageerror', error => console.error('Page error:', error.message));
  page.on('console', message => { if (message.type() === 'warning') console.error('Browser warning:', message.text()); });
  while (await page.locator('.session').count()) {
    await page.locator('#next').waitFor({state:'visible', timeout:20000}).catch(async error => { console.error('Audio at failure:', await page.evaluate(() => window.practiceAudio)); throw error; });
    const target = await page.locator('.reading-target').textContent();
    targets.add(target);
    assert.equal(await page.locator('[data-answer]').count(), 0, 'Pictures must wait for the reading attempt');
    assert.deepEqual(await page.evaluate(() => window.practiceAudio), ['practice-read']);
    await page.locator('#next').click();
    await page.waitForFunction(() => window.practiceAudio.includes('practice-picture'));
    assert.ok(!(await page.evaluate(() => window.practiceAudio)).includes(`word-${target.toLowerCase()}`), 'Answer spoken before the choice');
    assert.ok(await page.locator(`[data-answer="${target}"]`).count(), `Missing ${target}`);
    assert.equal(await page.locator('[data-answer]').count(), 3);
    const layout = await page.evaluate(() => ({ overflow: document.documentElement.scrollWidth > innerWidth, bottom: Math.max(...[...document.querySelectorAll('[data-answer]')].map(el => el.getBoundingClientRect().bottom)), height: innerHeight }));
    assert.equal(layout.overflow, false);
    assert.ok(layout.bottom <= layout.height, 'Picture choices should fit the phone screen');
    await page.locator(`[data-answer="${target}"]`).click();
    await page.locator('#next').waitFor({state:'visible', timeout:20000}).catch(async error => { console.error('Audio at failure:', await page.evaluate(() => window.practiceAudio)); throw error; });
    await page.evaluate(() => { window.practiceAudio = []; });
    await page.locator('#next').click();
  }
  assert.deepEqual(targets, new Set(['MAMA', 'MIMI']));
  assert.equal(await page.evaluate(() => localStorage.getItem('mimi-reading-v1')), saved);
  await page.locator('#home').click();
  assert.equal(await page.evaluate(() => localStorage.getItem('mimi-reading-v1')), saved);
  console.log('PASS: offline practice opens and preserves the unfinished lesson.');
} finally { await browser.close(); }
