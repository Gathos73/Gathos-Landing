import assert from 'node:assert/strict'
import test from 'node:test'
import { startCheckoutFixture, CHECKOUTS, COOKIE } from './helpers/checkout-fixture.mjs'

test('checkout returns preserve identity, cancellation and ownership in the built application', {timeout:60000}, async t=>{
  const fixture=await startCheckoutFixture();t.after(fixture.close)
  const get=(path,signedIn=false)=>fetch(fixture.origin+path,{redirect:'manual',headers:signedIn?{cookie:COOKIE}:{}})
  const profile=await get('/dashboard/profile',true)
  assert.equal(profile.status,200)
  const profileHtml=await profile.text()
  const docsLinks=profileHtml.match(/<a\b[^>]*href="\/docs"[^>]*>/g)||[]
  assert.ok(docsLinks.length>=3,'sidebar, topbar, and profile documentation links are public')
  for(const link of docsLinks){assert.match(link,/target="_blank"/);assert.match(link,/rel="noopener noreferrer"/)}
  assert.doesNotMatch(profileHtml,/href="\/dashboard\/resources"/)
  let result=await get('/dashboard/checkout?plan=starter&priority=1&cancelled=1')
  assert.equal(result.status,307)
  assert.equal(result.headers.get('location'),'/dashboard/login?plan=starter&priority=1&cancelled=1')
  result=await get('/dashboard/login?plan=starter&priority=1&cancelled=1',true)
  assert.equal(result.status,307)
  assert.equal(result.headers.get('location'),'/dashboard/checkout?plan=starter&priority=1&cancelled=1')
  result=await get('/dashboard/checkout?plan=starter&cancelled=1',true)
  assert.equal(result.status,200);assert.match(await result.text(),/Payment wasn.t completed/)
  result=await get('/dashboard/checkout/success?checkout='+CHECKOUTS.confirmed)
  assert.equal(result.status,307)
  assert.equal(result.headers.get('location'),'/dashboard/login?checkout='+CHECKOUTS.confirmed)
  result=await get('/dashboard/login?checkout='+CHECKOUTS.confirmed,true)
  assert.equal(result.headers.get('location'),'/dashboard/checkout/success?checkout='+CHECKOUTS.confirmed)
  result=await get('/dashboard/checkout/success?checkout=invalid',true)
  assert.equal(result.status,307);assert.equal(result.headers.get('location'),'/dashboard/subscription')
  for(const [state,id] of Object.entries(CHECKOUTS)){
    result=await get('/dashboard/api/auth/checkout/'+id,true)
    assert.equal(result.status,state==='missing'?404:200)
    assert.match(result.headers.get('cache-control'),/no-store/)
    if(state!=='missing')assert.equal((await result.json()).status,state)
  }
  result=await get('/dashboard/api/auth/checkout/'+CHECKOUTS.confirmed)
  assert.equal(result.status,401)
  result=await get('/dashboard/checkout/success?checkout='+CHECKOUTS.confirmed,true)
  assert.equal(result.status,200);assert.match(await result.text(),/Confirming your subscription/)
  const stats=await (await fetch(fixture.backendOrigin+'/__fixture/stats')).json()
  assert.equal(stats.checkoutCreates,0)
})
