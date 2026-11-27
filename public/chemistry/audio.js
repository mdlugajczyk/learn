import { COPY, EXTRA_AUDIO } from './content.js';
export class Narrator {
  constructor(onStatus) {
    this.media = new Audio(); this.media.preload = 'auto'; this.media.playsInline = true;
    this.enabled = true; this.sequence = 0; this.onStatus = onStatus;
  }
  stop() {
    this.sequence++; clearTimeout(this.watchdog); this.media.pause(); this.media.onended = this.media.onerror = null;
    this.onStatus?.(false);
  }
  speak(lang, id, text) {
    this.stop(); if (!this.enabled) return;
    const sequence = this.sequence;
    this.onStatus?.(true);
    const finished = () => { if (this.sequence === sequence) { clearTimeout(this.watchdog); this.onStatus?.(false); } };
    const failed = () => {
      if (this.sequence !== sequence) return;
      this.media.pause(); clearTimeout(this.watchdog);
      this.onStatus?.(false,true);
    };
    this.media.src = new URL(`audio/${lang}-${id}.mp3`, import.meta.url).href;
    this.media.onended = finished; this.media.onerror = failed;
    // A stalled clip must never leave replay or navigation stuck.
    this.watchdog = setTimeout(failed, 45000);
    try { this.media.play()?.catch(failed); } catch { failed(); }
  }
}
export function audioEntries() {
  return Object.keys(COPY).flatMap(lang => [
    ...COPY[lang].scenes.map((scene,index) => ({ lang, id: `scene-${index}`, text: scene.text })),
    ...Object.entries(EXTRA_AUDIO[lang]).map(([id,text]) => ({lang,id,text}))
  ]);
}
