import {DatabaseSync} from 'node:sqlite';
import {mkdirSync,readdirSync,readFileSync} from 'node:fs';
import {Readable} from 'node:stream';
import {handleState} from '../server/state.js';
export function localStoragePlugin(){
  return {name:'signcalc-local-db',configureServer(server){
    mkdirSync('.local',{recursive:true});const db=new DatabaseSync('.local/signcalc.sqlite');
    db.exec('CREATE TABLE IF NOT EXISTS local_migrations (name TEXT PRIMARY KEY)');
    for(const name of readdirSync('drizzle').filter(x=>x.endsWith('.sql')).sort()){
      if(db.prepare('SELECT name FROM local_migrations WHERE name=?').get(name))continue;
      db.exec('BEGIN');try{db.exec(readFileSync('drizzle/'+name,'utf8'));db.prepare('INSERT INTO local_migrations VALUES (?)').run(name);db.exec('COMMIT');}catch(error){db.exec('ROLLBACK');throw error;}
    }
    const DB={prepare(sql){return {bind(...args){return {async first(){return db.prepare(sql).get(...args)||null;}};}};}};
    server.httpServer?.once('close',()=>db.close());
    server.middlewares.use('/api/state',async(req,res)=>{
      try{
        const origin='http://'+req.headers.host;
        const headers=new Headers();for(const [key,value]of Object.entries(req.headers))if(value)headers.set(key,Array.isArray(value)?value.join(','):value);
        // This identity exists only in the development server, never in the production Worker.
        headers.set('oai-authenticated-user-id','local-development');
        const request=new Request(origin+'/api/state',{method:req.method,headers,...(['GET','HEAD'].includes(req.method)?{}:{body:Readable.toWeb(req),duplex:'half'})});
        const response=await handleState(request,{DB});res.statusCode=response.status;response.headers.forEach((v,k)=>res.setHeader(k,v));res.end(await response.text());
      }catch{res.statusCode=500;res.end(JSON.stringify({error:'Ошибка локального хранилища'}));}
    });
  }};
}
