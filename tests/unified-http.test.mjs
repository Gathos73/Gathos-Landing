import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
const catalog=JSON.parse(await readFile(new URL('./fixtures/editorial-catalog.json',import.meta.url)))
const prefixes={blog:'blog',compare:'compare',skill:'skills',agent:'for',alternatives:'alternatives',industry:'industry',voice:'voice'}
async function listen(server) {server.listen(0,'127.0.0.1');await once(server,'listening');return `http://127.0.0.1:${server.address().port}`}

test('single production build preserves marketing SEO and isolated dashboard and affiliate routes', {timeout:120000}, async t=>{
 let offline=false
 const backend=http.createServer((req,res)=>{
  const u=new URL(req.url,'http://backend');const parts=u.pathname.split('/').filter(Boolean)
  res.setHeader('Content-Type','application/json')
  if(offline){res.writeHead(503);res.end('{}');return}
  let data
  if(u.pathname==='/sitemap.xml'){res.setHeader('Content-Type','application/xml');res.end('<urlset><url><loc>https://gathos.com/blog</loc></url></urlset>');return}
  if(u.pathname==='/api/content/preview') data={kind:'blog',item:catalog.find(x=>x.kind==='blog').data}
  else if(parts[0]==='api'&&parts[1]==='content'&&parts.length===4){
   if(parts[2]==='skill'&&parts[3]==='without-workflow'){
    const {workflowSteps,...published}=catalog.find(x=>x.kind==='skill').data
    data={item:{...published,slug:'without-workflow'}}
   }
   else if(parts[3]==='old-slug')data={redirect:'new-slug'}
   else {const row=catalog.find(x=>x.kind===parts[2]&&x.data.slug===parts[3]);if(row)data={item:row.data};else res.statusCode=404}
  }else if(u.pathname==='/api/content'){
   const all=catalog.filter(x=>x.kind===u.searchParams.get('kind')).map(x=>x.data),size=Number(u.searchParams.get('page_size')||12),page=Number(u.searchParams.get('page')||1)
   data={items:all.slice((page-1)*size,page*size),total:all.length}
  }else if(u.pathname==='/api/plans'){
   assert.equal(req.headers.cookie,undefined);data={plans:[],window_seconds:14400}
  }else if(u.pathname==='/api/dashboard-auth/login'){
   assert.equal(req.headers.origin,'https://gathos.com')
   res.setHeader('Set-Cookie',['session=fixture; Path=/; HttpOnly; SameSite=Lax','secondary=fixture; Path=/; HttpOnly']);data={ok:true}
  }else if(u.pathname==='/api/auth/identity' && req.headers.cookie==='gathos_session=analytics-identity-fixture') {
   data={user:{userId:'fixture-analytics-user',email:'private-fixture@example.com',name:'Private fixture',plan:'free_preview'}}
  }else if(['/api/affiliate/auth/me','/api/auth/me','/api/auth/identity','/api/auth/dashboard'].includes(u.pathname)){res.statusCode=401;data={error:'unauthorized'}}
  else data={items:[],plans:[]}
  res.end(JSON.stringify(data||{}))
 })
 const upstream=await listen(backend)
 const portServer=http.createServer();const temporary=await listen(portServer);const port=new URL(temporary).port;await new Promise(r=>portServer.close(r))
 let output=''
 const child=spawn(process.execPath,['node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port',port],{cwd:process.cwd(),env:{...process.env,BACKEND_URL:upstream,CONTENT_API_URL:upstream,APP_ORIGIN:temporary,SESSION_SECRET:'fixture-only-test-secret',VERCEL_ENV:'preview',NEXT_TELEMETRY_DISABLED:'1'},stdio:['ignore','pipe','pipe']})
 child.stdout.on('data',x=>output+=x);child.stderr.on('data',x=>output+=x)
 t.after(async()=>{child.kill('SIGTERM');backend.closeAllConnections();await new Promise(r=>backend.close(r))})
 for(let i=0;i<100;i++){if(child.exitCode!==null)assert.fail(output);try{await fetch(temporary);break}catch{await new Promise(r=>setTimeout(r,100))}}
 const request=(path,options={})=>fetch(temporary+path,{redirect:'manual',...options})
 for (const [path, title] of [['/docs', 'API documentation'], ['/docs/skills', 'Agent skills'], ['/docs/mcp', 'MCP server documentation']]) {
  const response = await request(path)
  assert.equal(response.status, 200, path)
  const html = await response.text()
  assert.ok(html.includes(title), path)
  if (path === '/docs/mcp') {
   assert.match(html, /MCP accepts OAuth access tokens only/)
   assert.doesNotMatch(html, /YOUR_GATHOS_API_KEY|API-key quickstart/)
  }
  assert.ok(html.includes(`href="https://gathos.com${path}"`), path)
  assert.doesNotMatch(html, /Search workspace|Loading partner workspace/)
 }
 for (const [path, destination] of [['/dashboard/docs','/docs'], ['/dashboard/documentation','/docs'], ['/dashboard/resources','/docs'], ['/dashboard/resources?tab=skills','/docs/skills'], ['/dashboard/skills','/docs/skills']]) {
  const response = await request(path)
  assert.equal(response.status, 308, path)
  assert.equal(response.headers.get('location'), destination, path)
 }
 const consent = await request('/api/analytics/consent', { headers: { 'x-vercel-ip-country': 'IN', 'cookie': 'gathos_session=not-needed' } })
 assert.equal(consent.status, 200)
 assert.match(consent.headers.get('cache-control'), /private.*no-store/)
 assert.equal(consent.headers.get('set-cookie'), null)
 assert.deepEqual(await consent.json(), { requires_consent: true }) // Untrusted spoofed geo headers are ignored outside Vercel.
 let r=await request('/api/public/plans',{headers:{cookie:'gathos_session=must-not-reach-public-pricing'}});assert.equal(r.status,200);assert.equal((await r.json()).window_seconds,14400);assert.match(r.headers.get('cache-control'),/no-store/);assert.equal(r.headers.get('set-cookie'),null)
 assert.equal(r.headers.get('vercel-cdn-cache-control'),'public, s-maxage=15')
 offline=true
 r=await request('/api/public/plans')
 assert.equal(r.status,503)
 assert.equal(r.headers.get('vercel-cdn-cache-control'),null)
 assert.match(r.headers.get('cache-control'),/no-store/)
 offline=false
 r=await request('/');assert.equal(r.status,200,output);const homepage=await r.text();assert.match(homepage,/<h1[ >]/);assert.match(homepage,/id="mcp"/);assert.match(homepage,/simulated responses/);assert.match(homepage,/href="\/docs\/mcp"/)
 const knownVisitor=await request('/',{headers:{cookie:'gathos_session=analytics-identity-fixture'}})
 assert.equal(knownVisitor.status,200)
 assert.match(knownVisitor.headers.get('cache-control'),/private.*no-store/)
 const knownHtml=await knownVisitor.text()
 const knownProps=JSON.parse(knownHtml.match(/<script id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/s)[1]).props.pageProps
 assert.equal(knownProps.analyticsUserId,'fixture-analytics-user')
 assert.deepEqual(knownProps.analyticsProfile,{name:'Private fixture',email:'private-fixture@example.com'})
 const guestVisitor=await request('/')
 const guestHtml=await guestVisitor.text()
 const guestProps=JSON.parse(guestHtml.match(/<script id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/s)[1]).props.pageProps
 assert.equal(guestProps.analyticsUserId,null)
 assert.equal(guestProps.analyticsProfile,null)
 assert.doesNotMatch(guestHtml,/private-fixture@example.com|Private fixture/)
 for(const {kind,data} of catalog){
  const path=`/${prefixes[kind]}/${data.slug}`;r=await request(path);const html=await r.text()
  assert.equal(r.status,200,path+' '+html.slice(0,100));assert.match(html,/<h1[ >]/,path); if(kind==='blog')assert.match(html,/<article[ >]/,path)
  assert.ok(html.includes(`href="https://gathos.com${path}"`),path)
  assert.equal((html.match(/rel="canonical"/g)||[]).length,1,path)
  assert.ok(html.includes('application/ld+json'),path)
  assert.ok(!html.includes('Content is temporarily unavailable'),path)
 }
 r=await request('/blog?page=2&utm_source=test');assert.equal(r.status,200);assert.match(await r.text(),/href="https:\/\/gathos.com\/blog\?page=2"/)
 r=await request('/missing-page');assert.equal(r.status,404);assert.match(r.headers.get('x-robots-tag'),/noindex/)
 r=await request('/skills/without-workflow');assert.equal(r.status,200)
 const skillHtml=await r.text();assert.match(skillHtml,/<h1[ >]/);assert.match(skillHtml,/application\/ld\+json/);assert.doesNotMatch(skillHtml,/The 4-step workflow/)
 r=await request('/blog/old-slug');assert.equal(r.status,308);assert.equal(r.headers.get('location'),'/blog/new-slug')
 r=await request('/preview/fixture');assert.equal(r.status,200);assert.match(r.headers.get('cache-control'),/no-store/);assert.match(await r.text(),/Draft preview/)
 offline=true;r=await request('/blog/temporarily-offline');assert.equal(r.status,503);assert.equal(r.headers.get('retry-after'),'60');offline=false
 r=await request('/sitemap.xml');assert.equal(r.status,200)
 const sitemap=await r.text();assert.match(sitemap,/<urlset>/)
 assert.match(sitemap,/<loc>https:\/\/gathos.com\/docs<\/loc>/)
 assert.match(sitemap,/<loc>https:\/\/gathos.com\/docs\/skills<\/loc>/)
 assert.match(sitemap,/<loc>https:\/\/gathos.com\/docs\/mcp<\/loc>/)
 r=await request('/dashboard/login');assert.equal(r.status,200);let html=await r.text();assert.match(html,/Sign in|Welcome back/);assert.match(r.headers.get('x-robots-tag'),/noindex/)
 const chunks=[...html.matchAll(/src="([^\"]+\/_next\/[^\"]+|\/_next\/[^\"]+)"/g)].map(x=>x[1]);assert.ok(chunks.length)
 r=await request(chunks[0]);assert.equal(r.status,200)
 r=await request('/dashboard/mcp/connect?request='+'a'.repeat(43));assert.equal(r.status,200);assert.match(await r.text(),/Connect your creative tools/);assert.equal(r.headers.get('referrer-policy'),'no-referrer')
 r=await request('/dashboard/mcp/connect?request=bad');assert.equal(r.status,200);assert.match(await r.text(),/connection request is invalid/)
 r=await request('/dashboard/connections');assert.equal(r.status,307);assert.equal(r.headers.get('location'),'/dashboard/login')
 r=await request('/dashboard');assert.equal(r.status,307);assert.equal(r.headers.get('location'),'/dashboard/login')
 r=await request('/dashboard/api/auth/me');assert.equal(r.status,401);assert.match(r.headers.get('cache-control'),/no-store/)
 r=await request('/affiliate');assert.equal(r.status,200);html=await r.text();assert.ok(html.includes('Affiliate Dashboard'))
 r=await request('/affiliate/api/affiliate/auth/me');assert.equal(r.status,401)
 r=await request('/affiliate/api/affiliate/session/login',{method:'POST',headers:{origin:'https://evil.example','content-type':'application/json'},body:'{}'});assert.equal(r.status,403)
 r=await request('/affiliate/api/affiliate/session/login',{method:'POST',headers:{origin:temporary,'content-type':'application/json'},body:'{}'});assert.equal(r.status,200);assert.equal(r.headers.getSetCookie().length,2)
 r=await request('/affiliate/api/affiliate/not-allowed');assert.equal(r.status,404)
 const query=new URLSearchParams({callback_url:'gathos://auth/callback',state:'0123456789abcdef0123456789abcdef',source:'desktop-mac'})
 r=await request(`/desktop-login?${query}`);assert.equal(r.status,307);assert.equal(new URL(r.headers.get('location')).pathname,'/dashboard/desktop-login');assert.match(r.headers.get('cache-control'),/no-store/)
 for (const app of ['dashboard','affiliate']) {
  for (const host of [`${app}.gathos.com`,`${app}.gathos.live`,`gathos-${app}.vercel.app`]) {
   for (const prefix of ['',`/${app}`]) {
    r=await new Promise((resolve,reject)=>{const req=http.get(`${temporary}${prefix}/login?source=legacy&ref=partner`,{headers:{host}},res=>{res.resume();resolve({status:res.statusCode,location:res.headers.location})});req.on('error',reject)})
    assert.equal(r.status,308,host);assert.equal(r.location,`https://gathos.com/${app}/login?source=legacy&ref=partner`,host)
   }
  }
 }
 r=await request('/signup?plan=pro');assert.equal(r.status,308);assert.equal(new URL(r.headers.get('location')).pathname,'/dashboard/login')
})
