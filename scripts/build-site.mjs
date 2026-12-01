import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { access, cp, mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { validateCzytaj } from './validate-czytaj.mjs';
import { validateNumberMagic } from './validate-number-magic.mjs';
import { validateMimi } from './validate-mimi.mjs';
import { validateChemistry } from './validate-chemistry.mjs';
import { buildChemistryPack } from './chemistry-offline-pack.mjs';
import { buildChristmasPack } from './christmas-offline-pack.mjs';

const projectRoot = process.cwd();
const publicRoot = path.join(projectRoot, 'public');
const outputRoot = path.join(projectRoot, 'dist');
const clientRoot = path.join(outputRoot, 'client');
const workerPath = path.join(outputRoot, 'server', 'index.js');

const tracked = execFileSync('git', ['ls-files', '-z', 'public'], { cwd: projectRoot, encoding: 'utf8' }).split('\0').filter(Boolean);

async function walk(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await walk(absolute));
    else if (entry.isFile() && entry.name !== '.DS_Store') files.push(absolute);
  }
  return files;
}

const czytajFiles = (await walk(path.join(publicRoot, 'czytaj'))).map((file) => path.relative(projectRoot, file));
const numberMagicFiles = (await walk(path.join(publicRoot, 'numberblocks'))).map((file) => path.relative(projectRoot, file));
const mimiFiles = (await walk(path.join(publicRoot, 'mimi'))).map((file) => path.relative(projectRoot, file));
const chemistryFiles = (await walk(path.join(publicRoot, 'chemistry'))).map(file => path.relative(projectRoot, file));
const christmasFiles = (await walk(path.join(publicRoot, 'christmas'))).map(file => path.relative(projectRoot, file));
const sourceCandidates = [...new Set([...tracked, ...czytajFiles, ...numberMagicFiles, ...mimiFiles, ...chemistryFiles, ...christmasFiles])].filter((file) => !file.endsWith('.DS_Store'));
const sourceFiles = [];
for (const file of sourceCandidates) {
  try { await access(path.join(projectRoot, file)); sourceFiles.push(file); } catch {}
}

