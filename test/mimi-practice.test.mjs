import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyProgress, makeLesson } from '../public/mimi/course.js';
import { discoveredItems, makePractice } from '../public/mimi/practice.js';

test('practice uses only teaching items reached, including a partial booklet', () => {
  const progress = emptyProgress();
  assert.deepEqual(makePractice(progress), []);
  progress.active = { lesson: 0, steps: makeLesson(0, () => .5), index: 4, states: {} };
  const found = discoveredItems(progress);
  assert.deepEqual(found.letter, ['A', 'M']);
  assert.deepEqual(found.blend, ['MA']);
  assert.deepEqual(found.word, ['MAMA']);
  assert.ok(!JSON.stringify(found).includes('MIMI'));
});

test('completed booklets provide mixed practice with only discovered distractors', () => {
  const progress = emptyProgress();
  progress.history = [{ lesson: 0 }];
  const before = JSON.stringify(progress), found = discoveredItems(progress);
  const steps = makePractice(progress, () => .5);
  assert.deepEqual(new Set(steps.map(step => step.type)), new Set(['letter', 'blend', 'word']));
  for (const step of steps) {
    assert.ok(step.options.length >= 2 && step.options.length <= 3);
    assert.equal(step.options.filter(option => option === step.target).length, 1);
    assert.ok(step.options.every(option => found[step.type].includes(option)));
  }
  assert.equal(JSON.stringify(progress), before);
});
