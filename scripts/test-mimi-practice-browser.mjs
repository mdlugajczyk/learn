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
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function(...args) { this.defaultPlaybackRate = 8; this.playbackRate = 8; return play.apply(this, args); };
  });
  await page.locator('#practiceStart').click();
  const types = new Set();
  while (await page.locator('.session').count()) {
    await page.waitForFunction(() => {
      const log = window.practiceAudio;
      const index = log.findLastIndex(id => id.startsWith('practice-'));
      return index >= 0 && (log[index] === 'practice-blend' || log.slice(index + 1).some(id => /^(sound|word)-/.test(id)));
    });
    const { type, target } = await page.evaluate(() => {
      const prompt = [...window.practiceAudio].reverse().find(id => id.startsWith('practice-'));
      const type = prompt.slice('practice-'.length);
      const units = document.querySelector('.practice-units');
      const last = window.practiceAudio.at(-1);
      return { type, target: units ? units.textContent.replace(/[^A-Z]/g, '') : last.replace(/^(sound|word)-/, '').toUpperCase() };
    });
    types.add(type);
    console.log(`Checking ${type}: ${target}`);
    assert.ok(await page.locator(`[data-answer="${target}"]`).count(), `Missing ${target}`);
    await page.locator(`[data-answer="${target}"]`).click();
    await page.locator('#next').waitFor({state:'visible', timeout:20000});
    await page.evaluate(() => { window.practiceAudio = []; });
    await page.locator('#next').click();
  }
  assert.deepEqual(types, new Set(['letter', 'blend', 'word']));
  assert.equal(await page.evaluate(() => localStorage.getItem('mimi-reading-v1')), saved);
  await page.locator('#home').click();
  assert.equal(await page.evaluate(() => localStorage.getItem('mimi-reading-v1')), saved);
  console.log('PASS: offline practice opens and preserves the unfinished lesson.');
} finally { await browser.close(); }
