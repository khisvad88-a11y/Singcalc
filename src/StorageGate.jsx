import React,{useEffect,useRef,useState} from 'react';
import App from './App';
import {Autosave} from './autosave.js';
import {parseBackup} from './backup.js';
const panel={padding:'12px 20px',fontFamily:'system-ui',fontSize:13,background:'#181C25',color:'#E8EAF0',borderBottom:'1px solid #2C3348'};
export default function StorageGate(){
  const [loaded,setLoaded]=useState(null),[error,setError]=useState(''),[needsSignIn,setNeedsSignIn]=useState(false),[attempt,setAttempt]=useState(0),[status,setStatus]=useState({kind:'loading'});
  const saver=useRef(null), fileInput=useRef(null);
  const [importError,setImportError]=useState(''),[generation,setGeneration]=useState(0);
  useEffect(()=>{
    let cancelled=false;const controller=new AbortController();setError('');setNeedsSignIn(false);
    fetch('/api/state',{credentials:'same-origin',cache:'no-store',signal:controller.signal}).then(async response=>{const body=await response.json();if(!response.ok){const error=new Error(body.error||'Не удалось загрузить данные');error.status=response.status;throw error;}return body;}).then(body=>{
      if(cancelled)return;
      saver.current=new Autosave({revision:body.revision,initialState:body.state,onStatus:setStatus});
      setStatus({kind:body.state?'saved':'pending'});setLoaded(body);
    }).catch(e=>{if(!cancelled){setError(e.message);setNeedsSignIn(e.status===401);}});
    return ()=>{cancelled=true;controller.abort();saver.current?.close();};
  },[attempt]);
  useEffect(()=>{const warn=e=>{if(saver.current?.dirty){e.preventDefault();e.returnValue='';}};window.addEventListener('beforeunload',warn);return ()=>window.removeEventListener('beforeunload',warn);},[]);
  function download(){const state=saver.current?.snapshot();if(!state)return;const url=URL.createObjectURL(new Blob([JSON.stringify({schemaVersion:1,exportedAt:new Date().toISOString(),state},null,2)],{type:'application/json'}));const link=document.createElement('a');link.href=url;link.download='signcalc-backup.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  async function restore(event){
    const file=event.target.files?.[0];event.target.value='';if(!file)return;
    setImportError('');
    try{
      if(file.size>1024*1024)throw new Error('Размер копии превышает 1 МБ');
      if(saver.current.blocked)throw new Error('Сначала откройте приложение в новой вкладке, затем восстановите копию там');
      const state=parseBackup(await file.text());
      if(!window.confirm('Заменить текущие данные содержимым копии? Перед восстановлением рекомендуем скачать копию текущих данных.'))return;
      saver.current.queue(state);setLoaded({state,revision:saver.current.revision});setGeneration(n=>n+1);
    }catch(error){setImportError(error.message);}
  }
  if(error)return <div style={{...panel,minHeight:'100vh'}}><p>Не удалось открыть базу данных: {error}</p>{needsSignIn&&<p><a href="/signin-with-chatgpt?return_to=%2F" target="_top" style={{color:"#6B95FF"}}>Войти через ChatGPT</a></p>}<button onClick={()=>setAttempt(x=>x+1)}>Повторить загрузку</button></div>;
  if(!loaded)return <div style={{...panel,minHeight:'100vh'}}>Загрузка данных…</div>;
  const labels={saved:'Сохранено на сервере',pending:'Есть несохранённые изменения',saving:'Сохранение…',conflict:'Обнаружены изменения в другой вкладке',error:'Ошибка сохранения'};
  return <><div style={panel} role="status"><span>{labels[status.kind]||'Подключение…'}</span>{status.message&&<span> · {status.message}</span>}<span style={{float:'right',display:'inline-flex',gap:8}}><button onClick={download}>Скачать копию данных</button><button onClick={()=>fileInput.current?.click()}>Восстановить из копии</button><input ref={fileInput} type="file" accept=".json,application/json" style={{display:"none"}} onChange={restore}/>{status.kind==='error'&&<button onClick={()=>saver.current?.flush()}>Повторить сохранение</button>}</span>{importError&&<div role="alert" style={{color:"#E05C5C",marginTop:8}}>{importError}</div>}</div><App key={generation} initialData={loaded.state} onSnapshot={state=>saver.current?.queue(state)}/></>;
}
