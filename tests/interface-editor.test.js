import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {build} from 'esbuild';
import {emptyInterface,normalizeInterface,orderedIds,moveLayoutItem} from '../src/interface-settings.js';
import {validState,validInterface} from '../server/state.js';

test('layout order ignores obsolete IDs and appends new blocks',()=>{
  assert.deepEqual(orderedIds(['a','b','c'],['c','old','c','a']),['c','a','b']);
  assert.deepEqual(moveLayoutItem(['a','b','c'],'c',-1),['a','c','b']);
  assert.deepEqual(moveLayoutItem(['a','b'],'a',-1),['a','b']);
});
test('normalizing a draft makes an independent copy of saved settings',()=>{
  const saved={version:1,texts:{'nav:0':'Мои заказы'},order:{machines:['acrylic','plotter']}};
  const draft=normalizeInterface(saved);draft.texts['nav:0']='Черновик';draft.order.machines.reverse();
  assert.equal(saved.texts['nav:0'],'Мои заказы');assert.deepEqual(saved.order.machines,['acrylic','plotter']);
  assert.deepEqual(normalizeInterface(null),emptyInterface());
});
test('server accepts old snapshots and new appearance settings, rejects invalid ones',()=>{
  const state={schemaVersion:1,binds:[],specEquipment:[],materials:[],norms:[],signTypes:[],savedOrders:[],employees:[],customMaterialCategories:[],plotterOpsList:[],fresaPL:[],hourRate:850,jaCfg:{}};
  assert.ok(validState(state));assert.ok(validState({...state,uiSettings:emptyInterface()}));
  assert.ok(!validInterface({version:1,texts:12,order:{}}));
  assert.ok(!validState({...state,uiSettings:{version:1,texts:{foo:3},order:{}}}));
});
const compiled=await build({entryPoints:['src/InterfaceEditor.jsx'],bundle:true,format:'cjs',platform:'node',external:['react'],write:false});
const mod={exports:{}};new Function('require','module','exports',compiled.outputFiles[0].text)(createRequire(import.meta.url),mod,mod.exports);
const {InterfaceContext,EditableText,EditableLayout}=mod.exports;
const render=(child,value)=>renderToStaticMarkup(React.createElement(InterfaceContext.Provider,{value},child));
test('edited text renders as text rather than executing HTML',()=>{
  const value={editing:false,active:{texts:{label:'<script>alert(1)</script>'},order:{}}};
  const html=render(React.createElement(EditableText,{id:'label'},'Original'),value);
  assert.ok(html.includes('&lt;script&gt;'));assert.ok(!html.includes('<script>'));
});
test('layout rendering preserves fixed headers and does not leak internal DOM props',()=>{
  const value={editing:false,active:{texts:{},order:{machines:['second','first']}}};
  const html=render(React.createElement(EditableLayout,{group:'machines'},
    React.createElement('header',null,'Fixed header'),
    React.createElement('section',{layoutKey:'first',layoutLabel:'Первый'},'First block'),
    React.createElement('section',{layoutKey:'second'},'Second block')),
    value);
  assert.ok(html.indexOf('Fixed header')<html.indexOf('Second block'));
  assert.ok(html.indexOf('Second block')<html.indexOf('First block'));
  assert.ok(!html.includes('layoutKey')&&!html.includes('layoutLabel'));
});
