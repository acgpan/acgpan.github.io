import { copyFileSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import {
  data,
  kinds,
  drives,
  names,
  ordered,
  label,
  single,
  topics,
  byId,
  nPairs,
  path,
  matchPath,
  disk,
  sample,
  driveInfo,
  all,
  total,
  fmt,
  pct,
  count,
  split,
  stats,
  bins,
} from './model.mjs'

const origin = 'https://acgpan.github.io'
const out = new URL('./public/', import.meta.url)
rmSync(out, { recursive: true, force: true })
mkdirSync(out)
function save(file, contents) {
  const url = new URL('.' + file, out)
  if (!url.href.startsWith(out.href)) throw Error(file)
  mkdirSync(new URL('.', url), { recursive: true })
  writeFileSync(url, contents)
}
for (let asset of ['app.js', 'style.css', 'icon.svg'])
  copyFileSync(new URL(asset, import.meta.url), new URL(asset, out))
const urls = []
const link = (route, text, cls = '') => `<a href="${route}"${cls ? ' class="' + cls + '"' : ''}>${text}</a>`
const arrow = '<span aria-hidden="true">↗</span>'
const more = (route, text = '查看全部') => link(route, text + ' →', 'more')
const heading = (title, action = '') => `<div class="cap"><h2>${title}</h2>${action}</div>`
function page(route, title, desc, body, active = '', error = false) {
  const url = origin + route
  const name = title + ' | ACG 盘签'
  const nav = [
    ['/', '首页'],
    ['/tags/', '资源索引'],
    ['/drives/', '网盘对照'],
    ['/explore/', '搜索'],
  ]
  const extra = error
    ? '<meta name="robots" content="noindex">'
    : `<link rel="canonical" href="${url}"><meta property="og:url" content="${url}"><meta property="og:title" content="${name}"><meta property="og:description" content="${desc}">`
  const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#06463f"><title>${name}</title><meta name="description" content="${desc}">${extra}<link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="stylesheet" href="/style.css"><script defer src="/app.js"></script></head><body>
 <a href="#main" class="skip">跳到正文</a><header><div class="wrap top">${link('/', '<img width="34" height="34" alt="" src="/icon.svg">ACG 盘签', 'brand')}<nav aria-label="主导航">${nav.map(([s, n]) => `<a href="${s}"${s === (active || route) ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav><span class="age">18+</span></div></header>
 <main id="main" class="wrap">${body}</main>
 <footer><div class="wrap foot"><div><b>ACG 盘签</b><p>18+ · 与 V2DAO 同一运营方的自营索引。只展示目录统计，不提供文件或分享码。</p></div>${link('/method/', '数据口径与权利反馈 →')}</div></footer></body></html>`
  save(error ? route : route + 'index.html', html)
  if (!error) urls.push(url)
}
const crumbs = (list) =>
  `<div class="crumb">${link('/', '盘签')}<span>/</span>${list.join('<span>/</span>')}</div>`
const lead = (kicker, title, desc) =>
  `<div class="lead"><div class="kicker">${kicker}</div><h1>${title}</h1><p>${desc}</p></div>`
const card = (name, n, foot) => `<div><small>${name}</small><strong>${n}</strong><small>${foot}</small></div>`
const cards = (items) => `<div class="cards">${items.map((v) => card(...v)).join('')}</div>`
const bar = (value, n) => `<span class="track"><i style="width:${pct(value, n)}"></i></span>`
const row = (route, name, n, max, tail = '') =>
  link(
    route,
    `<b>${name}</b>${bar(n, max)}<span class="n">${fmt(n)}</span><small>${tail || '→'}</small>`,
    'row',
  )
const board = (values, max, route, name) =>
  `<div class="board">${values.map(([k, n]) => row(route(k), name(k), n, max, pct(n, max))).join('')}</div>`
const topicTile = (t) =>
  link(path(t), `<b>${t.title}</b><small>${fmt(t.n)} 条 · ${t.ranking.length} 个盘</small>`, 'tile')
const tiles = (ts) => `<div class="tiles">${ts.map(topicTile).join('')}</div>`
const topicsLink = link('/tags/', '资源索引')
const drivesLink = link('/drives/', '网盘对照')
const disks = (t) => board(t.ranking, t.n, disk, (k) => drives[k])
const cloud = (ts) => `<div class="tags">${ts.map((t) => link(path(t), t.title)).join('')}</div>`
const mainSite = 'https://www.v2dao.com'
const verifiedTags = new Set([
  'pc',
  'android',
  'dual',
  'vr',
  'zh',
  'official',
  'cn',
  'mt',
  'jp',
  'en',
  'sub',
  'voice',
  'orig',
  'rpg',
  'slg',
  'act',
  'adv',
  'gal',
  'jrpg',
  'interactive',
  'sandbox',
  'idle',
  'sim',
  'casual',
  'explore',
  'action',
  'combat',
  'story',
  'end',
  'train',
  'arpg',
  'twod',
  'threed',
  'moving',
  'full',
  'live',
  'pixels',
  'mmd',
  'vam',
  'ai',
  'color',
  'fhd',
  'uhd',
  'fps',
  'mkv',
  'web',
  'cv',
  'allcv',
  'asmr',
  'sound',
  'mp3',
  'fic',
  'daily',
  'fantasy',
  'scifi',
  'comedy',
  'horror',
  'west',
  'east',
  'cncomic',
  'gorigin',
  'corigin',
  'aishort',
  'dramatext',
  'r18',
  'set',
  'update',
  'fresh',
  'finish',
  'vol',
])
const resourceDirectory = ['/posts', '全部网盘资源']
const diskLink = (k, prefix = '') => ['/posts/pan/' + k, prefix + drives[k]]
const references = (text, links, options = '') => {
  if (!links.length || new Set(links.map((l) => l[0])).size !== links.length)
    throw Error('Missing or duplicate reference')
  return `<aside class="refbox" aria-label="主站来源"${options}><div><strong>V2DAO <small>自营 · 18+</small></strong><p>${text}</p></div><div class="refitems">${links.map(([target, title]) => `<a href="${mainSite}${target}" target="_blank" rel="noopener" referrerpolicy="strict-origin-when-cross-origin">${title} ${arrow}</a>`).join('')}</div></aside>`
}
const topicReferences = (t) => {
  const entries = t.keys.flatMap((id) => {
    if (id in kinds) return [['/posts/category/' + id, kinds[id] + '分类']]
    if (verifiedTags.has(id)) return [['/posts/tags/' + encodeURIComponent(label(id)), label(id) + '专题']]
    return []
  })
  if (entries.length)
    return references(
      entries.length === 1
        ? '查看主站对应目录，列表按主站当前收录显示。'
        : '各入口分别打开单项条件，本站统计采用多条件交集。',
      entries,
    )
  const [pan, n] = t.ranking[0]
  return references(`本组 ${fmt(t.n)} 条记录中，${fmt(n)} 条标有${drives[pan]}。可查看该盘的完整目录。`, [
    diskLink(pan),
  ])
}

const search = `<form class="search" role="search" action="/explore/" method="get"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg><input type="search" id="q" maxlength="90" name="q" aria-label="搜索网盘或规格" placeholder="试试 百度网盘、安卓 RPG、3D 动画"><button>搜索</button></form>`
const art = `<svg class="art" viewBox="0 0 400 300" fill="none" aria-hidden="true">
<defs><pattern id="dots" patternUnits="userSpaceOnUse" width="17" height="17"><circle cx="6" cy="7" r="1.2" fill="#81dcca" opacity=".43"/></pattern></defs>
<path fill="url(#dots)" d="M12 12h374v278H12Z"/>
<g transform="rotate(-9 208 146)" stroke="#09362f" stroke-width="4" stroke-linejoin="round">
<path fill="#062f29" d="M93 240l143 35 99-31-175-42z" stroke="none"/>
<path fill="#45b89a" d="M75 99q0-13 14-13h58l16 16h142q12 0 12 12v124H88q-13 0-13-13z"/>
<g transform="rotate(-8 184 187)"><rect fill="#f8fff1" x="124" y="54" width="144" height="143" rx="10"/><path stroke="#49af96" stroke-linecap="round" d="M145 73h47m-47 14h68"/></g>
<g transform="rotate(17 230 160)"><rect fill="#85d7fe" x="162" y="70" width="133" height="121" rx="11"/><path d="M184 89h42m-42 15h76" stroke="#134b48" stroke-linecap="round"/></g>
<path fill="#1b805a" d="M86 150h237q13 0 10 14l-13 67q-2 14-16 14H93q-14 0-16-14l-6-65q-2-16 15-16z"/>
<path fill="#d3fa6b" d="M103 137h65l18-13h129q15 0 16 16l-10 80q-1 13-15 13H93q-13 0-13-13l8-69q1-14 15-14z"/>
<path stroke="#f9ffb6" d="M100 154l-6 55m104-74h115" stroke-linecap="round"/>
<rect x="125" y="153" width="94" height="57" fill="#fffef0" rx="10"/>
<path d="M149 174v8m46-8v8m-32 3q9 12 18 0" stroke-linecap="round" stroke-width="6"/>
<path d="M271 183v32m8-26v26m10-32v32m6-32v32m8-26v26" stroke-width="3"/>
</g><path d="M76 43q1 21 19 22-18 1-19 22-1-21-19-22 18-1 19-22M342 69q1 17 18 18-17 1-18 18-1-17-18-18 17-1 18-18M365 200q0 14 13 14-13 1-13 14-1-13-13-14 12 0 13-14" fill="#d3fa6b"/></svg>`
const quick = ['pc', 'android', 'r18', 'rpg', 'threed', 'mmd'].map((k) => byId.get(k))
const home = `<section class="hero"><div><div class="kicker"><i></i> 目录快照　${data.asOf.replaceAll('-', '.')}</div>
<h1>ACG <em>网盘</em>资源索引</h1><p>从 ${fmt(total)} 条目录记录里，查规格、看容量、对比 ${ordered.length} 个网盘的覆盖情况。</p>
${search}${cloud(quick)}</div>${art}</section>${references('查看网盘资源列表，核对最近收录。', [resourceDirectory])}
<section>${heading('按类别浏览', more('/tags/', '全部规格'))}<div class="cats">${Object.entries(kinds)
  .map(([k, v], i) =>
    link(
      path(byId.get(k)),
      `<span class="badge">0${i + 1}</span><b>${v}</b><small>${fmt(byId.get(k).n)} 条</small>`,
    ),
  )
  .join('')}</div></section>
<div class="cols"><section>${heading('网盘覆盖', more('/drives/', '全部网盘'))}${disks({ ...all, ranking: all.ranking.slice(0, 7) })}</section>
<section>${heading('常用对照', more('/explore/', '自选条件'))}<div class="feature">${[
  'pc-slg',
  'anime-threed',
  'android-rpg',
  'r18-zh',
  'anime-mmd',
  'game-official',
]
  .map((k) => byId.get(k))
  .filter((t) => t?.pairs.length)
  .map((t) => {
    const p = t.pairs[0]
    return link(
      matchPath(t, p),
      `<small>${t.title}　·　覆盖 ${fmt(p.union)} 条</small><b>${drives[p.a]} <i>及</i> ${drives[p.b]}</b><span>↗</span>`,
    )
  })
  .join('')}</div></section></div>`
page(
  '/',
  'ACG 网盘资源索引与规格对照',
  `按游戏、动画、漫画、音声等分类浏览 ${fmt(total)} 条 ACG 目录统计。比较百度网盘、夸克网盘、迅雷网盘等的覆盖差异，查看平台、语言和容量标记。仅限成年人。`,
  home,
)
const smallTopics = [...verifiedTags]
  .filter((id) => !byId.has(id))
  .map((id) => [id, count(sample.filter((row) => row.keys.includes(id)))])
  .filter(([, n]) => n > 0 && n < 40)
  .sort((a, b) => b[1] - a[1])
const smallLinks = smallTopics.map(([id, n]) => [
  '/posts/tags/' + encodeURIComponent(label(id)),
  label(id) + ' · ' + fmt(n) + ' 条',
])
const groups = [...new Set(single.map((t) => names[t.id][0]))]
page(
  '/tags/',
  'ACG 分类与规格索引',
  `按平台、语言、玩法、画面和容量浏览 ${fmt(topics.length)} 个有样本支持的专题。`,
  crumbs(['资源索引']) +
    lead(
      '标签目录',
      '按规格找资源',
      '先选一个标签，再在专题页叠加条件或挑两个网盘对比。计数按目录记录，标签可以重叠。',
    ) +
    groups
      .map((g) => `<section>${heading(g)}${tiles(single.filter((t) => names[t.id][0] === g))}</section>`)
      .join('') +
    (smallLinks.length
      ? '<section>' +
        heading('样本较少的规格') +
        references('以下标签在盘签中少于 40 条，未单列统计页。点击可查主站同名专题。', smallLinks) +
        '</section>'
      : references('查看主站的资源分类。', [resourceDirectory])),
)
page(
  '/drives/',
  'ACG 网盘覆盖与多盘对照',
  '查看各网盘在筛选目录中的覆盖条数、与其他网盘共同出现的记录和不同容量的分布。',
  crumbs(['网盘对照']) +
    lead(
      '网盘目录',
      '网盘覆盖一览',
      `条形长度表示占全部 ${fmt(total)} 条记录的比例。选中网盘可查看分类和交集。`,
    ) +
    cards([
      ['有网盘标记', fmt(total), '目录记录'],
      ['标有多个盘', fmt(all.multi), pct(all.multi, total) + ' 的记录'],
      ['对照页', fmt(nPairs), '按专题分别统计'],
    ]) +
    heading('全部网盘', more('/explore/', '选择两个网盘')) +
    references('比较覆盖时，留意同一资源可能同时标记多个网盘。', [resourceDirectory]) +
    disks(all),
)
const options = ordered.map((k) => `<option value="${k}">${drives[k]}</option>`).join('')
page(
  '/explore/',
  '搜索 ACG 资源规格与网盘组合',
  '选择两个网盘，输入平台、容量或内容类型，从实际目录统计中寻找可对比的专题。',
  crumbs(['搜索']) +
    lead(
      '组合筛选',
      '查找资源与对照',
      '输入一个或多个网盘名、分类或规格，用空格分开。也可以直接选择两个网盘。',
    ) +
    `<section class="lookup">${search}<div class="selects"><label>网盘一<select id="one"><option value="">不限</option>${options}</select></label><label>网盘二<select id="two"><option value="">不限</option>${options}</select></label>${link('/explore/', '重置')}</div></section>${references('按盘名打开主站列表。搜索词只在盘签内匹配。', [resourceDirectory], ' id="finder-refs"')}<div id="results"><p role="status">正在读取本地索引…</p><noscript>启用脚本后可组合筛选。</noscript></div><section>${heading('按标签浏览', more('/tags/'))}${cloud(quick)}</section>`,
)
const sizeLabels = [...bins, '未标或不确定']
function capacity(t) {
  let values = stats(
    t.rows,
    sizeLabels.map((_, i) => i),
    (r, i) => (r.bin < 0 ? bins.length : r.bin) === i,
  )
  return `<section>${heading('标注容量')}<div class="board">${values.map(([i, n]) => `<div class="row"><b>${sizeLabels[i]}</b>${bar(n, t.n)}<span class="n">${fmt(n)}</span><small>${pct(n, t.n)}</small></div>`).join('')}</div><p class="note">按目录里的单一容量标记归档。1 GB 按 1,000 MB 换算，区间含下限、不含上限。</p></section>`
}
function withKind(t) {
  const values = stats(t.rows, Object.keys(kinds), (r, k) => r.kind === k).sort((a, b) => b[1] - a[1])
  return `<section>${heading('分类构成')}${board(
    values,
    t.n,
    (k) => path(byId.get(k)),
    (k) => kinds[k],
  )}<p class="note">每条记录归到一个主分类。点击进入该类总览。</p></section>`
}
for (let [k, name] of Object.entries(drives)) {
  let d = driveInfo[k],
    others = d.ranking.filter(([key]) => key !== k)
  let extra = others.length
    ? `<section>${heading('与哪些盘同时出现')}${board(others, d.n, disk, (key) => drives[key])}<p class="note">统计同一条记录上出现的其他网盘，百分比以全部 ${name} 记录为分母。</p></section>`
    : ''
  let picks = single
    .map((t) => [t.id, t.byDrive[k] || 0])
    .filter(([id, n]) => n && !(id in kinds))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
  let desc = `${name} 在 ACG 目录中出现 ${fmt(d.n)} 次，其中 ${fmt(d.multi)} 条同时标有其他网盘。${others.length ? '与 ' + drives[others[0][0]] + ' 共同出现 ' + fmt(others[0][1]) + ' 次。' : '没有同时标记其他网盘的记录。'}`
  let c =
    crumbs([drivesLink, name]) +
    lead('网盘档案', name + ' · ACG 资源分布', desc) +
    references('核对' + name + '的主站最新列表。', [diskLink(k)]) +
    cards([
      ['目录覆盖', pct(d.n, total), fmt(d.n) + ' 条'],
      ['仅标这个盘', fmt(d.n - d.multi), '按本站的网盘范围'],
      ['有容量标记', fmt(d.sized), pct(d.sized, d.n) + ' 的记录'],
    ])
  c += `<div class="cols">${withKind(d)}${capacity(d)}${extra}<section>${heading('常见标签', more('/explore/?a=' + k, '筛选专题'))}${board(picks, d.n, (id) => path(byId.get(id)), label)}<p class="note">点击标签可查看该标签在所有网盘的分布。样本较小时请谨慎解读。</p></section></div>`
  page(disk(k), name + ' ACG 资源与多盘覆盖', desc, c, '/drives/')
}
const notes = {
  r18: 'R18 包含明确标注的 18X 等同类字样。全站仅限成年人浏览。',
  zh: '中文合并了简中、官中、汉化和机翻等字样，翻译范围和质量未逐项核验。',
  official: '官中来自原目录的语言标记，无法据此判断分发权。',
  orig: '生肉沿用目录标签，通常指未经本地化的版本。实际语言需向原发布方确认。',
  android: '安卓表示目录中出现 Android 或安卓相关字样。具体系统版本和机型兼容性未核实。',
  pc: 'PC 表示目录标有电脑端。具体操作系统和硬件要求未核实。',
  moving: '动态包含全动态、动态 CG 等标记，覆盖片段的比例未知。',
  ai: 'AI 包含 AI 短剧、AI 动画等目录标注，未鉴定制作方式。',
  fresh: '新作按录入时的标签归类，不代表今天刚刚发布。',
  update: '更新是历史目录标记，不代表本站实时跟踪后续版本。',
  dual: '双端只计明确的双端标记，未推断两端进度可以互通。',
  cn: '汉化只计目录中明确出现的对应字样，不能据此判断翻译作者和授权。',
  fic: '同人合并同人动画、同人音声等标记，不对权利归属作推断。',
}
function notesFor(t) {
  const hints = t.keys.map((id) => notes[id]).filter(Boolean)
  return hints.length ? `<p class="note">${hints.join('')}</p>` : ''
}
const pairsOf = (t) =>
  `<section>${heading('两盘对照', more('/explore/', '自选网盘'))}<div class="tiles">${t.pairs.map((p) => link(matchPath(t, p), `<b>${drives[p.a]} × ${drives[p.b]}</b><small>合计覆盖 ${fmt(p.union)} 条 · 共同 ${fmt(p.both)} 条</small>`, 'tile')).join('')}</div></section>`
for (let t of topics) {
  let [top, n] = t.ranking[0]
  let desc = `${t.title} 共有 ${fmt(t.n)} 条目录记录，涉及 ${t.ranking.length} 个网盘。${drives[top]} 标记了 ${fmt(n)} 条，${fmt(t.multi)} 条记录带有多个网盘标签。`
  let c =
    crumbs([topicsLink, ...(t.parents || []).slice(0, 1).map((k) => link(path(k), k.title)), t.title]) +
    lead('ACG 资源专题', t.title + ' · 网盘分布', desc)
  c +=
    cards([
      ['记录总数', fmt(t.n), pct(t.n, total) + ' 的全站样本'],
      ['多盘记录', pct(t.multi, t.n), fmt(t.multi) + ' 条'],
      ['可对比的组合', fmt(t.pairs.length), '每个组合只收录一次'],
    ]) +
    notesFor(t) +
    topicReferences(t)
  c += `<div class="cols"><section>${heading('网盘覆盖')}${disks(t)}<p class="note">同一记录可能在多行出现。点击盘名可查看该盘的完整分布。</p></section>${capacity(t)}</div>`
  if (t.pairs.length) c += pairsOf(t)
  if (t.neighbors.length) c += `<section>${heading('进一步筛选')}${tiles(t.neighbors)}</section>`
  if (t.parents?.length) c += `<section>${heading('放宽条件')}${cloud(t.parents)}</section>`

  page(path(t), t.title + ' 资源的网盘分布与容量', desc, c, '/tags/')
}
function chart(rows, a, b) {
  let lines = []
  for (let [field, group, keys, fn, lab] of [
    [
      'period',
      '录入年',
      [...new Set(rows.map((r) => r.period.slice(0, 4)))],
      (r) => r.period.slice(0, 4),
      (k) => k + ' 年',
    ],
    [
      'bin',
      '容量',
      sizeLabels.map((_, i) => i),
      (r) => (r.bin < 0 ? bins.length : r.bin),
      (i) => sizeLabels[i],
    ],
    ['kind', '分类', Object.keys(kinds), (r) => r.kind, (k) => kinds[k]],
  ]) {
    const values = keys
      .map((k) => [
        lab(k),
        ...split(
          rows.filter((r) => fn(r) === k),
          a,
          b,
        ),
      ])
      .filter(([, l, m, r, z]) => l + m + r + z > 0)
    if (values.length === 1 && field !== 'bin') continue
    lines.push(
      `<section>${heading('按' + group + '拆分')}<table><thead><tr><th>${group}</th><th>仅 A</th><th>共有</th><th>仅 B</th><th>其他</th></tr></thead><tbody>${values.map(([k, l, m, r, z]) => `<tr><th scope="row">${k}</th><td>${l}</td><td>${m}</td><td>${r}</td><td>${z}</td></tr>`).join('')}</tbody></table></section>`,
    )
  }
  return lines.join('')
}
for (let t of topics)
  for (let p of t.pairs) {
    const { a, b, left, both, right, union } = p,
      A = drives[a],
      B = drives[b]
    const rest = t.n - union
    const desc = `${t.title} 的 ${fmt(t.n)} 条记录中，${A} 和 ${B} 共同标记 ${fmt(both)} 条，只标前者 ${fmt(left)} 条，只标后者 ${fmt(right)} 条，两盘合计覆盖 ${pct(union, t.n)}。`
    let c = crumbs([topicsLink, link(path(t), t.title), '两盘对照']) + lead(t.title, A + ' × ' + B, desc)
    c += `<section class="contrast"><div class="cap"><h2>两盘合计覆盖</h2><strong>${pct(union, t.n)}</strong></div>
 <div class="stack" aria-hidden="true">${[left, both, right, rest].map((n) => `<i style="flex:${n}"></i>`).join('')}</div><div class="legend">${[
   ['仅 A · ' + A, left],
   ['两盘共有', both],
   ['仅 B · ' + B, right],
   ['其他网盘', rest],
 ]
   .map(([name, n]) => `<div><small>${name}</small><b>${fmt(n)} 条</b></div>`)
   .join('')}</div>
 <p class="note">只比较所选两盘，记录可能还标有第三盘。「其他」指两盘均未标记。多盘记录只计一次。</p></section>
 <section class="steps">${heading('多查一个盘，能多看到多少条？')}
 <div class="choice"><button type="button" data-choice="0" aria-pressed="true">已有 A · ${A}</button><button type="button" data-choice="1" aria-pressed="false">已有 B · ${B}</button></div>
 <div aria-live="polite">${[
   [A, B, right],
   [B, A, left],
 ]
   .map(
     ([from, to, v], i) =>
       `<p data-answer="${i}">已有 ${from} 的 ${fmt(union - v)} 条，再看 ${to} 可补充 <b>${fmt(v)} 条</b>，覆盖率从 ${pct(union - v, t.n)} 增至 ${pct(union, t.n)}。</p>`,
   )
   .join('')}</div>
 <p class="note">按单盘覆盖计算，${left === right ? '两者条数相同。' : (left > right ? A : B) + ' 多覆盖 ' + fmt(Math.abs(left - right)) + ' 条。'}两盘交集占并集的 ${pct(both, union)}，数据仅反映本专题内的标签。</p></section>`
    c += references('分别打开 A、B 两盘的主站目录。两边的记录可能重叠。', [
      diskLink(a, 'A · '),
      diskLink(b, 'B · '),
    ])
    c += `<div class="cols tables">${chart(t.rows, a, b)}</div><p class="note">容量按标称值分组，日期为目录录入时间。${link('/method/', '查看统计口径')}</p>`
    c +=
      heading('继续查看') +
      `<div class="tiles">${topicTile(t)}${[a, b].map((k) => link(disk(k), `<b>${drives[k]}</b><small>全站标记 ${fmt(driveInfo[k].n)} 条 →</small>`, 'tile')).join('')}</div>`
    page(matchPath(t, p), t.title + ' · ' + A + ' 与 ' + B + ' 覆盖对照', desc, c, '/drives/')
  }
page(
  '/method/',
  '数据口径、版权与联系',
  '了解 ACG 盘签的目录来源、标签清洗、样本条件、统计单位和权利反馈流程。',
  crumbs(['数据口径']) +
    lead(
      '数据说明',
      '如何读懂盘签',
      `快照日期 ${data.asOf}。本工具由 V2DAO 运营方自营，面向年满 18 岁的读者。`,
    ) +
    `<article><h2>收录范围</h2><p>本次核对了 V2DAO 公开目录的 20,228 条记录。仅统计可识别的网盘标签，剔除跳转、下架、异常及高风险内容，按目录标识去重，留下 ${fmt(total)} 条。时间范围从 ${data.first} 到 ${data.last}，日期以 UTC 录入时间为准。各年的覆盖月份不同，不能用来推算发行趋势。</p>
<h2>一条是怎样算的？</h2><p>每条记录归入一个主分类，可以同时标记多个网盘和规格。同一作品的多个版本可能各有一条记录。多个网盘的数量不能直接相加。例如 A 标记了 12 条，B 标记了 9 条，两者共有 4 条，那么合计覆盖 17 条，已有 A 时再查 B 可补充 5 条。</p>
<h2>规格与容量</h2><p>平台、语言、画面等来自原目录标签及标题中文字的规则匹配。中文涵盖官中、汉化等标记，RPG 包含 JRPG 等子类。并非每条记录都写明了所有属性。标签可能不准确，也无法说明兼容性、翻译质量、当前可用性或分发授权。</p><p>共 ${fmt(all.sized)} 条能提取单一容量。GB、G 按 1,000 MB 估算，未标单位、出现多个容量或数值异常时不估算。区间包含下限，不含上限。这个数字不能用来推断解压空间或实际流量。</p>
<h2>专题与比较</h2><p>一个专题最多选取三个不同维度，至少有 40 条记录。去掉任一条件后，记录数至少增加 5 条，且增幅至少为原集合的 10%。两盘各需 10 条以上记录，且各自相较对方至少多出 5 条独有记录。完全相同的专题样本以及同一对网盘中相同的覆盖集合只保留一次，因此有些筛选条件没有单列页面。</p>
<h2>来源与权利反馈</h2><p>本站只发布汇总指标，页面不包含作品正文、网盘文件、分享地址或提取码。盘名属于各自品牌，本站与网盘服务商没有合作或背书关系。每页提供 V2DAO 的自营来源，点击后在新标签打开。标签与网盘列表分别展示各自的实时收录，数量可能与快照不同。若发现统计错误或涉及权利问题，请提供本页地址、对应标签与说明。</p>${references('核对主站目录，或查询权利人反馈流程。', [resourceDirectory, ['/dmca', '版权政策与反馈']])}</article>`,
)
page(
  '/404.html',
  '没有找到这个页面',
  '返回资源索引重新选择标签。',
  lead('404', '没有找到这一页', '可以重新选择分类或搜索规格。') +
    search +
    cloud(quick) +
    references('也可以在主站从头查找。', [resourceDirectory]),
  '',
  true,
)
save(
  '/index-data.json',
  JSON.stringify({
    drives,
    topics: topics.map((t) => [t.id, t.title, t.n, t.byDrive, t.pairs.map((p) => [p.a, p.b, p.union])]),
  }),
)
// Public IndexNow ownership proof. Keep it stable across builds.
const indexNowKey = 'd09738b6793d47e2b030f661e489f4d7'
save('/' + indexNowKey + '.txt', indexNowKey)
save('/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`)
save(
  '/sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => '<url><loc>' + u + '</loc></url>').join('\n')}\n</urlset>\n`,
)
console.log({
  urls: urls.length,
  topics: topics.length,
  comparisons: nPairs,
  records: total,
  drives: ordered.length,
})
