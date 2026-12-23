'use strict';
const http=require('node:http');
require('axios').defaults.timeout=11000;
const {ZingMp3}=require('mp3-api');
const idOK=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{4,32}$/.test(x);
const safeText=x=>Array.from(String(x||'').replace(/[\x00-\x1f|]/g,' ').trim()).slice(0,60).join('');
function streamLink(s){
 try{
 const u=new URL(s);
 return u.protocol==='https:'&&!u.port&&!u.username&&!u.password&&/(^|\.)(zmdcdn\.me|zdn\.vn|zingmp3\.vn|zmdcdn\.com)$/.test(u.hostname)&&u.href.length<1900?u.href:null;
 }catch{return null}
}
function create(z=ZingMp3){
 const allowed=new Map();
 let active=0, requests=0,epoch=Date.now();
 return http.createServer(async(req,res)=>{
 const reply=(status,text)=>{res.writeHead(status,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'});res.end(text)};
 if(req.method!=='GET')return reply(405,'GET only');
 let url;
 try{url=new URL(req.url,'http://localhost')}catch{return reply(400,'Invalid URL')}
 if(['/', '/health'].includes(url.pathname))return reply(200,'BK 4.5 online. Zing not tested.');
 if(Date.now()-epoch>60000){requests=0;epoch=Date.now()}
 if(++requests>60||active>=4)return reply(429,'Busy');
 active++;
 let timer;
 const limited=p=>Promise.race([p,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('timeout')),24000)})]);
 try{
 if(url.pathname==='/search'){
 const q=(url.searchParams.get('q')||'').trim();
 if(!q||q.length>100)return reply(400,'Invalid query');
 const result=await limited(z.search(q));
 if(result?.err!==0||!result.data)return reply(502,'Source unavailable');
 const list=result.data.songs||result.data.items?.find?.(s=>s.sectionType==='song')?.items||[];
 const rows=[];
 for(const s of list){
 if(!idOK(s.encodeId)||s.streamingStatus!==1||s.isVip||s.isPrivate||s.isBlocked||!s.title)continue;
 allowed.set(s.encodeId,Date.now()+6*3600000);
 rows.push(s.encodeId+'|'+safeText(s.title)+' - '+safeText(s.artistsNames));
 if(rows.length===12)break;
 }
 while(allowed.size>1000)allowed.delete(allowed.keys().next().value);
 return reply(200,rows.join('\n'));
 }
 if(url.pathname==='/link'){
 const id=url.searchParams.get('id');
 if(!idOK(id)||!(allowed.get(id)>Date.now()))return reply(403,'Search again');
 const result=await limited(z.getSong(id));
 const link=result?.err===0&&streamLink(result.data?.['128']);
 return link?reply(200,link):reply(403,'No free HTTPS stream');
 }
 return reply(404,'Not found');
 }catch{return reply(502,'Source unavailable')}
 finally{clearTimeout(timer);active--}
 });
}
module.exports={create};
if(require.main===module){
 // Do not expose upstream request details in the hosting logs.
 console.error=console.log=console.warn=()=>{};
 create().listen(Number(process.env.PORT||5555),'0.0.0.0');
}
