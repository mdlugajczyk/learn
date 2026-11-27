export const OXYGEN = Object.freeze({ protons: 8, neutrons: 8, inner: 2, outer: 6 });
export const TARGETS = Object.freeze([{ x: 355, y: 305 }, { x: 645, y: 305 }]);
export const SOURCES = Object.freeze([{ x: 205, y: 265 }, { x: 795, y: 265 }]);
export const emptyBonds = () => [null, null];
// Each atom contributes one electron. Both atoms count the shared pair.
export function share(bonds, hydrogen, target) {
  if (![0, 1].includes(hydrogen) || ![0, 1].includes(target) || bonds.includes(hydrogen) || bonds[target] !== null) return bonds;
  return bonds.map((value, index) => index === target ? hydrogen : value);
}
export function counts(bonds) {
  return { hydrogen: [0, 1].map(id => bonds.includes(id) ? 2 : 1), oxygenOuter: OXYGEN.outer + bonds.filter(value => value !== null).length, totalElectrons: 10 };
}
export function nearbyTarget(point, bonds, radius = 125) {
  return TARGETS.map((target, index) => ({ index, distance: Math.hypot(point.x - target.x, point.y - target.y) }))
    .filter(target => bonds[target.index] === null && target.distance <= radius).sort((a, b) => a.distance - b.distance)[0]?.index ?? null;
}
export function toStagePoint(clientX, clientY, rect) {
  return { x: (clientX - rect.left) / rect.width * 1000, y: (clientY - rect.top) / rect.height * 540 };
}
