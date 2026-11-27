// Generate bundled ElevenLabs MP3s with the same voices as the existing apps.
// Credentials are read only during generation and never copied into the app.
import { mkdir,mkdtemp,rm,readFile,writeFile,rename } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import { audioEntries } from '../public/chemistry/audio.js';
const keyFile=process.env.ELEVENLABS_API_KEY_FILE;
const apiKey=process.env.ELEVENLABS_API_KEY||(keyFile?(await readFile(keyFile,'utf8')).trim():'');
if(!apiKey)throw new Error('Set ELEVENLABS_API_KEY or ELEVENLABS_API_KEY_FILE.');
if(!process.argv.includes('--all'))throw new Error('Pass --all to generate the chemistry narration pack.');
const root=path.resolve('public/chemistry/audio');
const outputFormat='mp3_44100_128';
const voices={
  en:{voiceId:process.env.NUMBER_MAGIC_ELEVENLABS_VOICE_ID||'cgSgspJ2msm6clMCkdW9',voice:'Jessica - Playful, Bright, Warm',model:'eleven_flash_v2'},
  pl:{voiceId:process.env.ELEVENLABS_VOICE_ID||'Xb7hH8MSUJpSbSDYk0k2',voice:'Alice - Clear, Engaging Educator',model:'eleven_multilingual_v2'}
};
const voiceSettings={stability:.6,similarity_boost:.82,style:.08,use_speaker_boost:true,speed:.92};
const force=process.argv.includes('--force');
await mkdir(root,{recursive:true});
let previous={entries:[]};
try{previous=JSON.parse(await readFile(path.join(root,'manifest.json'),'utf8'));}catch{}
const staging=await mkdtemp(path.join(os.tmpdir(),'chemistry-elevenlabs-'));
const queue=audioEntries(),records=[];
async function request(entry,voice) {
  for(let attempt=0;attempt<4;attempt++) {
    const response=await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice.voiceId)}?output_format=${outputFormat}`,{
      method:'POST',headers:{'xi-api-key':apiKey,'Content-Type':'application/json',Accept:'audio/mpeg'},
      body:JSON.stringify({text:entry.text,model_id:voice.model,language_code:entry.lang,voice_settings:voiceSettings,seed:1705})
    });
    if(response.ok)return Buffer.from(await response.arrayBuffer());
    if(![429,500,502,503,504].includes(response.status)||attempt===3)throw new Error(`ElevenLabs ${response.status} for ${entry.lang}-${entry.id}.`);
    await new Promise(resolve=>setTimeout(resolve,Math.min(10000,1000*2**attempt)));
  }
}
async function worker() {
  while(queue.length) {
    const entry=queue.shift(),voice=voices[entry.lang],filename=`${entry.lang}-${entry.id}.mp3`;
    const hash=createHash('sha256').update(JSON.stringify({...entry,...voice,outputFormat,voiceSettings})).digest('hex');
    const old=previous.entries.find(item=>item.filename===filename&&item.hash===hash&&item.provider==='elevenlabs');
    if(!force&&old){try{await readFile(path.join(root,filename));records.push(old);continue;}catch{}}
    const bytes=await request(entry,voice);
    if(bytes.byteLength<1000)throw new Error(`Unexpectedly short narration: ${filename}`);
    await writeFile(path.join(staging,filename),bytes);
    records.push({...entry,...voice,filename,hash,provider:'elevenlabs',outputFormat,voiceSettings,generatedAt:new Date().toISOString()});
    console.log(`Generated ${entry.lang}-${entry.id} (${records.length}/${audioEntries().length}).`);
  }
}
try {
  const results=await Promise.allSettled(Array.from({length:3},worker));
  const failed=results.find(result=>result.status==='rejected');
  if(failed)throw failed.reason;
  for(const entry of records){try{await rename(path.join(staging,entry.filename),path.join(root,entry.filename));}catch(error){if(error.code!=='ENOENT')throw error;}}
  records.sort((a,b)=>a.filename.localeCompare(b.filename));
  await writeFile(path.join(root,'manifest.json'),JSON.stringify({provider:'elevenlabs',entries:records},null,2)+'\n');
  console.log(`Ready: ${records.length} ElevenLabs narration clips.`);
}finally{await rm(staging,{recursive:true,force:true});}
