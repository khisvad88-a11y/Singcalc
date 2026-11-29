const customKey=key=>typeof key==='string'&&/^custom_[a-z0-9_]+$/.test(key);
export function restoreParameters(saved,defaults){
  if(!saved)return defaults;
  const versioned=saved.version===2&&Array.isArray(saved.items);
  const items=versioned?saved.items:Array.isArray(saved)?saved:null;
  if(!items)return defaults;
  const valid=items.filter(b=>b&&typeof b.key==='string'&&(defaults.some(d=>d.key===b.key)||customKey(b.key)));
  const rows=versioned?valid:[...defaults.map(d=>({...d,...valid.find(b=>b.key===d.key)})),...valid.filter(b=>customKey(b.key))];
  const unique=[...new Map(rows.map(b=>[b.key,b])).values()].map(b=>({...b,field:b.key||null,label:typeof b.label==='string'?b.label:b.key,unit:typeof b.unit==='string'?b.unit:undefined}));
  return [{...defaults.find(b=>b.key===''),...unique.find(b=>b.key==='')},...unique.filter(b=>b.key)];
}
export function cleanTemplateParameters(template,parameters){
  const valid=new Set(parameters.map(b=>b.key));
  const row=r=>r.bind&&!valid.has(r.bind)?{...r,bind:''}:r;
  return {...template,materials:(template.materials||[]).map(row),norms:(template.norms||[]).map(row),fresas:(template.fresas||[]).map(f=>{
    if(!f.formula)return f;
    const formula=Object.fromEntries(Object.entries(f.formula).filter(([key])=>valid.has(key)));
    return {...f,formula};
  })};
}
export function cleanPositionParameters(pos,parameters,prices){
  const valid=new Set(parameters.map(b=>b.key));
  const row=r=>r.bind&&!valid.has(r.bind)?{...r,bind:'',qty:Number(pos[r.bind])||0}:r;
  return {...pos,mats:(pos.mats||[]).map(row),ops:(pos.ops||[]).map(row),fresas:(pos.fresas||[]).map(f=>{
    if(!f.formula||!Object.keys(f.formula).some(key=>!valid.has(key)))return f;
    const unit=prices.find(p=>p.id===f.priceId)?.unit||'м';
    const value=Object.entries(f.formula).reduce((sum,[key,coefficient])=>sum+(Number(coefficient)||0)*(Number(pos[key])||0),0);
    return {...f,formula:null,meters:String(value*(unit==='см'?100:unit==='см²'?10000:1))};
  })};
}
