import test from 'node:test'
import assert from 'node:assert/strict'
import { loadPage } from '../src/marketing/content-loader.mjs'
import { metadataFor, serialize } from '../src/content/metadata.js'
import { readFile } from 'node:fs/promises'
const catalog = JSON.parse(await readFile(new URL('./fixtures/editorial-catalog.json', import.meta.url)))
const response = data => ({ok:true,status:200,json:async()=>data})
const unavailable = async () => {throw Error('offline')}
test('collection pagination and published detail use separate endpoints', async () => {
  const calls = []
  const request = async url => {
    calls.push(url)
    return response({ items: [{ slug: 'example', title: 'Example' }], total: 13 })
  }
  const page = await loadPage('/blog?page=2', request)
  assert.equal(page.status, 200)
  assert.equal(page.seed.lists['blog:2:12'].items[0].title, 'Example')
  assert.match(calls[0], /page=2&page_size=12$/)
  const missing = await loadPage('/blog/removed', async () => ({ ok: false, status: 404 }))
  assert.equal(missing.status, 404)
  assert.equal(missing.seed.item, null)
  const failure = await loadPage('/blog/available-later', unavailable)
  assert.equal(failure.status, 503)
  assert.ok(failure.seed.error)
})

test('old slugs are permanent redirects and invalid previews are not indexed', async () => {
  const redirected = await loadPage('/blog/old-name', async () => response({ redirect: 'new-name' }))
  assert.equal(redirected.status, 308)
  assert.equal(redirected.seed.redirect, '/blog/new-name')
  const preview = await loadPage('/preview/invalid-token', async () => ({ status: 404, ok: false }))
  assert.equal(preview.status, 404)
  assert.equal(preview.seed.previewError, true)
  assert.equal(metadataFor('/preview/invalid-token', preview.seed, 404).robots, 'noindex, nofollow')
})

test('all 78 existing articles preserve canonical URLs and structured metadata', () => {
 const prefixes={blog:'blog',compare:'compare',skill:'skills',agent:'for',alternatives:'alternatives',industry:'industry',voice:'voice'}
 assert.equal(catalog.length,78)
 for (const {kind,data} of catalog) {
  const path=`/${prefixes[kind]}/${data.slug}`
  const meta=metadataFor(path,{kind,item:data,lists:{}})
  assert.equal(meta.canonical,`https://gathos.com${path}`)
  assert.ok(meta.schemas.length,path)
  assert.match(meta.robots,/^index/)
 }
 assert.equal(serialize({text:'</script>'}).includes('<'),false)
})
