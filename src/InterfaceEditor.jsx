import React,{Children,createContext,isValidElement,useContext,useRef,useState} from 'react';
import {normalizeInterface,emptyInterface,orderedIds,moveLayoutItem} from './interface-settings.js';
export const InterfaceContext=createContext({editing:false,active:emptyInterface()});
const button={padding:'5px 9px',fontSize:12,border:'1px solid #353D56',borderRadius:5,background:'#252A3A',color:'#E8EAF0',cursor:'pointer'};
export function useInterfaceEditor(initial){
  const [settings,setSettings]=useState(()=>normalizeInterface(initial));
  const [draft,setDraft]=useState(()=>normalizeInterface(initial));
  const [editing,setEditing]=useState(false);
  return {settings,editing,active:editing?draft:settings,
    begin(){setDraft(normalizeInterface(settings));setEditing(true);},
    save(){setSettings(normalizeInterface(draft));setEditing(false);},
    cancel(){setDraft(normalizeInterface(settings));setEditing(false);},
    reset(){setDraft(emptyInterface());},
    text(id,text){setDraft(p=>({...p,texts:{...p.texts,[id]:text}}));},
    order(group,ids){setDraft(p=>({...p,order:{...p.order,[group]:ids}}));},
    applyOrder(group,ids){setSettings(p=>({...p,order:{...p.order,[group]:ids}}));},
  };
}
export function InterfaceToolbar(){
  const editor=useContext(InterfaceContext);
  return <div style={{display:'flex',gap:8,flexWrap:'wrap',alignItems:'center',padding:'8px 0',fontSize:12}}>
    {!editor.editing?<button style={button} onClick={editor.begin}>Редактировать интерфейс</button>:<>
      <span>Изменяйте подсвеченные тексты и порядок блоков.</span>
      <button style={{...button,background:'#4F7EF7'}} onClick={editor.save}>Сохранить оформление</button>
      <button style={button} onClick={editor.cancel}>Отмена</button>
      <button style={button} onClick={editor.reset}>Оформление по умолчанию</button>
      <span style={{color:'#7C85A0'}}>До сохранения изменения видны только в этом режиме.</span>
    </>}
  </div>;
}
export function EditableText({id,children,multiline=false}){
  const editor=useContext(InterfaceContext);
  const text=Object.hasOwn(editor.active.texts,id)?editor.active.texts[id]:children;
  if(!editor.editing)return text;
  const props={value:text??'',maxLength:2000,'aria-label':`Текст: ${String(children||id)}`,onClick:e=>e.stopPropagation(),onKeyDown:e=>e.stopPropagation(),onChange:e=>editor.text(id,e.target.value),style:{width:'100%',minWidth:0,padding:'3px 5px',border:'1px dashed #6B95FF',borderRadius:4,background:'#1E2D5A',color:'#E8EAF0',font:'inherit',lineHeight:'inherit',boxSizing:'border-box'}};
  return multiline?<textarea {...props} rows={2}/>:<input {...props}/>;
}
export function EditableHeading({title}){
  if(typeof title!=='string')return title;
  const count=title.match(/^(.*?)(\s*\(\d+\))$/);
  const base=count?count[1]:title;
  return <><EditableText id={'heading:'+base}>{base}</EditableText>{count?.[2]}</>;
}
export function EditableLayout({group,children,style}){
  const editor=useContext(InterfaceContext),dragged=useRef(null);
  const all=Children.toArray(children);
  const items=all.filter(el=>isValidElement(el)&&el.props.layoutKey);
  const ids=orderedIds(items.map(el=>el.props.layoutKey),editor.active.order[group]);
  const map=new Map(items.map(el=>[el.props.layoutKey,el]));let cursor=0;
  const reorder=(id,delta)=>editor.order(group,moveLayoutItem(ids,id,delta));
  return <div style={style}>{all.map(el=>{
    if(!isValidElement(el)||!el.props.layoutKey)return el;
    const id=ids[cursor++],child=map.get(id),index=ids.indexOf(id);
    return <div key={id} onDragOver={e=>{if(editor.editing&&dragged.current){e.preventDefault();e.dataTransfer.dropEffect='move';}}} onDrop={e=>{
      if(!editor.editing||!dragged.current)return;e.preventDefault();const next=ids.filter(x=>x!==dragged.current);next.splice(index,0,dragged.current);editor.order(group,next);dragged.current=null;
    }} style={editor.editing?{outline:'1px dashed #4F7EF7',borderRadius:8,padding:4}:undefined}>
      {editor.editing&&<div style={{display:'flex',gap:5,alignItems:'center',marginBottom:5,fontSize:12}}>
        <button style={{...button,cursor:'grab',padding:'2px 6px'}} draggable onDragStart={e=>{dragged.current=id;e.dataTransfer.setData('text/plain',id);e.dataTransfer.effectAllowed='move';}} onDragEnd={()=>{dragged.current=null;}} aria-label={`Перетащить ${child.props.layoutLabel||id}`}>⠿</button>
        <span style={{flex:1}}>{child.props.layoutLabel||id}</span>
        <button style={button} disabled={index===0} onClick={()=>reorder(id,-1)} aria-label={`Раньше: ${child.props.layoutLabel||id}`}>Раньше</button>
        <button style={button} disabled={index===ids.length-1} onClick={()=>reorder(id,1)} aria-label={`Позже: ${child.props.layoutLabel||id}`}>Позже</button>
      </div>}
      {typeof child.type==='string'?React.createElement(child.type,Object.fromEntries(Object.entries(child.props).filter(([key])=>key!=='layoutKey'&&key!=='layoutLabel'))):child}
    </div>;
  })}</div>;
}
