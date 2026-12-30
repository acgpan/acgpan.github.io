const answers = document.querySelectorAll('[data-answer]')
const choices = document.querySelectorAll('[data-choice]')
function selectChoice(id) {
  for (let el of answers) el.hidden = el.dataset.answer !== id
  for (let el of choices) el.setAttribute('aria-pressed', String(el.dataset.choice === id))
}
if (choices.length) {
  selectChoice('0')
  for (let el of choices) el.addEventListener('click', () => selectChoice(el.dataset.choice))
}

const root = document.querySelector('#results')
if (root)
  runFinder().catch(() => {
    root.textContent = '索引暂时无法加载，请刷新或使用下方分类。'
  })
async function runFinder() {
  const search = document.querySelector('#q'),
    one = document.querySelector('#one'),
    two = document.querySelector('#two')
  const status = root.querySelector('[role=status]'),
    list = document.createElement('div'),
    more = document.createElement('button')
  list.className = 'tiles'
  more.className = 'next'
  more.textContent = '显示更多'
  more.hidden = true
  root.append(list, more)
  const params = new URLSearchParams(location.search)
  search.value = (params.get('q') || '').slice(0, 90)
  one.value = params.get('a') || ''
  two.value = params.get('b') || ''
  const response = await fetch('/index-data.json')
  if (!response.ok) throw Error('index')
  const { drives, topics } = await response.json()
  // Keep the destination under the verified origin. Never put the user's search text in a link.
  const slot = document.querySelector('#finder-refs .refitems')
  const directory = slot.querySelector('a').cloneNode(true)
  function syncSources(selected = []) {
    const ids = [...selected].filter((id) => Object.hasOwn(drives, id))
    if (!ids.length) {
      slot.replaceChildren(directory.cloneNode(true))
      return
    }
    slot.replaceChildren(
      ...ids.map((id) => {
        const el = directory.cloneNode(true)
        el.href = new URL('/posts/pan/' + encodeURIComponent(id), directory.href).href
        el.firstChild.textContent = drives[id] + ' '
        return el
      }),
    )
  }

  const norm = (s) =>
    s
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[\s·+/×&、，,]/g, '')
      .replaceAll('android', '安卓')
      .replaceAll('18x', 'r18')
      .replaceAll('百度云', '百度')
      .replaceAll('度盘', '百度')
      .replaceAll('mega盘', 'mega')
      .replaceAll('pc端', 'pc')
      .replaceAll('18禁', 'r18')
  let items = [],
    shown = 0
  const showNext = () => {
    for (let [title, href, caption] of items.slice(shown, shown + 30)) {
      const link = document.createElement('a'),
        name = document.createElement('b'),
        sub = document.createElement('small')
      link.className = 'tile'
      link.href = href
      name.textContent = title
      sub.textContent = caption
      link.append(name, sub)
      list.append(link)
    }
    shown += 30
    more.hidden = shown >= items.length
  }
  function render() {
    list.replaceChildren()
    items = []
    shown = 0
    more.hidden = true
    if (one.value && two.value === one.value) {
      syncSources()
      status.textContent = '请选两个不同的网盘。'
      return
    }
    const chosen = new Set([one.value, two.value].filter(Boolean))
    const words = search.value
      .trim()
      .toLowerCase()
      .replace(/google\s+drive/g, 'googledrive')
      .split(/[\s·+/×&、，,]+/)
      .map(norm)
      .filter(Boolean)
    const tags = []
    for (let word of words) {
      const d = Object.keys(drives).find((id) =>
        [
          norm(drives[id]),
          norm(drives[id]).replace('网盘', ''),
          id,
          id === 'mypikpak' ? 'pikpak' : '',
          id === 'weiyun' ? '微云' : '',
        ].includes(word),
      )
      if (d) chosen.add(d)
      else tags.push(word)
    }
    if (chosen.size > 2) {
      syncSources()
      status.textContent = '一次最多比较两个网盘，请减少输入的盘名或重置筛选。'
      return
    }
    syncSources(chosen)
    const [first, second] = chosen
    if (!tags.length && first && !second)
      items.push([drives[first] + ' · 所有分类', '/drive/' + first + '/', '查看这个网盘的完整分布 →'])
    for (let [id, title, n, coverage, pairs] of topics) {
      const terms = title.split(' · ').map(norm),
        s = terms.join('')
      if (
        !tags.every(
          (t) =>
            s.includes(t) || terms.some((k) => t.includes(k) && terms.some((j) => j !== k && j + k === t)),
        )
      )
        continue
      if (first && !coverage[first]) continue
      if (second) {
        const pair = pairs.find(([a, b]) => chosen.has(a) && chosen.has(b))
        if (!pair) continue
        let [a, b, union] = pair
        items.push([
          title,
          '/compare/' + id + '/' + a + '-' + b + '/',
          drives[a] + ' × ' + drives[b] + ' · 共覆盖 ' + union + ' 条',
        ])
      } else {
        let note = first
          ? drives[first] + ' 标记 ' + coverage[first] + ' / ' + n + ' 条'
          : n + ' 条 · ' + Object.keys(coverage).length + ' 个网盘'
        items.push([title, '/topic/' + id + '/', note])
      }
    }
    status.textContent = items.length
      ? '找到 ' +
        items.length +
        ' 个结果' +
        (chosen.size ? '　·　' + [...chosen].map((k) => drives[k]).join(' × ') : '')
      : '暂无满足样本条件的专题。试着去掉一个条件，或按分类浏览。'
    showNext()
  }
  const update = () => {
    let params = new URLSearchParams()
    for (let [key, value] of [
      ['q', search.value.trim()],
      ['a', one.value],
      ['b', two.value],
    ])
      if (value) params.set(key, value)
    history.replaceState(null, '', location.pathname + (params.size ? '?' + params : ''))
    render()
  }
  search.form.addEventListener('submit', (e) => {
    e.preventDefault()
    update()
  })
  let timer
  search.addEventListener('input', () => {
    clearTimeout(timer)
    timer = setTimeout(update, 150)
  })
  for (let el of [one, two]) el.addEventListener('change', update)
  more.addEventListener('click', showNext)
  render()
}
