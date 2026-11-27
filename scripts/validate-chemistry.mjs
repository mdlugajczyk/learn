import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { audioEntries } from '../public/chemistry/audio.js';
export async function validateChemistry() {
  const root=path.resolve('public/chemistry');
  const manifest=JSON.parse(await readFile(path.join(root,'audio/manifest.json'),'utf8'));
  assert.equal(manifest.provider,'elevenlabs','Chemistry requires ElevenLabs narration.');
  for(const entry of audioEntries()) {
    const name=`${entry.lang}-${entry.id}.mp3`;
    const recorded=manifest.entries.find(item=>item.filename===name);
    assert.equal(recorded?.text,entry.text,`Missing or stale narration: ${name}`);
    assert.equal(recorded?.provider,'elevenlabs',`Non-ElevenLabs narration: ${name}`);
    assert.ok((await readFile(path.join(root,'audio',name))).byteLength>1000,`Empty narration: ${name}`);
  }
  for(const file of ['index.html','app.js','styles.css','animations.css','engine.js','art.js','audio.js','content.js','manifest.webmanifest','sw.js','assets/icon-192.png','assets/icon-512.png','assets/AtkinsonHyperlegibleNext.woff2']) await access(path.join(root,file));
  console.log(`Chemistry validated: ${audioEntries().length} narration clips, both languages, installable assets.`);
}
if(process.argv[1] && fileURLToPath(import.meta.url)===path.resolve(process.argv[1])) await validateChemistry();
