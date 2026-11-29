import {readFile,mkdir,writeFile,readdir} from 'node:fs/promises';
import path from 'node:path';
const assets={};
async function collect(dir){for(const item of await readdir(dir,{withFileTypes:true})){
  const file=path.join(dir,item.name);if(item.isDirectory()){if(item.name!=='server'&&item.name!=='.openai')await collect(file);continue;}
  const ext=path.extname(file);assets['/'+path.relative('dist',file).split(path.sep).join('/')]=[({'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.svg':'image/svg+xml'})[ext]||'application/octet-stream',(await readFile(file)).toString('base64')];
}}
await collect('dist');
const state=(await readFile('server/state.js','utf8')).replaceAll('export ','');
const worker=`${state}\nconst assets=${JSON.stringify(assets)};\nexport default {async fetch(request,env){
const url=new URL(request.url);
if(url.pathname==='/api/state')return handleState(request,env);
if(url.pathname.startsWith('/api/'))return new Response('Not found',{status:404});
if(request.method!=='GET'&&request.method!=='HEAD')return new Response('Method not allowed',{status:405});
const asset=assets[url.pathname]||(url.pathname.includes('.')?null:assets['/index.html']);
if(!asset)return new Response('Not found',{status:404});
return new Response(request.method==='HEAD'?null:Uint8Array.from(atob(asset[1]),c=>c.charCodeAt(0)),{headers:{'content-type':asset[0],'cache-control':url.pathname.startsWith('/assets/')?'public, max-age=31536000, immutable':'no-store','x-content-type-options':'nosniff'}});
}};\n`;
await mkdir('dist/server',{recursive:true});await writeFile('dist/server/index.js',worker);
await mkdir('dist/.openai',{recursive:true});await writeFile('dist/.openai/hosting.json',await readFile('.openai/hosting.json'));
