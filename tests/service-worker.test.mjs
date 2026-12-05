import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { runInNewContext } from 'node:vm'
import test from 'node:test'
test('legacy service worker retires itself and removes only its own caches', async () => {
 const handlers={}, removed=[]; let unregistered=false,claimed=false,activation
 const source=await readFile(new URL('../public/sw.js',import.meta.url),'utf8')
 runInNewContext(source,{self:{addEventListener:(key,fn)=>handlers[key]=fn,skipWaiting:()=>{},clients:{claim:async()=>{claimed=true}},registration:{unregister:async()=>{unregistered=true}}},caches:{keys:async()=>['gathos-landing-v1','unrelated'],delete:async key=>removed.push(key)}})
 assert.equal(handlers.fetch,undefined)
 handlers.activate({waitUntil:promise=>activation=promise}); await activation
 assert.deepEqual(removed,['gathos-landing-v1']);assert.ok(unregistered);assert.ok(claimed)
})
