import { makeLesson, shuffle } from './course.js';

// Completed booklets and teaching screens already reached in the current
// booklet are evidence of exposure, not evidence of mastery.
export function discoveredItems(progress) {
  const found = { letter: new Set(), blend: new Set(), word: new Set() };
  const collect = step => {
    if (found[step.type]) found[step.type].add(step.target);
    if (step.type === 'blend') step.units.forEach(unit => found.letter.add(unit));
  };
  for (const lesson of new Set(progress.history.map(result => result.lesson))) makeLesson(lesson, () => .5).forEach(collect);
  if (progress.active) progress.active.steps.slice(0, progress.active.index + (progress.active.states?.[progress.active.index]?.done ? 1 : 0)).forEach(collect);
  return Object.fromEntries(Object.entries(found).map(([key, values]) => [key, [...values]]));
}

export function makePractice(progress, random = Math.random) {
  const pool = discoveredItems(progress);
  const groups = ['letter', 'blend', 'word'].map(type => {
    const values = pool[type];
    if (values.length < 2) return [];
    return shuffle(values, random).slice(0, 3).map(target => ({ type, target, options: shuffle([target, ...shuffle(values.filter(value => value !== target), random).slice(0, 2)], random) }));
  });
  const steps = [];
  for (let i = 0; i < 3; i++) for (const group of groups) if (group[i]) steps.push(group[i]);
  return steps;
}
