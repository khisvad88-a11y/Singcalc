import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';import path from 'node:path';
import {handleState} from '../server/state.js';
import {Autosave} from '../src/autosave.js';
const state=()=>({schemaVersion:1,binds:[],specEquipment:[],materials:[{id:1,name:'Акрил',price:100}],norms:[],signTypes:[],savedOrders:[{id:'order1',name:'Первый заказ',positions:[]}],employees:[{id:'worker1',name:'Тестовый работник'}],customMaterialCategories:[],plotterOpsList:[],fresaPL:[],hourRate:850,jaCfg:{}});
function database(file=':memory:'){
  const sqlite=new DatabaseSync(file);for(const file of readdirSync('drizzle').filter(n=>n.endsWith('.sql')))sqlite.exec(readFileSync('drizzle/'+file,'utf8'));
  return {sqlite,DB:{prepare(sql){return {bind(...values){return {async first(){return sqlite.prepare(sql).get(...values)||null;}};}};}}};
}
const req=(method='GET',user='one',body)=>new Request('https://site.test/api/state',{method,headers:{...(user?{'oai-authenticated-user-id':user}:{}),'content-type':'application/json',origin:'https://site.test'},...(body?{body:JSON.stringify(body)}:{})});
test('saved orders and employee records remain after database close and reopen',async()=>{
  const dir=mkdtempSync(path.join(tmpdir(),'signcalc-db-')),file=path.join(dir,'data.sqlite');const {sqlite,DB}=database(file);
  const put=await handleState(req('PUT','one',{revision:0,state:state()}),{DB});assert.equal(put.status,200);sqlite.close();
  const reopened=new DatabaseSync(file);const DB2={prepare(sql){return {bind(...v){return {async first(){return reopened.prepare(sql).get(...v)||null;}};}};}};
  const loaded=await (await handleState(req(),{DB:DB2})).json();assert.deepEqual(loaded.state,state());assert.equal(loaded.revision,1);
  reopened.close();rmSync(dir,{recursive:true});
});
test('accounts are isolated; anonymous and cross-origin writes are rejected',async()=>{
  const {sqlite,DB}=database();await handleState(req('PUT','one',{revision:0,state:state()}),{DB});
  assert.equal((await(await handleState(req('GET','two'),{DB})).json()).state,null);
  assert.equal((await handleState(req('GET',null),{DB})).status,401);
  const cross=req('PUT','one',{revision:1,state:state()});cross.headers.set('origin','https://evil.test');assert.equal((await handleState(cross,{DB})).status,403);sqlite.close();
});
test('stale tabs cannot overwrite newer changes',async()=>{
  const {sqlite,DB}=database();assert.equal((await handleState(req('PUT','one',{revision:0,state:state()}),{DB})).status,200);
  assert.equal((await handleState(req('PUT','one',{revision:0,state:state()}),{DB})).status,409);
  const changed=state();changed.hourRate=900;
  assert.equal((await handleState(req('PUT','one',{revision:1,state:changed}),{DB})).status,200);
  assert.equal((await handleState(req('PUT','one',{revision:1,state:state()}),{DB})).status,409);
  assert.equal((await(await handleState(req(),{DB})).json()).state.hourRate,900);sqlite.close();
});
test('invalid state, excessive bodies and missing database do not report success',async()=>{
  const {sqlite,DB}=database();assert.equal((await handleState(req('PUT','one',{revision:0,state:{}}),{DB})).status,400);
  const big=req('PUT','one',{revision:0,state:state()});big.headers.set('content-length','2000000');assert.equal((await handleState(big,{DB})).status,413);
  assert.equal((await handleState(req(),{})).status,503);sqlite.close();
});
test('autosave serializes overlapping edits and advances the server revision',async()=>{
  let release;const pending=new Promise(r=>release=r);const calls=[];
  const saver=new Autosave({delay:100000,request:async(url,options)=>{const body=JSON.parse(options.body);calls.push(body);if(calls.length===1)await pending;return Response.json({revision:body.revision+1});}});
  saver.queue(state());const saving=saver.flush();const changed=state();changed.hourRate=900;saver.queue(changed);release();await saving;await new Promise(r=>setTimeout(r,10));
  assert.equal(calls.length,2);assert.equal(calls[1].revision,1);assert.equal(calls[1].state.hourRate,900);assert.equal(saver.dirty,false);saver.close();
});
test('failed save keeps the pending data for retry or export',async()=>{
  const saver=new Autosave({delay:100000,request:async()=>Response.json({error:'Conflict'},{status:409})});saver.queue(state());await saver.flush();assert.equal(saver.dirty,true);assert.equal(saver.blocked,true);assert.deepEqual(saver.snapshot(),state());saver.close();
});
test('reverting to the previous value during a request still saves the final value',async()=>{
  let release;const wait=new Promise(r=>release=r);const calls=[];const original=state();
  const saver=new Autosave({revision:1,initialState:original,delay:100000,request:async(url,options)=>{const body=JSON.parse(options.body);calls.push(body);if(calls.length===1)await wait;return Response.json({revision:body.revision+1});}});
  const changed=state();changed.hourRate=900;saver.queue(changed);const sending=saver.flush();saver.queue(original);assert.equal(saver.dirty,true);release();await sending;await new Promise(r=>setTimeout(r,10));assert.equal(calls.length,2);assert.equal(calls[1].state.hourRate,850);assert.equal(saver.dirty,false);saver.close();
});
test('default browser fetch retains the Window receiver',async()=>{
  const previous=globalThis.fetch;let called=false;
  globalThis.fetch=function(url,options){
    if(this!==globalThis)throw new TypeError("Failed to execute 'fetch' on 'Window': Illegal invocation");
    called=true;assert.equal(url,'/api/state');assert.equal(JSON.parse(options.body).state.hourRate,850);
    return Promise.resolve(Response.json({revision:1}));
  };
  const statuses=[];const saver=new Autosave({delay:100000,onStatus:s=>statuses.push(s)});
  try{saver.queue(state());await saver.flush();assert.equal(called,true);assert.equal(saver.dirty,false);assert.equal(statuses.at(-1).kind,'saved');}
  finally{saver.close();globalThis.fetch=previous;}
});
test('downloaded unsaved state can be read back for recovery',async()=>{
  const {parseBackup}=await import('../src/backup.js');
  const saver=new Autosave({delay:100000,request:async()=>{throw new TypeError('Illegal invocation');}});
  try{saver.queue(state());await saver.flush();const exported=JSON.stringify({schemaVersion:1,state:saver.snapshot()});assert.deepEqual(parseBackup(exported),state());assert.throws(()=>parseBackup('{"schemaVersion":1,"state":{}}'));}
  finally{saver.close();}
});
