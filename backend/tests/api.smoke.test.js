const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../server');
let server, base;
test.before(async()=>{server=app.listen(0);await new Promise(r=>server.once('listening',r));base=`http://127.0.0.1:${server.address().port}`;});
test.after(async()=>{if(server)await new Promise((r,j)=>server.close(e=>e?j(e):r()));});
test('frontend entrypoint serves the application',async()=>{
 const r=await fetch(base+'/');const html=await r.text();assert.equal(r.status,200);assert.match(html,/SIGUDANG|<html/i);
});
test('API root endpoint is available without database access',async()=>{
 const r=await fetch(base+'/api');const b=await r.json();assert.equal(r.status,200);assert.equal(b.success,true);
});
test('protected routes reject requests without token',async()=>{
 for(const p of ['/api/barang','/api/suppliers','/api/transaksi','/api/audit-log','/api/users','/api/auth/logout']){
  const r=await fetch(base+p);assert.equal(r.status,401,p);
 }
});
test('user creation and restore endpoints are mounted and protected',async()=>{
 const requests=[
  ['/api/users',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({})}],
  ['/api/users/1/activate',{method:'PATCH'}],
  ['/api/barang/BRG-1/activate',{method:'PATCH'}],
  ['/api/suppliers/1/activate',{method:'PATCH'}]
 ];
 for(const [path,options] of requests){const r=await fetch(base+path,options);assert.equal(r.status,401,path);}
});
test('unknown route returns 404',async()=>{const r=await fetch(base+'/missing');assert.equal(r.status,404);});
test('empty login is rejected by validation',async()=>{
 const r=await fetch(base+'/api/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username:'',password:''})});
 assert.equal(r.status,400);
});
