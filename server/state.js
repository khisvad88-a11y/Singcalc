const MAX_BYTES=1024*1024;
const arrayKeys=['binds','specEquipment','materials','norms','signTypes','savedOrders','employees','customMaterialCategories','plotterOpsList','fresaPL'];
const keys=[...arrayKeys,'hourRate','jaCfg','schemaVersion','uiSettings'];
export function validInterface(value){
  if(!value||value.version!==1||!value.texts||!value.order||typeof value.texts!=='object'||typeof value.order!=='object'||Array.isArray(value.texts)||Array.isArray(value.order))return false;
  return Object.entries(value.texts).length<=2000&&Object.entries(value.texts).every(([key,text])=>key.length<=200&&typeof text==='string'&&text.length<=2000)&&Object.entries(value.order).every(([key,ids])=>key.length<=100&&Array.isArray(ids)&&ids.length<=100&&ids.every(id=>typeof id==='string'&&id.length<=200));
}
export function validState(state){
  return state&&typeof state==='object'&&!Array.isArray(state)&&state.schemaVersion===1&&
    Object.keys(state).every(k=>keys.includes(k))&&(!('uiSettings' in state)||validInterface(state.uiSettings))&&arrayKeys.every(k=>Array.isArray(state[k])&&state[k].length<=10000&&state[k].every(v=>k==='customMaterialCategories'?typeof v==='string':v&&typeof v==='object'&&!Array.isArray(v)))&&
    typeof state.hourRate==='number'&&Number.isFinite(state.hourRate)&&state.hourRate>=0&&state.jaCfg&&typeof state.jaCfg==='object'&&!Array.isArray(state.jaCfg);
}
const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
async function boundedText(request){
  if(Number(request.headers.get('content-length'))>MAX_BYTES)throw new Error('too_large');
  const reader=request.body?.getReader();if(!reader)return '';
  const chunks=[];let size=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>MAX_BYTES){await reader.cancel();throw new Error('too_large');}chunks.push(value);}}
  finally{reader.releaseLock();}
  const joined=new Uint8Array(size);let offset=0;for(const chunk of chunks){joined.set(chunk,offset);offset+=chunk.length;}return new TextDecoder().decode(joined);
}
export async function handleState(request,env){
  const userId=request.headers.get('oai-authenticated-user-id');
  if(!userId)return reply({error:'Требуется вход в аккаунт'},401);
  if(!env.DB)return reply({error:'База данных не подключена'},503);
  const origin=request.headers.get('origin');
  if((origin&&origin!==new URL(request.url).origin)||request.headers.get('sec-fetch-site')==='cross-site')return reply({error:'Недопустимый источник запроса'},403);
  try{
    if(request.method==='GET'){
      const row=await env.DB.prepare('SELECT payload, revision, updated_at FROM app_state WHERE user_id = ?').bind(userId).first();
      return reply(row?{state:JSON.parse(row.payload),revision:row.revision,updatedAt:row.updated_at}:{state:null,revision:0,updatedAt:null});
    }
    if(request.method!=='PUT')return reply({error:'Метод не поддерживается'},405);
    if(!(request.headers.get('content-type')||'').startsWith('application/json'))return reply({error:'Ожидается JSON'},415);
    let body;try{body=JSON.parse(await boundedText(request));}catch(error){return reply({error:error.message==='too_large'?'Размер данных превышает 1 МБ':'Некорректный JSON'},error.message==='too_large'?413:400);}
    if(!Number.isSafeInteger(body.revision)||body.revision<0||!validState(body.state))return reply({error:'Некорректная структура данных'},400);
    const payload=JSON.stringify(body.state), now=new Date().toISOString();
    const stmt=body.revision===0?
      env.DB.prepare('INSERT INTO app_state (user_id, payload, revision, updated_at) VALUES (?, ?, 1, ?) ON CONFLICT(user_id) DO NOTHING RETURNING revision, updated_at').bind(userId,payload,now):
      env.DB.prepare('UPDATE app_state SET payload = ?, revision = revision + 1, updated_at = ? WHERE user_id = ? AND revision = ? RETURNING revision, updated_at').bind(payload,now,userId,body.revision);
    const row=await stmt.first();
    if(!row)return reply({error:'Данные изменены в другой вкладке. Скачайте копию текущих изменений и перезагрузите страницу.'},409);
    return reply({revision:row.revision,updatedAt:row.updated_at});
  }catch(error){console.error('State storage failed:',error.name);return reply({error:'Не удалось обратиться к базе данных. Попробуйте ещё раз.'},503);}
}
