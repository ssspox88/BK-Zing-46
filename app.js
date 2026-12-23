'use strict';
const http = require('node:http');
require('axios').defaults.timeout = 11000;
const { ZingMp3 } = require('mp3-api');
const VERSION = 'BK Zing 4.5.3';
const idOK = x => typeof x === 'string' && /^[A-Za-z0-9_-]{4,32}$/.test(x);
const safeText = x => Array.from(String(x || '').replace(/[\x00-\x1f|]/g, ' ').trim()).slice(0,60).join('');
const safeMessage = x => {
  if (typeof x !== 'string') return '';
  // Keep diagnostic responses free of upstream URLs, keys and tokens.
  return x.replace(/https?:\/\/\S+/gi, '[URL]').replace(/[a-z0-9_-]{24,}/gi, '[redacted]').replace(/[\x00-\x1f\x7f]/g,' ').slice(0,160);
};
function streamLink(s) {
  try {
    const u = new URL(s);
    return u.protocol === 'https:' && !u.port && !u.username && !u.password &&
      /(^|\.)(zmdcdn\.me|zdn\.vn|zingmp3\.vn|zmdcdn\.com)$/.test(u.hostname) &&
      u.href.length < 1900 ? u.href : null;
  } catch { return null; }
}
// The pinned library keeps the request timestamp on an exported singleton.
// Clone it per request, so parallel requests don't mutate one another's timestamp.
// This does not change its keys, account, source region or access permissions.
function freshClient() {
  return Object.assign(Object.create(Object.getPrototypeOf(ZingMp3)),
    ZingMp3, {CTIME: String(Math.floor(Date.now()/1000))});
}
function withDeadline(call, timeout=24000) {
  let timer;
  return Promise.race([
    Promise.resolve().then(call),
    new Promise((_,reject) => { timer=setTimeout(() => reject(new Error('deadline')),timeout); })
  ]).finally(() => clearTimeout(timer));
}
function results(r) {
  if (r?.err !== 0 || !r.data) return null;
  const list = r.data.songs || r.data.items?.find?.(s => s.sectionType === 'song')?.items || [];
  if (!Array.isArray(list)) return [];
  return list.filter(s => s && idOK(s.encodeId) && s.streamingStatus===1 && !s.isVip && !s.isPrivate && !s.isBlocked && s.title).slice(0,12);
}
function streamResult(r) {
  const raw = r?.data?.['128'];
  const link = r?.err===0 ? streamLink(raw) : null;
  const sourceCode = typeof r?.err==='number' ? r.err : null;
  const detail = link ? 'ok' :
    sourceCode !== 0 ? 'source_rejected' :
    typeof raw !== 'string' || !raw ? 'no_128_stream' :
    /^https?:\/\//i.test(raw) ? 'unsupported_stream_url' : 'no_free_stream';
  return {link, sourceCode, detail, message:safeMessage(r?.msg)};
}
function create(z) {
  const client = () => z || freshClient();
  const allowed = new Map();
  let active=0, requests=0, epoch=Date.now();
  return http.createServer(async (req,res) => {
    const reply = (status,body,type='text/plain; charset=utf-8') => {
      if (res.destroyed) return;
      res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
      res.end(body);
    };
    const json = (status,obj) => reply(status,JSON.stringify(obj,null,2),'application/json; charset=utf-8');
    if(req.method!=='GET')return reply(405,'GET only');
    let url;
    try { url=new URL(req.url,'http://localhost'); } catch { return reply(400,'Invalid URL'); }
    if(['/', '/health'].includes(url.pathname))return reply(200,VERSION+' online; /check?q=Song');
    if(Date.now()-epoch>60000){requests=0;epoch=Date.now();}
    if(++requests>60||active>=4)return reply(429,'Busy');
    active++;
    try {
      if(url.pathname==='/search'||url.pathname==='/check') {
        const q=(url.searchParams.get('q')||'').trim();
        if(!q||q.length>100)return reply(400,'Invalid query');
        const result=await withDeadline(() => client().search(q));
        const list=results(result);
        if(!list) {
          if(url.pathname==='/check')return json(502,{version:VERSION,stage:'search',source_code:typeof result?.err==='number'?result.err:null,message:safeMessage(result?.msg)});
          return reply(502,'Source unavailable');
        }
        if(url.pathname==='/check') {
          if(!list.length)return json(200,{version:VERSION,stage:'search',detail:'no_eligible_results'});
          const first=list[0];
          let checked;
          try { checked=streamResult(await withDeadline(() => client().getSong(first.encodeId))); }
          catch {return json(502,{version:VERSION,stage:'stream',title:safeText(first.title),artist:safeText(first.artistsNames),detail:'source_timeout_or_network_error'});}
          return json(200,{version:VERSION,stage:'stream',title:safeText(first.title),artist:safeText(first.artistsNames),
            source_code:checked.sourceCode,message:checked.message,detail:checked.detail,has_free_https_link:Boolean(checked.link)});
        }
        const rows=[];
        for(const s of list) {
          allowed.set(s.encodeId,Date.now()+6*3600000);
          rows.push(s.encodeId+'|'+safeText(s.title)+' - '+safeText(s.artistsNames));
        }
        while(allowed.size>1000)allowed.delete(allowed.keys().next().value);
        return reply(200,rows.join('\n'));
      }
      if(url.pathname==='/link') {
        const id=url.searchParams.get('id');
        if(!idOK(id)||!(allowed.get(id)>Date.now()))return reply(403,'Search again');
        const checked=streamResult(await withDeadline(() => client().getSong(id)));
        if(checked.link)return reply(200,checked.link);
        // Preserve the existing firmware protocol, but log only the reason and code,
        // never signed links, user searches, cookies or API credentials.
        if(!z)console.info('[BK] stream unavailable: '+checked.detail+'; source_code='+String(checked.sourceCode));
        return reply(403,'No free HTTPS stream');
      }
      return reply(404,'Not found');
    } catch {
      if(url.pathname==='/check')return json(502,{version:VERSION,detail:'source_timeout_or_network_error'});
      return reply(502,'Source unavailable');
    } finally { active--; }
  });
}
module.exports={create};
if(require.main===module) {
  // The underlying library may print whole upstream requests on error.
  console.error=console.log=console.warn=()=>{};
  create().listen(Number(process.env.PORT||5555),'0.0.0.0');
}
