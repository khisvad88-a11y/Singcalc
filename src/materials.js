export const isFilmMaterial=material=>material?.category==="Плёнка";
export const materialColor=(material,color)=>isFilmMaterial(material)?String(color??material.color??"").trim():"";
export const materialTitle=(material,color)=>{
  if(!material)return "Материал удалён";
  const selected=materialColor(material,color);
  return selected?`${material.name} · ${selected}`:material.name;
};
export function aggregateMaterials(positions,materials,quantity){
  const totals=new Map();
  positions.forEach((pos,index)=>{
    const count=Number(pos.qty||1);
    pos.mats.forEach(row=>{
      const material=materials.find(m=>m.id===Number(row.matId));
      if(!material)return;
      const qty=quantity(pos,row)*count;
      if(qty<=0)return;
      const color=materialColor(material,row.color);
      const key=JSON.stringify([material.id,color]);
      if(!totals.has(key))totals.set(key,{key,m:material,color,qty:0,pos:[]});
      const total=totals.get(key);total.qty+=qty;
      if(!total.pos.includes(index+1))total.pos.push(index+1);
    });
  });
  return [...totals.values()].sort((a,b)=>a.m.category.localeCompare(b.m.category,"ru")||materialTitle(a.m,a.color).localeCompare(materialTitle(b.m,b.color),"ru"));
}

export function suggestedCuttingPrice(material, prices){
  if(material?.category!=="Листовой")return null;
  const name=String(material.name||"").toLocaleLowerCase("ru-RU");
  const kind=[[/(?<![а-яa-z])акп(?![а-яa-z])/i,"акп"],[/пвх/i,"пвх"],[/акрил|оргстекл/i,"оргстекло"],[/полистирол/i,"полистирол"],[/фанер/i,"фанера"],[/мдф/i,"мдф"],[/(?<![а-яa-z])пэт(?![а-яa-z])/i,"пэт"]].find(([pattern])=>pattern.test(name))?.[1];
  const thickness=name.match(/(?:^|[^\d.,])(\d+(?:[.,]\d+)?)\s*мм(?![а-яa-z])/i);
  if(!kind||!thickness)return null;
  const mm=Number(thickness[1].replace(",","."));
  const matches=prices.filter(price=>{
    if(!/^фреза\s*чпу\s*·\s*резка$/i.test(price.group||"")||price.unit!=="м")return false;
    const title=String(price.material||"").toLocaleLowerCase("ru-RU");
    const range=title.match(/(\d+(?:[.,]\d+)?)\s*(?:[-–—]\s*(\d+(?:[.,]\d+)?))?\s*мм(?![а-яa-z])/i);
    if(!title.includes(kind)||!range)return false;
    const min=Number(range[1].replace(",","."));
    const max=Number((range[2]||range[1]).replace(",","."));
    return mm>=min&&mm<=max;
  });
  return matches.length===1?matches[0]:null;
}
