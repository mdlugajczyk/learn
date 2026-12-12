import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyBonds,share,counts,nearbyTarget,toStagePoint,TARGETS } from '../public/chemistry/engine.js';
import { COPY, EXTRA_AUDIO } from '../public/chemistry/content.js';
test('water shares two pairs without creating or losing electrons',()=>{
  let bonds=emptyBonds();
  assert.deepEqual(counts(bonds),{hydrogen:[1,1],oxygenOuter:6,totalElectrons:10});
  bonds=share(bonds,0,0);
  assert.deepEqual(counts(bonds),{hydrogen:[2,1],oxygenOuter:7,totalElectrons:10});
  bonds=share(bonds,1,1);
  assert.deepEqual(counts(bonds),{hydrogen:[2,2],oxygenOuter:8,totalElectrons:10});
});
test('either hydrogen can connect to either target, but never twice',()=>{
  const first=share(emptyBonds(),1,0);
  assert.equal(share(first,1,1),first);
  assert.equal(share(first,0,0),first);
  assert.deepEqual(share(first,0,1),[1,0]);
  assert.equal(share(first,2,1),first);
  assert.equal(share(first,0,-1),first);
});
test('near misses snap to the nearest open target and distant drops stay unconnected',()=>{
  assert.equal(nearbyTarget({x:TARGETS[0].x-100,y:TARGETS[0].y+40},emptyBonds()),0);
  assert.equal(nearbyTarget(TARGETS[0],[0,null]),null);
  assert.equal(nearbyTarget({x:20,y:20},emptyBonds()),null);
  const point=toStagePoint(455,282.5,{left:100,top:130,width:1000,height:540});
  assert.deepEqual(point,{x:355,y:152.5});
  assert.deepEqual(toStagePoint(277.5,282.5,{left:100,top:130,width:500,height:270}),{x:355,y:305});
});
test('both languages cover every scene and narration event',()=>{
  assert.equal(COPY.en.scenes.length,10); assert.equal(COPY.pl.scenes.length,10);
  assert.deepEqual(Object.keys(EXTRA_AUDIO.en),Object.keys(EXTRA_AUDIO.pl));
  for(const lang of ['en','pl']) for(const scene of COPY[lang].scenes) for(const field of ['tag','title','sub','text']) assert.ok(scene[field]?.length);
});
