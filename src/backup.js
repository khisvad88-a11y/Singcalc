import {validState} from '../server/state.js';
export function parseBackup(text){
  const file=JSON.parse(text);
  if(file?.schemaVersion!==1||!validState(file.state))throw new Error('Файл не является копией данных SignCalc');
  const s=file.state;
  if(!s.materials.every(m=>typeof m.name==='string'&&typeof m.price==='number')||
    !s.norms.every(n=>typeof n.operation==='string')||
    !s.employees.every(e=>typeof e.name==='string')||
    !s.signTypes.every(t=>typeof t.name==='string'&&Array.isArray(t.materials)&&Array.isArray(t.norms))||
    !s.savedOrders.every(o=>typeof o.name==='string'&&Array.isArray(o.positions)&&o.positions.every(p=>Array.isArray(p.mats)&&Array.isArray(p.ops))))throw new Error('Структура записей в копии повреждена');
  return s;
}
