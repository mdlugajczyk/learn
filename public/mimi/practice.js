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
  const categories = [['MAMA', 'MIMI', 'TATA', 'LALA'], ['OKO', 'NOS', 'NOGA']];
  const known = discoveredItems(progress).word.filter(word => categories.some(group => group.includes(word)));
  if (!known.length) return [];
  const targets = [...shuffle(known, random), ...shuffle(known, random)].slice(0, 8);
  return targets.map(target => {
    const category = categories.find(group => group.includes(target));
    return { target, options: shuffle([target, ...shuffle(category.filter(word => word !== target), random).slice(0, 2)], random) };
  });
}
