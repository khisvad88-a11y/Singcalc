import test from 'node:test';
import assert from 'node:assert/strict';
import {restoreParameters,cleanTemplateParameters,cleanPositionParameters} from '../src/parameters.js';
const defaults=[{key:'',label:'Вручную',field:null},{key:'area',label:'Площадь',field:'area'},{key:'perimeter',label:'Периметр',field:'perimeter'}];
const custom={key:'custom_pipe',label:'Длина трубы',field:'custom_pipe',unit:'м'};

test('deleted standard and custom parameters stay deleted after reloading',()=>{
  const items=[defaults[0],defaults[2]];
  assert.deepEqual(restoreParameters(JSON.parse(JSON.stringify({version:2,items})),defaults).map(b=>b.key),['','perimeter']);
  assert.deepEqual(restoreParameters({version:2,items:[]},defaults).map(b=>b.key),['']);
});
test('legacy settings preserve renamed parameters and added custom fields',()=>{
  const restored=restoreParameters([{...defaults[1],label:'Площадь лица'},custom],defaults);
  assert.equal(restored.find(b=>b.key==='area').label,'Площадь лица');
  assert.equal(restored.find(b=>b.key==='custom_pipe').unit,'м');
  assert.ok(restored.some(b=>b.key==='perimeter'));
});
test('removing bindings from a template keeps other work and formula terms',()=>{
  const template={materials:[{matId:4,bind:'area',qty:2}],norms:[{normId:5,bind:'custom_pipe',qty:3}],fresas:[{formula:{area:2,perimeter:3}}]};
  const original=structuredClone(template);
  const cleaned=cleanTemplateParameters(template,[defaults[0],defaults[2]]);
  assert.equal(cleaned.materials[0].bind,'');assert.equal(cleaned.materials[0].qty,2);
  assert.equal(cleaned.norms[0].bind,'');assert.deepEqual(cleaned.fresas[0].formula,{perimeter:3});
  assert.deepEqual(template,original);
});
test('existing positions retain effective quantities and whole formula values',()=>{
  const pos={area:2,perimeter:7,custom_pipe:12,mats:[{matId:4,bind:'area',qty:1}],ops:[{normId:5,bind:'custom_pipe',qty:1}],fresas:[{priceId:'cm',formula:{area:2,perimeter:3}}],employeeWork:[{id:'work1',override:500}]};
  const original=structuredClone(pos);
  const cleaned=cleanPositionParameters(pos,[defaults[0],defaults[2]],[{id:'cm',unit:'см'}]);
  assert.deepEqual(cleaned.mats[0],{matId:4,bind:'',qty:2});
  assert.deepEqual(cleaned.ops[0],{normId:5,bind:'',qty:12});
  assert.equal(cleaned.fresas[0].formula,null);assert.equal(Number(cleaned.fresas[0].meters),2500);
  assert.deepEqual(cleaned.employeeWork,pos.employeeWork);assert.deepEqual(pos,original);
});
test('area formula conversion retains square-centimetre pricing',()=>{
  const pos={area:0.1,mats:[],ops:[],fresas:[{priceId:'fill',formula:{area:1}}]};
  const result=cleanPositionParameters(pos,[defaults[0]],[{id:'fill',unit:'см²'}]);
  assert.equal(Number(result.fresas[0].meters),1000);
  assert.equal(Number(result.fresas[0].meters)*2.15,2150);
});
