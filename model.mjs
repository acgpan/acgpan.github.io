import { readFileSync } from 'node:fs'
export const data = JSON.parse(readFileSync(new URL('catalog.json', import.meta.url)))
export const { drives, kinds, specs, bins, cells } = data
export const ordered = Object.keys(drives)
export const names = {
  ...Object.fromEntries(Object.entries(kinds).map(([k, n]) => [k, ['分类', n]])),
  ...specs,
  ...Object.fromEntries(bins.map((n, i) => ['size' + i, ['容量', n]])),
}
export const label = (k) => names[k][1]
export const fmt = (n) => n.toLocaleString('en-US')
export const pct = (a, b) => (b ? ((100 * a) / b).toFixed(a > 0 && a / b < 0.0005 ? 3 : 1) + '%' : '—')
export const path = (t) => (t.id ? `/topic/${t.id}/` : '/drives/')
export const matchPath = (t, p) => `/compare/${t.id}/${p.a}-${p.b}/`
export const disk = (k) => '/drive/' + k + '/'
export const sample = cells.map(([period, kind, pans, keys, b, n], id) => ({
  id,
  period,
  kind,
  pans,
  keys,
  bin: b,
  n,
  flags: [kind, ...keys, ...(b >= 0 ? ['size' + b] : [])],
}))
export const count = (list) => list.reduce((n, r) => n + r.n, 0)
export const total = count(sample)
export const subset = (list, d) => list.filter((r) => r.pans.includes(d))
const select = (arr, k, start, cb, prefix = []) => {
  if (!k) {
    cb(prefix)
    return
  }
  for (let i = start; i <= arr.length - k; i++) {
    if (prefix.some((x) => names[x][0] === names[arr[i]][0])) continue
    select(arr, k - 1, i + 1, cb, [...prefix, arr[i]])
  }
}
const raw = new Map()
for (let row of sample)
  for (let i = 1; i <= 3; i++)
    select(row.flags, i, 0, (keys) => {
      let id = keys.join('-')
      if (!raw.has(id)) raw.set(id, { id, keys, rows: [], n: 0 })
      let t = raw.get(id)
      t.rows.push(row)
      t.n += row.n
    })
export const topics = [],
  byId = new Map()
const seen = new Set()
const keyset = (rows) => rows.map((r) => r.id).join(',')
const stable = (a, b) => (a < b ? -1 : a > b ? 1 : 0)
const compare = (a, b) => a.keys.length - b.keys.length || b.n - a.n || stable(a.id, b.id)
const proper = (t) => t.keys.map((k) => t.keys.filter((v) => v !== k).join('-'))
export function measure(t) {
  t.title = t.keys.map(label).join(' · ') || '全目录'
  t.byDrive = Object.fromEntries(ordered.map((d) => [d, count(subset(t.rows, d))]).filter(([, n]) => n > 0))
  t.ranking = Object.entries(t.byDrive).sort((a, b) => b[1] - a[1])
  t.multi = count(t.rows.filter((r) => r.pans.length > 1))
  t.sized = count(t.rows.filter((r) => r.bin >= 0))
  t.pairs = []
  t.neighbors = []
  return t
}
export const all = measure({ id: '', n: total, keys: [], rows: sample })
for (let t of [...raw.values()].filter((t) => t.n >= 40).sort(compare)) {
  if (t.keys.length > 1 && proper(t).some((id) => raw.get(id).n - t.n < Math.max(5, t.n * 0.1))) continue
  let code = keyset(t.rows)
  if (seen.has(code)) continue
  seen.add(code)
  topics.push(measure(t))
  byId.set(t.id, t)
}
const paired = new Set()
export const single = topics.filter((t) => t.keys.length === 1)
for (let t of topics) {
  if (t.keys.length > 1) {
    // A tighter filter can have a redundant intermediate cut. Link via a proper parent.
    let parents = proper(t)
      .map((id) => byId.get(id))
      .filter(Boolean)
    if (!parents.length) parents = t.keys.map((id) => byId.get(id)).filter(Boolean)
    if (!parents.length) throw Error('no parent ' + t.id)
    parents.sort((a, b) => a.n - b.n)
    t.parents = parents
    for (let p of parents) p.neighbors.push(t)
  }
  const matches = ordered.filter((k) => t.byDrive[k] >= 10)
  for (let i = 0; i < matches.length; i++) {
    const a = matches[i]
    for (const b of matches.slice(i + 1)) {
      let rows = t.rows.filter((r) => r.pans.includes(a) || r.pans.includes(b))
      let union = count(rows),
        left = union - t.byDrive[b],
        right = union - t.byDrive[a]
      if (Math.min(left, right) < 5) continue
      let key = a + ':' + b + ':' + keyset(rows)
      if (paired.has(key)) continue
      paired.add(key)
      t.pairs.push({ a, b, left, right, both: union - left - right, union })
    }
  }
  t.pairs.sort((a, b) => b.union - a.union)
}
export const nPairs = topics.reduce((n, t) => n + t.pairs.length, 0)
export const driveInfo = Object.fromEntries(
  ordered.map((d) => {
    let rows = subset(sample, d)
    return [d, measure({ id: d, keys: [], rows, n: count(rows) })]
  }),
)
export function stats(rows, keys, filter) {
  return keys.map((k) => [k, count(rows.filter((r) => filter(r, k)))]).filter(([, v]) => v)
}
export const split = (rows, a, b) => {
  let left = 0,
    both = 0,
    right = 0,
    neither = 0
  for (let { n, pans } of rows) {
    if (pans.includes(a)) {
      if (pans.includes(b)) both += n
      else left += n
    } else if (pans.includes(b)) right += n
    else neither += n
  }
  return [left, both, right, neither]
}
