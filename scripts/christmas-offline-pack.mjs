import {readdir,readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {tasks,lines,trainCheckId} from '../public/christmas/catalog.js';
export async function buildChristmasPack(clientRoot,publicRoot){
 const root=path.join(publicRoot,'christmas');
 async function walk(dir){return (await Promise.all((await readdir(dir,{withFileTypes:true})).map(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]))).flat();}
 const files=(await walk(root)).filter(f=>!f.endsWith('/sw.js')&&!f.endsWith('/offline-pack.json'));
 const assets=[];for(const f of files){const bytes=await readFile(f);assets.push({path:path.relative(root,f).split(path.sep).join('/'),bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});}
 assets.sort((a,b)=>a.path.localeCompare(b.path));
 for(const id of [...tasks.map(t=>t.id),...tasks.filter(t=>t.kind==='train').map(trainCheckId),...Object.keys(lines)])if(!assets.some(a=>a.path===`audio/${id}.mp3`))throw new Error(`Missing Christmas narration ${id}`);
 const worker=(await readFile(path.join(root,'sw.js'),'utf8')).replace(/const VERSION = '[^']+';/,"const VERSION = '__CHRISTMAS_VERSION__';");
 const version=createHash('sha256').update(JSON.stringify(assets)+worker).digest('hex').slice(0,12);
 const pack={version,assets,totalBytes:assets.reduce((n,a)=>n+a.bytes,0)};
 for(const destination of [root,path.join(clientRoot,'christmas')]){await mkdir(destination,{recursive:true});await writeFile(path.join(destination,'offline-pack.json'),JSON.stringify(pack,null,2)+'\n');await writeFile(path.join(destination,'sw.js'),worker.replace('__CHRISTMAS_VERSION__',version));}
}
