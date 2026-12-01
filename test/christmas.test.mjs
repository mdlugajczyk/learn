import test from 'node:test';
import assert from 'node:assert/strict';
import {access} from 'node:fs/promises';
import {makeLesson,optionsFor,tasks,lines,question,trainCheckId,trainCheckQuestion} from '../public/christmas/catalog.js';
test('Christmas lessons have ten varied valid tasks and four distinct answers',()=>{
 for(let i=0;i<100;i++){const lesson=makeLesson();assert.equal(lesson.length,10);assert.equal(new Set(lesson.map(t=>t.id)).size,10);assert.deepEqual(new Set(lesson.map(t=>t.kind)),new Set(['train','gifts','toys']));for(const task of lesson){const options=optionsFor(task);assert.equal(options.length,4);assert.equal(new Set(options).size,4);assert.equal(options.filter(n=>n===task.answer).length,1);assert.ok(task.answer>0&&task.answer<=10);assert.equal(task.answer,task.kind==='train'?task.a-task.b:task.a+task.b);assert.ok(question(task));}}
});
test('every narrated Christmas task and feedback has a bundled clip',async()=>{for(const id of [...tasks.map(t=>t.id),...tasks.filter(t=>t.kind==='train').map(trainCheckId),...Object.keys(lines)])await access(new URL(`../public/christmas/audio/${id}.mp3`,import.meta.url));});
test('train follow-up asks for the original total using the two groups',()=>{for(const task of tasks.filter(t=>t.kind==='train')){assert.match(trainCheckQuestion(task),/carriages make how many altogether/);assert.equal(task.b+task.answer,task.a);assert.ok(optionsFor({answer:task.a}).includes(task.a));}});
test('train and doll stories do not repeat quantities for the children',()=>{const task=tasks.find(t=>t.id==='toys-3-3');assert.equal(question(task),'The elves need three trains for boys and three dolls for girls. How many toys altogether?');});
