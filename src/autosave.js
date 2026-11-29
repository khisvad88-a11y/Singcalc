export class Autosave {
  constructor({revision=0,initialState=null,request=(...args)=>globalThis.fetch(...args),onStatus=()=>{},delay=650}){
    Object.assign(this,{revision,request,onStatus,delay});this.saved=initialState===null?null:JSON.stringify(initialState);this.latest=this.saved;this.busy=false;this.blocked=false;this.timer=null;this.closed=false;
  }
  get dirty(){return this.busy||this.latest!==this.saved;}
  queue(state){const json=JSON.stringify(state);if(json===this.latest)return;this.latest=json;clearTimeout(this.timer);if(!this.dirty){this.emit({kind:'saved'});return;}this.emit({kind:this.blocked?'conflict':'pending'});if(!this.blocked)this.timer=setTimeout(()=>this.flush(),this.delay);}
  emit(status){if(!this.closed)this.onStatus(status);}
  async flush(){
    clearTimeout(this.timer);if(this.closed||this.busy||this.blocked||!this.dirty)return;
    this.busy=true;this.emit({kind:'saving'});const sending=this.latest;
    let success=false;
    try{
      const response=await this.request('/api/state',{method:'PUT',headers:{'content-type':'application/json'},credentials:'same-origin',body:JSON.stringify({revision:this.revision,state:JSON.parse(sending)})});
      const body=await response.json();
      if(!response.ok){this.blocked=response.status===409;throw new Error(body.error||'Не удалось сохранить данные');}
      if(!Number.isSafeInteger(body.revision))throw new Error('Сервер вернул некорректный ответ');
      this.revision=body.revision;this.saved=sending;success=true;
      this.emit({kind:this.latest!==this.saved?'pending':'saved'});
    }catch(error){this.emit({kind:this.blocked?'conflict':'error',message:error.message});}
    finally{this.busy=false;if(success&&this.dirty&&!this.closed)void this.flush();}
  }
  snapshot(){return this.latest?JSON.parse(this.latest):null;}
  close(){clearTimeout(this.timer);this.closed=true;}
}
