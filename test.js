const {create}=require('./app');
const assert=require('node:assert/strict');
let link='https://a.zmdcdn.me/free.mp3';
const s=create({search:async()=>({err:0,data:{songs:[{title:"Nơi này có anh",encodeId:'DEMO1234',artistsNames:'Sơn Tùng M-TP',streamingStatus:1},{title:'paid',encodeId:'PAID123',streamingStatus:2}]}}),getSong:async()=>({err:0,data:{128:link}})});
s.listen(0,'127.0.0.1',async()=>{
 const get=path=>fetch('http://127.0.0.1:'+s.address().port+path);
 try{
 assert.equal((await get('/link?id=DEMO1234')).status,403);
 assert.equal(await (await get('/search?q=nhac')).text(),'DEMO1234|Nơi này có anh - Sơn Tùng M-TP');
 assert.equal((await get('/link?id=PAID123')).status,403);
 assert.equal(await (await get('/link?id=DEMO1234')).text(),link);
 for(link of ['VIP','http://a.zmdcdn.me/song','https://other.example/a'])assert.equal((await get('/link?id=DEMO1234')).status,403);
 console.log('PASS');
 }finally{s.close()}
});
