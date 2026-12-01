import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {tasks,question,lines,trainCheckId,trainCheckQuestion} from '../public/christmas/catalog.js';
const key=process.env.ELEVENLABS_API_KEY||(await readFile(process.env.ELEVENLABS_API_KEY_FILE,'utf8')).trim();
const entries=[...tasks.map(t=>({id:t.id,text:question(t)})),...tasks.filter(t=>t.kind==='train').map(t=>({id:trainCheckId(t),text:trainCheckQuestion(t)})),...Object.entries(lines).map(([id,text])=>({id,text}))];
await mkdir('public/christmas/audio',{recursive:true});
for(const [i,e] of entries.entries()){
 if(process.env.CHRISTMAS_AUDIO_PREFIX&&!e.id.startsWith(process.env.CHRISTMAS_AUDIO_PREFIX))continue;
 if(process.argv.includes('--missing')){try{const bytes=await readFile(`public/christmas/audio/${e.id}.mp3`);if(bytes.length>1000)continue;}catch{}}
 const response=await fetch('https://api.elevenlabs.io/v1/text-to-speech/cgSgspJ2msm6clMCkdW9?output_format=mp3_44100_128',{method:'POST',headers:{'xi-api-key':key,'Content-Type':'application/json'},body:JSON.stringify({text:e.text,model_id:'eleven_flash_v2',voice_settings:{stability:.6,similarity_boost:.82,style:.08,use_speaker_boost:true,speed:.92}})});
 if(!response.ok)throw new Error(`Narration ${e.id}: HTTP ${response.status}`);
 const bytes=Buffer.from(await response.arrayBuffer()); if(bytes.length<1000)throw new Error(`Narration ${e.id} is too short`);
 await writeFile(`public/christmas/audio/${e.id}.mp3`,bytes);console.log(`${i+1}/${entries.length}: ${e.id}`);
}
await writeFile('public/christmas/audio/manifest.json',JSON.stringify({provider:'ElevenLabs',voice:'Jessica',model:'eleven_flash_v2',entries},null,2)+'\n');
