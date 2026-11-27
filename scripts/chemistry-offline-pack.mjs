import { createHash } from 'node:crypto';
import { readdir,readFile,writeFile } from 'node:fs/promises';
import path from 'node:path';
export async function buildChemistryPack(clientRoot,publicRoot) {
  const root=path.join(clientRoot,'chemistry');
  async function walk(directory) {
    const files=[];
    for(const entry of await readdir(directory,{withFileTypes:true})) {
      if(entry.name==='.DS_Store')continue;
      const file=path.join(directory,entry.name);
      if(entry.isDirectory())files.push(...await walk(file));
      else if(entry.isFile())files.push(file);
    }
    return files;
  }
  const assets=[];
  for(const file of (await walk(root)).filter(file=>!file.endsWith('offline-pack.json')&&!file.endsWith('/sw.js'))) {
    const bytes=await readFile(file);
    assets.push({path:path.relative(root,file).split(path.sep).join('/'),bytes:bytes.byteLength,sha256:createHash('sha256').update(bytes).digest('hex')});
  }
  assets.sort((a,b)=>a.path.localeCompare(b.path));
  const worker=(await readFile(path.join(root,'sw.js'),'utf8')).replace(/const VERSION = '[^']+';/,"const VERSION = '__CHEMISTRY_VERSION__';");
  const pack={schemaVersion:1,version:createHash('sha256').update(JSON.stringify(assets)+worker).digest('hex').slice(0,12),assets,totalBytes:assets.reduce((total,asset)=>total+asset.bytes,0)};
  for(const destination of [root,path.join(publicRoot,'chemistry')]) {
    await writeFile(path.join(destination,'offline-pack.json'),JSON.stringify(pack,null,2)+'\n');
    await writeFile(path.join(destination,'sw.js'),worker.replace('__CHEMISTRY_VERSION__',pack.version));
  }
  return pack;
}
