import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import {
  all,
  total,
  topics,
  byId,
  ordered,
  kinds,
  names,
  bins,
  driveInfo,
  path,
  matchPath,
  nPairs,
  sample,
} from './model.mjs'

const read = (path) => readFileSync('public' + path, 'utf8')
const host = 'https://acgpan.github.io'
const locations = [...read('/sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => {
  assert.ok(url.startsWith(host + '/'))
  return url.slice(host.length)
})
const routes = new Set(locations)
test('Snapshot is numeric, typed and reconciles with the six directory categories', () => {
  assert.equal(total, 14035)
  assert.equal(all.sized, 8791)
  assert.equal(all.multi, 5091)
  assert.equal(ordered.length, 16)
  assert.equal(Object.keys(kinds).length, 6)
  const panTotals = Object.fromEntries(ordered.map((k) => [k, 0]))
  for (let { period, bin, pans, kind, keys, n } of sample) {
    assert.match(period, /^202[3-6]Q[1-4]$/)
    assert.ok(
      kinds[kind] && Number.isInteger(n) && n > 0 && Number.isInteger(bin) && bin >= -1 && bin < bins.length,
    )
    assert.ok(pans.length && pans.length === new Set(pans).size)
    for (let d of pans) {
      assert.ok(ordered.includes(d))
      panTotals[d] += n
    }
    for (let k of keys) assert.ok(Object.hasOwn(names, k) && /^(?:[a-z]+|r18|mp3)$/.test(k))
  }
  assert.equal(panTotals.baidu, 9948)
  assert.equal(panTotals.quark, 2880)
  assert.equal(panTotals.xunlei, 3026)
  assert.equal(panTotals.mypikpak, 3406)
  assert.equal(Object.values(kinds).length, Object.keys(kinds).filter((k) => byId.has(k)).length)
  for (let id of ordered) assert.equal(driveInfo[id].n, panTotals[id])
})
test('Recount all intersections, independent contributions and rendered breakdowns', () => {
  const groups = new Set(),
    results = new Set()
  for (let t of topics) {
    assert.ok(t.n >= 40 && t.keys.length <= 3)
    assert.equal(new Set(t.keys.map((k) => names[k][0])).size, t.keys.length)
    const rows = sample.filter((r) => t.keys.every((k) => r.flags.includes(k)))
    let key = rows.map((r) => r.id).join(',')
    assert.ok(!groups.has(key))
    groups.add(key)
    assert.equal(
      t.n,
      rows.reduce((s, r) => s + r.n, 0),
    )
    assert.ok(routes.has(path(t)))
    for (let p of t.pairs) {
      const { a, b, union, left, right, both } = p
      assert.ok(ordered.indexOf(a) < ordered.indexOf(b))
      assert.ok(left >= 5 && right >= 5 && Math.min(left, right) + both >= 10)
      const selected = rows.filter((r) => [a, b].some((k) => r.pans.includes(k)))
      const ids = [a, b, ...selected.map((r) => r.id)].join(',')
      assert.ok(!results.has(ids))
      results.add(ids)
      assert.equal(
        union,
        selected.reduce((s, r) => s + r.n, 0),
      )
      assert.equal(
        both,
        selected.filter((r) => r.pans.includes(a) && r.pans.includes(b)).reduce((s, r) => s + r.n, 0),
      )
      assert.equal(left + both, t.byDrive[a])
      assert.equal(right + both, t.byDrive[b])
      const body = read(matchPath(t, p) + 'index.html')
      const tables = [...body.matchAll(/<tbody>(.*?)<\/tbody>/gs)]
      assert.ok(tables.length >= 1)
      for (let [, table] of tables) {
        const sums = [0, 0, 0, 0]
        let j = 0
        for (let [, val] of table.matchAll(/<td>(\d+)<\/td>/g)) sums[j++ % 4] += Number(val)
        assert.deepEqual(sums, [left, both, right, t.n - union])
      }
    }
  }
  assert.equal(results.size, nPairs)
})
test('Each HTML route is unique, reachable and canonical. Only contextual, approved outbound links.', () => {
  const files = readdirSync('public', { recursive: true }).filter((x) => statSync('public/' + x).isFile())
  assert.equal(files.filter((f) => f.endsWith('.html')).length, routes.size + 1)
  assert.equal(routes.size, locations.length)
  assert.equal(routes.size, topics.length + nPairs + ordered.length + 5)
  assert.ok(files.reduce((sz, f) => sz + statSync('public/' + f).size, 0) < 200e6)
  const sources = new Map([
    ['/method/', '/dmca'],
    ...ordered.map((id) => ['/drive/' + id + '/', '/posts/pan/' + id]),
    ...Object.keys(kinds).map((id) => ['/topic/' + id + '/', '/posts/category/' + id]),
  ])
  const assets = new Set(files),
    titles = new Set(),
    descs = new Set(),
    links = new Map(),
    seen = new Set()
  for (let route of [...routes, '/404.html']) {
    const s = read(route + (route.endsWith('/') ? 'index.html' : ''))
    assert.equal((s.match(/<h1>/g) || []).length, 1)
    if (route !== '/404.html') assert.ok(s.includes('<link rel="canonical" href="' + host + route + '">'))
    else assert.ok(s.includes('content="noindex"'))
    const title = s.match(/<title>(.*?)<\/title>/)[1],
      desc = s.match(/name="description" content="([^"]+)"/)[1]
    assert.ok(!titles.has(title), title)
    titles.add(title)
    assert.ok(!descs.has(desc), desc)
    descs.add(desc)
    assert.ok(s.includes('18+') && s.includes('同一运营方'))
    assert.doesNotMatch(
      s,
      /undefined|NaN|Infinity|http-equiv|提取码[：:]|share\.|pan\.baidu\.com|<iframe|download=|onclick=|<script(?! defer src="\/app.js")/i,
    )
    const out = []
    links.set(route, [])
    for (let [, href] of s.matchAll(/\b(?:href|action|src)="([^"]*)"/g)) {
      if (href.startsWith('https:')) {
        if (href.startsWith(host + '/')) {
          assert.equal(href, host + route)
          continue
        }
        assert.ok(s.includes('<a rel="nofollow noopener noreferrer" target="_blank" href="' + href + '">'))
        out.push(href)
        continue
      }
      if (href === '#main') continue
      const p = href.split('?')[0]
      if (!p.endsWith('/')) assert.ok(assets.has(p.slice(1)), href)
      else {
        assert.ok(routes.has(p), href)
        links.get(route).push(p)
      }
    }
    assert.deepEqual(out, sources.has(route) ? ['https://www.v2dao.com' + sources.get(route)] : [])
  }
  const queue = ['/']
  while (queue.length) {
    const key = queue.pop()
    if (!seen.has(key)) {
      seen.add(key)
      queue.push(...links.get(key))
    }
  }
  assert.equal(seen.size, routes.size)
  assert.match(read('/robots.txt'), /Sitemap: https:\/\/acgpan\.github\.io\/sitemap\.xml/)
  const index = JSON.parse(read('/index-data.json'))
  assert.equal(index.topics.length, topics.length)
  for (let [id, title, n, coverage, pairs] of index.topics) {
    let t = byId.get(id)
    assert.equal(title, t.title)
    assert.equal(n, t.n)
    assert.deepEqual(coverage, t.byDrive)
    assert.equal(pairs.length, t.pairs.length)
    for (let [a, b] of pairs) assert.ok(routes.has('/compare/' + id + '/' + a + '-' + b + '/'))
  }
})
