const circle = (x, y, r, cls, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" class="${cls}" ${extra}/>`;
export const defs = `<defs><radialGradient id="proton" cx="32%" cy="25%"><stop stop-color="#ffb2ad"/><stop offset=".55" stop-color="#fa7c8b"/><stop offset="1" stop-color="#dc4f75"/></radialGradient><radialGradient id="neutron" cx="30%" cy="22%"><stop stop-color="#d6c9ff"/><stop offset=".6" stop-color="#a894e3"/><stop offset="1" stop-color="#7b66be"/></radialGradient><radialGradient id="electron" cx="30%" cy="25%"><stop stop-color="#fff9c0"/><stop offset=".55" stop-color="#ffdc64"/><stop offset="1" stop-color="#edb736"/></radialGradient></defs>`;
export function face(x, y, mood = 'happy', size = 1) {
  return `<g class="face ${mood}" transform="translate(${x} ${y}) scale(${size})"><g class="eyes"><ellipse cx="-13" cy="-7" rx="3.6" ry="5.5"/><ellipse cx="13" cy="-7" rx="3.6" ry="5.5"/></g><path class="mouth" d="${mood === 'sad' ? 'M-10 17 Q0 6 10 17' : 'M-12 9 Q0 25 12 9'}" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/><ellipse cx="-23" cy="6" rx="7" ry="4" fill="#e96e87" opacity=".55"/><ellipse cx="23" cy="6" rx="7" ry="4" fill="#e96e87" opacity=".55"/></g>`;
}
export function particle(x, y, type, r = 25, extra = '') {
  return `<g class="particle ${type}" ${extra}><g class="particle-core">${circle(x,y,r,`${type}-ball`)}${type === 'proton' ? `<text x="${x}" y="${y+7}" class="charge">+</text>` : type === 'electron' ? `<text x="${x}" y="${y+6}" class="charge electron-charge">−</text>` : ''}</g></g>`;
}
const cluster = [[-34,-29],[-3,-43],[30,-30],[-51,0],[-19,-8],[15,-8],[49,0],[-35,30],[-2,22],[32,30],[-16,52],[17,53],[-17,-29],[17,-28],[-18,20],[18,20]];
export function oxygenNucleus(x, y, { mood = 'happy', assemble = false, loose = false } = {}) {
  return `<g transform="translate(${x} ${y})" class="oxygen-nucleus ${assemble ? 'assembling' : ''} ${loose ? 'loose' : ''}">${cluster.map(([px,py],i) => {
    const slot = Math.floor(i/2), sourceX = (i%2 ? 220 : -290)+(slot%3)*34, sourceY = -110+Math.floor(slot/3)*70;
    return particle(px, py, i%2 ? 'neutron':'proton', 24, `style="--dx:${sourceX-px}px;--dy:${sourceY-py}px;--delay:${slot*.11+(i%2?.65:0)}s;--wiggle-delay:${i*-.21}s"`);
  }).join('')}${face(0,5,mood,1.15)}</g>`;
}
export function hydrogen(x, y, { r = 100, mood = 'happy', electron = true, orbit = false, ghost = false, arrival = null } = {}) {
  return `<g class="hydrogen-atom" transform="translate(${x} ${y})"><g ${arrival ? `class="hydrogen-arrival" style="--arrive-x:${arrival.x}px;--arrive-y:${arrival.y}px"` : ''}>${circle(0,0,r,'shell hydrogen-shell')}<g class="atom-heart">${particle(0,0,'proton',42)}${face(0,0,mood,.85)}</g>${electron ? `<g class="${orbit ? 'orbiting' : ''}">${orbit?circle(0,0,r,'orbit-trail','transform="rotate(-125)"'):''}${particle(0,-r,'electron',14)}</g>` : ''}${ghost ? circle(0,r,18,'electron-ghost') : ''}</g></g>`;
}
export function oxygen(x, y, { mood = 'sad', bonded = [false,false], shells = true, orbit = false } = {}) {
  return `<g class="oxygen-atom" transform="translate(${x} ${y})">${shells ? `${circle(0,0,92,'shell inner-shell')}${circle(0,0,155,'shell oxygen-shell')}<g class="${orbit?'inner-orbit':''}">${[-1,1].map(sign=>particle(sign*92,0,'electron',12)).join('')}</g><g class="${orbit?'outer-orbit':''}">${[[0,-155],[29,-152],[0,155],[-29,152],[-155,0],[155,0]].map(([ex,ey],i)=>i===4&&bonded[0]||i===5&&bonded[1]?'':particle(ex,ey,'electron',14)).join('')}</g>` : ''}<g class="atom-heart">${oxygenNucleus(0,0,{mood})}</g></g>`;
}
export function friendButton(type) { return `<svg viewBox="-60 -60 120 120" aria-hidden="true"><g class="button-friend">${type==='proton'?'<text x="0" y="-25" class="charge">+</text>':''}${face(0,8,'happy',1.5)}</g></svg>`; }
export function celebration() {
  return `<g class="celebration" aria-hidden="true">${Array.from({length:20},(_,i)=>{
    const angle=i/20*Math.PI*2, x=500+Math.cos(angle)*330, y=260+Math.sin(angle)*185;
    return `<g transform="translate(${x} ${y})"><g class="confetti" style="--confetti-delay:${i*.045}s;--twist:${i%2?75:-75}deg"><path d="M-5 -9H5V9H-5Z" fill="${['#e989a2','#8cb99a','#b2a1e3','#edc657'][i%4]}"/></g></g>`;
  }).join('')}</g>`;
}
export function tag(x, y, text, cls='') { return `<text x="${x}" y="${y}" class="atom-label ${cls}">${text}</text>`; }
export function badge(x,y,text,happy=false) { return `<g transform="translate(${x} ${y})"><rect x="-43" y="-21" width="86" height="42" rx="21" class="count-bg ${happy?'complete':''}"/><text y="7" class="count-label">${text}</text></g>`; }
export function svg(content, label = '') { return `<svg viewBox="0 0 1000 540" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">${defs}${content}</svg>`; }
export const speaker = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4 5 9H2v6h3l6 5z"/><path d="M15 8c3 2 3 6 0 8m3-11c5 4 5 10 0 14"/></svg>`;
export const muted = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M11 4 5 9H2v6h3l6 5zM16 9l6 6m0-6-6 6"/></svg>`;
export const grownup = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="12" cy="6" r="3"/><path d="M6 21v-5a6 6 0 0 1 12 0v5M12 13v8"/></svg>`;
