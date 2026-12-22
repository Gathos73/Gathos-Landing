// Local-only checkout verification. This server never contacts Dodo or production.
import http from 'node:http'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

export const CHECKOUTS = Object.fromEntries(['confirmed','trial_active','pending','failed','inactive','missing'].map((state,index)=>[state,`00000000-0000-4000-8000-${String(index+1).padStart(12,'0')}`]))
export const COOKIE = 'checkout_fixture_gathos_session=fixture-only'
const root = fileURLToPath(new URL('../../',import.meta.url))
async function listen(server) {
  server.listen(0,'127.0.0.1'); await once(server,'listening')
  return `http://127.0.0.1:${server.address().port}`
}
export async function startCheckoutFixture() {
  let checkoutCreates=0
  const polls = new Map()
  const backend=http.createServer(async(req,res)=>{
    const url=new URL(req.url,'http://fixture')
    const signedIn=req.headers.cookie?.split(';').some(value=>value.trim()===COOKIE)
    const send=(value,status=200)=>{res.writeHead(status,{'content-type':'application/json','cache-control':'no-store'});res.end(JSON.stringify(value))}
    if(url.pathname==='/__fixture/stats')return send({checkoutCreates,polls:Object.fromEntries(polls)})
    if(url.pathname==='/api/dashboard-auth/login' && req.method==='POST'){
      let body='';for await(const part of req)body+=part
      const data=JSON.parse(body||'{}')
      if(data.email!=='checkout@example.test'||data.password!=='fixture-only-password')return send({error:'Invalid fixture credentials.'},401)
      res.setHeader('set-cookie',COOKIE+'; Path=/; HttpOnly; SameSite=Lax')
      return send({ok:true})
    }
    if(['/api/auth/me','/api/auth/identity'].includes(url.pathname))return signedIn?send({user:{userId:'checkout-fixture-user',email:'checkout@example.test',name:'Checkout fixture',plan:'starter',access_active:false,product_codes:[]}}):send({user:null},401)
    if(url.pathname==='/api/plans')return send({plans:[],window_seconds:14400})
    if(!signedIn)return send({error:'Not authenticated.'},401)
    if(url.pathname==='/api/auth/checkout'&&req.method==='POST'){
      checkoutCreates+=1;return send({completed:true,checkout_id:CHECKOUTS.confirmed})
    }
    if(url.pathname.startsWith('/api/auth/checkout/')){
      const id=url.pathname.split('/').at(-1)
      const state=Object.keys(CHECKOUTS).find(key=>CHECKOUTS[key]===id)
      if(!state||state==='missing')return send({error:'Checkout not found.'},404)
      const count=(polls.get(id)||0)+1;polls.set(id,count)
      return send({status:state==='pending'&&count>1?'confirmed':state,plan_name:'Checkout test',trial_ends_at:state==='trial_active'?new Date(Date.now()+7*86400000).toISOString():null})
    }
    return send({error:'Unknown fixture route.'},404)
  })
  const backendOrigin=await listen(backend)
  const reservation=http.createServer();const origin=await listen(reservation)
  await new Promise(resolve=>reservation.close(resolve))
  let logs=''
  const child=spawn(process.execPath,[path.join(root,'node_modules/next/dist/bin/next'),'start','--hostname','127.0.0.1','--port',new URL(origin).port],{
    cwd:root,env:{...process.env,BACKEND_URL:backendOrigin,CONTENT_API_URL:backendOrigin,APP_ORIGIN:origin,SESSION_SECRET:'',COOKIE_PREFIX:'checkout_fixture_',VERCEL_ENV:'preview',NEXT_TELEMETRY_DISABLED:'1'},stdio:['ignore','pipe','pipe'],
  })
  child.stdout.on('data',value=>logs+=value);child.stderr.on('data',value=>logs+=value)
  const close=async()=>{child.kill('SIGTERM');backend.closeAllConnections();await new Promise(resolve=>backend.close(resolve))}
  for(let attempt=0;attempt<150;attempt++){
    if(child.exitCode!==null){await close();throw Error(logs)}
    try{await fetch(origin+'/dashboard/login');return {origin,backendOrigin,close}}
    catch{await new Promise(resolve=>setTimeout(resolve,100))}
  }
  await close();throw Error('Checkout fixture failed to start. '+logs)
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const fixture=await startCheckoutFixture()
  console.log(JSON.stringify({origin:fixture.origin,backendOrigin:fixture.backendOrigin,checkouts:CHECKOUTS}))
  for(const signal of ['SIGINT','SIGTERM'])process.on(signal,async()=>{await fixture.close();process.exit(0)})
}
