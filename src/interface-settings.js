export const emptyInterface=()=>({version:1,texts:{},order:{}});
export function normalizeInterface(value){
  const result=emptyInterface();
  if(!value||value.version!==1)return result;
  for(const [key,text]of Object.entries(value.texts||{}))if(typeof text==='string'&&key.length<=200)result.texts[key]=text.slice(0,2000);
  for(const [group,ids]of Object.entries(value.order||{}))if(Array.isArray(ids))result.order[group]=[...new Set(ids.filter(id=>typeof id==='string'))];
  return result;
}
export function orderedIds(ids,saved=[]){
  const known=new Set(ids);const ordered=[...new Set(saved.filter(id=>known.has(id)))];
  return [...ordered,...ids.filter(id=>!ordered.includes(id))];
}
export function moveLayoutItem(ids,id,delta){
  const i=ids.indexOf(id),j=i+delta;if(i<0||j<0||j>=ids.length)return ids;
  const next=[...ids];next.splice(i,1);next.splice(j,0,id);return next;
}