await rm(outputRoot, { recursive: true, force: true });
await mkdir(clientRoot, { recursive: true });
for (const relativeFile of sourceFiles) {
  const destination = path.join(clientRoot, relativeFile.replace(/^public\//, ''));
  await mkdir(path.dirname(destination), { recursive: true });
  await cp(path.join(projectRoot, relativeFile), destination);
}

const packFiles = (await walk(path.join(clientRoot, 'czytaj'))).filter((file) => !file.endsWith('offline-pack.json'));
const packRoot = path.join(clientRoot, 'czytaj');
const packAssets = [];
for (const file of packFiles) {
  const contents = await readFile(file);
  packAssets.push({
    path: path.relative(packRoot, file).split(path.sep).join('/'),
    bytes: contents.byteLength,
    sha256: createHash('sha256').update(contents).digest('hex')
  });
}
packAssets.sort((a, b) => a.path.localeCompare(b.path));
const packManifest = {
  schemaVersion: 1,
  version: `czytaj-${createHash('sha256').update(JSON.stringify(packAssets)).digest('hex').slice(0, 12)}`,
  assetCount: packAssets.length,
  totalBytes: packAssets.reduce((total, asset) => total + asset.bytes, 0),
  assets: packAssets
};
const packManifestJson = `${JSON.stringify(packManifest, null, 2)}\n`;
await Promise.all([
  writeFile(path.join(clientRoot, 'czytaj', 'offline-pack.json'), packManifestJson),
  writeFile(path.join(publicRoot, 'czytaj', 'offline-pack.json'), packManifestJson)
]);
await validateCzytaj({ strictAudio: true });

const numberMagicPackRoot = path.join(clientRoot, 'numberblocks');
const numberMagicPackFiles = (await walk(numberMagicPackRoot))
  .filter((file) => !file.endsWith('offline-pack.json') && !file.endsWith('/sw.js'));
const numberMagicAssets = [];
for (const file of numberMagicPackFiles) {
  const contents = await readFile(file);
  numberMagicAssets.push({
    path: path.relative(numberMagicPackRoot, file).split(path.sep).join('/'),
    bytes: contents.byteLength,
    sha256: createHash('sha256').update(contents).digest('hex')
  });
}
numberMagicAssets.sort((a, b) => a.path.localeCompare(b.path));
const numberMagicPack = {
  schemaVersion: 1,
  version: `number-magic-${createHash('sha256').update(JSON.stringify(numberMagicAssets)).digest('hex').slice(0, 12)}`,
  assetCount: numberMagicAssets.length,
  totalBytes: numberMagicAssets.reduce((total, asset) => total + asset.bytes, 0),
  assets: numberMagicAssets
};
const numberMagicPackJson = `${JSON.stringify(numberMagicPack, null, 2)}\n`;
await Promise.all([
  writeFile(path.join(numberMagicPackRoot, 'offline-pack.json'), numberMagicPackJson),
  writeFile(path.join(publicRoot, 'numberblocks', 'offline-pack.json'), numberMagicPackJson)
]);
const productionServiceWorkerPath = path.join(numberMagicPackRoot, 'sw.js');
const publicNumberMagicWorkerPath = path.join(publicRoot, 'numberblocks', 'sw.js');
const numberMagicWorkerTemplate = (await readFile(publicNumberMagicWorkerPath, 'utf8'))
  .replace(/const BUILD_VERSION = '[^']+';/, "const BUILD_VERSION = '__PACK_VERSION__';");
for (const destination of [productionServiceWorkerPath, publicNumberMagicWorkerPath]) {
  await writeFile(destination, numberMagicWorkerTemplate.replace('__PACK_VERSION__', numberMagicPack.version));
}
await validateNumberMagic({ strictAudio: true });

await validateMimi();
const mimiRoot = path.join(clientRoot, 'mimi');
const mimiAssets = [];
for (const file of (await walk(mimiRoot)).filter(file => !file.endsWith('offline-pack.json') && !file.endsWith('/sw.js'))) {
  const bytes = await readFile(file);
  if (bytes.byteLength > 2 * 1024 * 1024) throw new Error(`Mimi asset exceeds 2 MB: ${file}`);
  mimiAssets.push({ path: path.relative(mimiRoot, file).split(path.sep).join('/'), bytes: bytes.byteLength, sha256: createHash('sha256').update(bytes).digest('hex') });
}
mimiAssets.sort((a, b) => a.path.localeCompare(b.path));
// The existing Pages project publishes public/ directly. Keep both release
// surfaces complete, and normalize the generated version for reproducible builds.
const mimiWorker = (await readFile(path.join(mimiRoot, 'sw.js'), 'utf8')).replace(/const VERSION = '[^']+';/, "const VERSION = '__MIMI_VERSION__';");
const mimiPack = { schemaVersion: 1, version: createHash('sha256').update(JSON.stringify(mimiAssets) + mimiWorker).digest('hex').slice(0, 12), assets: mimiAssets, totalBytes: mimiAssets.reduce((n, asset) => n + asset.bytes, 0) };
if (mimiPack.totalBytes > 20 * 1024 * 1024) throw new Error('Mimi offline pack exceeds 20 MB');
for (const destination of [mimiRoot, path.join(publicRoot, 'mimi')]) {
  await writeFile(path.join(destination, 'offline-pack.json'), JSON.stringify(mimiPack, null, 2) + '\n');
  await writeFile(path.join(destination, 'sw.js'), mimiWorker.replace('__MIMI_VERSION__', mimiPack.version));
}

await validateChemistry();
await buildChemistryPack(clientRoot, publicRoot);
await buildChristmasPack(clientRoot, publicRoot);

const workerSource = `
export default {
  async fetch(request, env) {
    if (!env?.ASSETS?.fetch) return new Response('Static asset binding unavailable', { status: 503 });
    let response = await env.ASSETS.fetch(request);
    const url = new URL(request.url);
    if (response.status === 404 && request.method === 'GET' && url.pathname.startsWith('/czytaj/') && request.headers.get('accept')?.includes('text/html')) {
      response = await env.ASSETS.fetch(new Request(new URL('/czytaj/index.html', url), request));
    }
    const headers = new Headers(response.headers);
    headers.set('X-Content-Type-Options', 'nosniff');
    headers.set('Referrer-Policy', 'no-referrer');
    headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (url.pathname.endsWith('.html') || url.pathname.endsWith('.js') || url.pathname.endsWith('sw.js')) headers.set('Cache-Control', 'no-cache');
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  }
};
`;
await mkdir(path.dirname(workerPath), { recursive: true });
await writeFile(workerPath, workerSource);

const workerBytes = (await stat(workerPath)).size;
if (workerBytes >= 1024 * 1024) throw new Error(`Worker exceeds 1 MB budget: ${workerBytes} bytes`);
if (packManifest.totalBytes >= 60 * 1024 * 1024) throw new Error(`Offline pack exceeds 60 MB budget: ${packManifest.totalBytes} bytes`);
if (packManifest.assetCount >= 900) throw new Error(`Offline pack exceeds 900 file budget: ${packManifest.assetCount}`);
if (numberMagicPack.totalBytes >= 30 * 1024 * 1024) throw new Error(`Number Magic offline pack exceeds 30 MB budget: ${numberMagicPack.totalBytes} bytes`);
if (numberMagicPack.assetCount >= 350) throw new Error(`Number Magic offline pack exceeds 350 file budget: ${numberMagicPack.assetCount}`);
console.log(`Built ${sourceFiles.length} static files, ${formatBytes(packManifest.totalBytes)} Czytaj pack, ${formatBytes(numberMagicPack.totalBytes)} Number Magic pack, ${formatBytes(mimiPack.totalBytes)} Mimi pack, ${formatBytes(workerBytes)} Worker.`);

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
