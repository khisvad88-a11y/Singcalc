import React,{useEffect,useRef,useState} from 'react';
import App from './App';
import {Autosave} from './autosave.js';
const panel={padding:'12px 20px',fontFamily:'system-ui',fontSize:13,background:'#181C25',color:'#E8EAF0',borderBottom:'1px solid #2C3348'};
export default function StorageGate(){
  const [loaded,setLoaded]=useState(null),[error,setError]=useState(''),[needsSignIn,setNeedsSignIn]=useState(false),[attempt,setAttempt]=useState(0),[status,setStatus]=useState({kind:'loading'});
  const saver=useRef(null);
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
  if(error)return <div style={{...panel,minHeight:'100vh'}}><p>Не удалось открыть базу данных: {error}</p>{needsSignIn&&<p><a href="/signin-with-chatgpt?return_to=%2F" target="_top" style={{color:"#6B95FF"}}>Войти через ChatGPT</a></p>}<button onClick={()=>setAttempt(x=>x+1)}>Повторить загрузку</button></div>;
  if(!loaded)return <div style={{...panel,minHeight:'100vh'}}>Загрузка данных…</div>;
  const labels={saved:'Сохранено на сервере',pending:'Есть несохранённые изменения',saving:'Сохранение…',conflict:'Обнаружены изменения в другой вкладке',error:'Ошибка сохранения'};
  return <><div style={panel} role="status"><span>{labels[status.kind]||'Подключение…'}</span>{status.message&&<span> · {status.message}</span>}<span style={{float:'right',display:'inline-flex',gap:8}}><button onClick={download}>Скачать копию данных</button>{status.kind==='error'&&<button onClick={()=>saver.current?.flush()}>Повторить сохранение</button>}</span></div><App initialData={loaded.state} onSnapshot={state=>saver.current?.queue(state)}/></>;
}
