import test from 'node:test';
import assert from 'node:assert/strict';
import { Narrator } from '../public/chemistry/audio.js';
test('chemistry uses bundled MP3 playback and reports failure without synthesized speech',async()=>{
  const originalAudio=globalThis.Audio, originalSpeech=globalThis.speechSynthesis;
  let synthesized=0;
  class FakeAudio { pause(){} play(){return Promise.reject(new Error('Unavailable'));} }
  globalThis.Audio=FakeAudio;
  globalThis.speechSynthesis={speak(){synthesized++;},cancel(){}};
  const events=[];
  const narrator=new Narrator((active,error)=>events.push({active,error}));
  try {
    narrator.speak('en','scene-1','A proton');
    await Promise.resolve();
    assert.match(narrator.media.src,/audio\/en-scene-1\.mp3$/);
    assert.deepEqual(events.at(-1),{active:false,error:true});
    assert.equal(synthesized,0);
  } finally {narrator.stop();globalThis.Audio=originalAudio;globalThis.speechSynthesis=originalSpeech;}
});
test('an old audio rejection cannot interrupt the next narration',async()=>{
  const originalAudio=globalThis.Audio;
  let rejectFirst,plays=0;
  class FakeAudio {pause(){} play(){plays++;return plays===1?new Promise((_,reject)=>rejectFirst=reject):Promise.resolve();}}
  globalThis.Audio=FakeAudio;
  const events=[];
  const narrator=new Narrator((active,error)=>events.push({active,error}));
  try {
    narrator.speak('en','scene-1');narrator.speak('en','scene-2');
    rejectFirst(new Error('Superseded'));await Promise.resolve();
    assert.deepEqual(events.at(-1),{active:true,error:undefined});
    assert.match(narrator.media.src,/en-scene-2\.mp3$/);
    narrator.media.onended();assert.equal(events.at(-1).active,false);
  }finally{narrator.stop();globalThis.Audio=originalAudio;}
});
