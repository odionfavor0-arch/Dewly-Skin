import { useEffect, useMemo, useRef, useState } from 'react'
import S from './data/summary.json'

// The welcome flow as a Klaviyo-style architecture: trigger, filter, emails,
// waits, conditional splits and outcomes. Dots are subscribers; every branch
// probability comes from the simulated data in summary.json.

const M = S.welcome_map
const E = Object.fromEntries(Object.values(S.flows).flat().map(e => [e.email_id, e]))
const fmt = n => Math.round(n).toLocaleString('en-US')
const pct = (n, d = 1) => (n * 100).toFixed(d) + '%'
const SOURCE_LABEL = { popup: 'Website pop-up', quiz: 'Skin quiz', social_lead_ad: 'Meta and TikTok lead ads', giveaway: 'Giveaway', webinar: 'Live skin class' }

const sent = id => E[id] ? `${fmt(E[id].sent)} sent · ${fmt(E[id].orders)} orders` : ''
const N = {
  ENTRY: { x: 230, y: 8, w: 270, h: 42, kind: 'entry', t: 'Joins the list', s: `${fmt(M.entered)} people from 5 sources` },
  FILTER: { x: 230, y: 70, w: 270, h: 42, kind: 'filter', t: 'Filter: never ordered, not an import', s: 'checked again before every email' },
  W1: { x: 230, y: 132, w: 270, h: 46, kind: 'email', t: 'Email 1 · Your code, where to start', s: sent('W1'), id: 'W1' },
  WAIT1: { x: 230, y: 198, w: 210, h: 28, kind: 'wait', t: 'Wait until 10am next day' },
  SPLIT1: { x: 230, y: 246, w: 250, h: 36, kind: 'split', t: 'Viewed a product since joining?' },
  WP1: { x: 110, y: 312, w: 190, h: 46, kind: 'email', t: 'Product education', s: sent('WP1'), id: 'WP1' },
  WB1: { x: 310, y: 312, w: 190, h: 46, kind: 'email', t: 'Your routine starts here', s: sent('WB1'), id: 'WB1' },
  WAITP1: { x: 110, y: 380, w: 150, h: 28, kind: 'wait', t: 'Wait 2 days' },
  SPLITB: { x: 310, y: 378, w: 190, h: 36, kind: 'split', t: 'Viewed a product since?' },
  WP2: { x: 110, y: 432, w: 190, h: 46, kind: 'email', t: 'Objections: will it work?', s: sent('WP2'), id: 'WP2' },
  WB2: { x: 310, y: 442, w: 190, h: 46, kind: 'email', t: 'Five skincare myths', s: sent('WB2'), id: 'WB2' },
  WAITP2: { x: 110, y: 500, w: 150, h: 28, kind: 'wait', t: 'Wait 2 days' },
  WAITB: { x: 310, y: 510, w: 150, h: 28, kind: 'wait', t: 'Wait 2 days' },
  WP3: { x: 110, y: 550, w: 190, h: 46, kind: 'email', t: 'Reviews from skin like yours', s: sent('WP3'), id: 'WP3' },
  WB3: { x: 310, y: 560, w: 190, h: 46, kind: 'email', t: 'Real results, real timelines', s: sent('WB3'), id: 'WB3' },
  WAIT5: { x: 230, y: 636, w: 210, h: 28, kind: 'wait', t: 'Wait until day 7' },
  W5: { x: 230, y: 684, w: 270, h: 46, kind: 'email', t: 'Last call: code ends in 48 hours', s: sent('W5'), id: 'W5' },
  WAIT9: { x: 230, y: 750, w: 230, h: 28, kind: 'wait', t: 'Wait until day 9, code expires' },
  SPLIT9: { x: 230, y: 798, w: 250, h: 36, kind: 'split', t: 'How engaged were they?' },
  HIDDEN: { x: 78, y: 870, w: 148, h: 58, kind: 'out', t: '3+ site visits', s: `${fmt(M.outcomes.hidden_buyer)} hidden buyers` },
  NURT: { x: 230, y: 870, w: 148, h: 58, kind: 'out', t: 'Clicked or browsed', s: `${fmt(M.outcomes.nurture)} to education` },
  LOW: { x: 382, y: 870, w: 148, h: 58, kind: 'out', t: 'Never engaged', s: `${fmt(M.outcomes.unengaged)} low frequency` },
}
const RAIL = { x: 437, y: 132, w: 34, h: 640 }
const ORDERED = M.outcomes.bought + M.outcomes.bought_nurture

const top = n => [n.x, n.y]
const bot = n => [n.x, n.y + n.h]
function elbow(a, b) {
  const A = N[a], B = N[b], p = bot(A), q = top(B)
  if (A.x === B.x) return [p, q]
  const mid = (p[1] + q[1]) / 2
  return [p, [p[0], mid], [q[0], mid], q]
}
const EDGES = [
  ['ENTRY', 'FILTER'], ['FILTER', 'W1'], ['W1', 'WAIT1'], ['WAIT1', 'SPLIT1'],
  ['SPLIT1', 'WP1', 'Yes'], ['SPLIT1', 'WB1', 'No'],
  ['WP1', 'WAITP1'], ['WAITP1', 'WP2'], ['WP2', 'WAITP2'], ['WAITP2', 'WP3'], ['WP3', 'WAIT5'],
  ['WB1', 'SPLITB'], ['SPLITB', 'WB2', 'No'], ['WB2', 'WAITB'], ['WAITB', 'WB3'], ['WB3', 'WAIT5'],
  ['WAIT5', 'W5'], ['W5', 'WAIT9'], ['WAIT9', 'SPLIT9'], ['SPLIT9', 'HIDDEN'], ['SPLIT9', 'NURT'], ['SPLIT9', 'LOW'],
].map(([a, b, label]) => ({ a, b, label, pts: elbow(a, b) }))
// the jump from the brand path to the objections email, through the gap between the columns
EDGES.push({ a: 'SPLITB', b: 'WP2', label: 'Yes', pts: [[215, 396], [210, 396], [210, 455], [205, 455]] })
function labelAt(e) {
  if (e.a === 'SPLITB' && e.b === 'WP2') return { x: 199, y: 426 }
  if (e.pts.length === 2) return { x: e.pts[0][0] + 16, y: (e.pts[0][1] + e.pts[1][1]) / 2 + 4 }
  return { x: (e.pts[1][0] + e.pts[2][0]) / 2 + (e.b === 'WP1' ? -20 : 20), y: e.pts[1][1] - 4 }
}
const EDGE = Object.fromEntries(EDGES.map(e => [e.a + '>' + e.b, e]))
const NEXT = {}
EDGES.forEach(e => (NEXT[e.a] ||= []).push(e.b))

function pathNodes(a, b) { // breadth-first search through the flow graph
  if (a === b) return [a]
  const prev = { [a]: null }, q = [a]
  while (q.length) {
    const n = q.shift()
    for (const m of NEXT[n] || []) if (!(m in prev)) { prev[m] = n; q.push(m); if (m === b) { const out = [b]; let k = b; while (prev[k]) { k = prev[k]; out.unshift(k) } return out } }
  }
  return [a, b]
}
function polyFor(nodes) {
  const pts = []
  for (let i = 0; i < nodes.length - 1; i++) {
    const e = EDGE[nodes[i] + '>' + nodes[i + 1]]
    const seg = e ? e.pts : [bot(N[nodes[i]]), top(N[nodes[i + 1]])]
    if (i === 0) pts.push([N[nodes[0]].x, N[nodes[0]].y + N[nodes[0]].h / 2])
    pts.push(...seg)
    pts.push([N[nodes[i + 1]].x, N[nodes[i + 1]].y + N[nodes[i + 1]].h / 2])
  }
  if (nodes.length === 1) pts.push([N[nodes[0]].x, N[nodes[0]].y + N[nodes[0]].h / 2])
  return pts
}
function toRail(nodeKey) { const n = N[nodeKey]; const y = n.y + n.h / 2; return [[n.x, y], [RAIL.x - 4, y]] }
function measure(pts) { const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return L }
function at(pts, L, d) {
  if (d <= 0) return pts[0]
  const tot = L[L.length - 1]; if (d >= tot) return pts[pts.length - 1]
  let i = 1; while (L[i] < d) i++
  const f = (d - L[i - 1]) / (L[i] - L[i - 1] || 1)
  return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f]
}

// probabilities straight from the data
const pBuy = id => E[id].orders / E[id].sent
const pProduct = M.product_path / M.reached_split
const pSwitch = M.switched / (E.WB1.sent - E.WB1.orders)
const o = M.outcomes, day9 = o.hidden_buyer + o.nurture + o.unengaged
function randomRoute() {
  const stops = ['ENTRY', 'W1']
  const buyAt = k => Math.random() < pBuy(k)
  if (buyAt('W1')) return { stops, buy: 'W1' }
  const branch = Math.random() < pProduct ? ['WP1', 'WP2', 'WP3'] : null
  const seq = branch || (Math.random() < pSwitch ? ['WB1', 'SPLITB', 'WP2', 'WP3'] : ['WB1', 'WB2', 'WB3'])
  for (const k of seq) { stops.push(k); if (E[k] && buyAt(k)) return { stops, buy: k } }
  stops.push('W5'); if (buyAt('W5')) return { stops, buy: 'W5' }
  const r = Math.random() * day9
  stops.push(r < o.hidden_buyer ? 'HIDDEN' : r < o.hidden_buyer + o.nurture ? 'NURT' : 'LOW')
  return { stops }
}
function expand(stops) { const out = [stops[0]]; for (let i = 1; i < stops.length; i++) out.push(...pathNodes(stops[i - 1], stops[i]).slice(1)); return out }

// the three real profiles: waypoints in hours from sign-up
const STORY_COLORS = ['var(--teal)', 'var(--coral)', 'var(--plum)']
const STORIES = S.welcome_stories.map((st, i) => {
  const wp = [{ h: 0, n: 'ENTRY' }]
  let bought = null
  for (const e of st.timeline) {
    if (e.k === 'email' && N[e.p] && e.h <= 400) wp.push({ h: e.h, n: e.p, d: e.d })
    if (e.k === 'placed_order' && !bought) { bought = e.h; break }
  }
  if (!bought) { wp.push({ h: 216, n: 'SPLIT9' }); wp.push({ h: 224, n: st.outcome === 'hidden_buyer' ? 'HIDDEN' : st.outcome === 'unengaged' ? 'LOW' : 'NURT' }) }
  return { ...st, color: STORY_COLORS[i], wp, bought }
})
function storyPos(st, h) {
  const wp = st.wp
  if (st.bought !== null && h >= st.bought) { const last = wp[wp.length - 1].n; const r = toRail(last); const f = Math.min(1, (h - st.bought) / 6); return at(r, measure(r), f * measure(r).at(-1)) }
  let i = 0; while (i < wp.length - 1 && wp[i + 1].h <= h) i++
  if (i === wp.length - 1) { const n = N[wp[i].n]; return [n.x, n.y + n.h / 2] }
  const a = wp[i], b = wp[i + 1]
  const pts = polyFor(pathNodes(a.n, b.n)); const L = measure(pts)
  const f = Math.max(0, Math.min(1, (h - a.h) / (b.h - a.h)))
  return at(pts, L, f * L.at(-1))
}
const STORY_END = 360

const EVENT_TEXT = {
  subscribed: e => `Joins the list from the ${SOURCE_LABEL[e.d]?.toLowerCase() || e.d}`, answered_quiz: e => `Quiz answer: ${e.d}`,
  viewed_product: e => `Views ${PRODUCT[e.p] || e.p}`, added_to_cart: e => `Adds ${PRODUCT[e.p] || e.p} to cart`,
  started_checkout: () => 'Starts checkout', placed_order: e => `Places order ${e.d}`,
}
const PRODUCT = Object.fromEntries(S.products.map(p => [p.id, p.name]))
// time since joining. Emails 2+ send at 10am local, so "4 days 23 hours in" can be the day-5 email
const when = h => { const d = Math.floor(h / 24), hr = Math.floor(h % 24), mi = Math.round((h * 60) % 60); return d ? `${d} day${d > 1 ? 's' : ''} ${hr}h in` : hr ? `${hr}h ${mi}m in` : `${mi} min in` }

export function WelcomeDiagram({ onPick, picked }) {
  const [mode, setMode] = useState('all')
  const [playing, setPlaying] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [clock, setClock] = useState(0)
  const [orders, setOrders] = useState(0)
  const layer = useRef(null)
  const state = useRef({ dots: [], last: 0, spawn: 0, clock: 0 })

  useEffect(() => {
    const g = layer.current; if (!g) return
    g.innerHTML = ''; state.current.dots = []
    let raf
    const NS = 'http://www.w3.org/2000/svg'
    const loop = t => {
      const s = state.current, dt = Math.min(0.05, (t - (s.last || t)) / 1000); s.last = t
      if (mode === 'all') {
        if (playing) {
          s.spawn -= dt
          if (s.spawn <= 0 && s.dots.length < 160) {
            s.spawn = 0.13
            const r = randomRoute(); let pts = polyFor(expand(r.stops))
            if (r.buy) pts = pts.concat(toRail(r.buy).slice(1))
            const c = document.createElementNS(NS, 'circle'); c.setAttribute('r', 3.4); c.setAttribute('fill', 'var(--mut)'); c.setAttribute('opacity', '0.75'); g.appendChild(c)
            s.dots.push({ c, pts, L: measure(pts), d: 0, buy: !!r.buy, buyAt: r.buy ? measure(pts).at(-2) : null, fade: 1 })
          }
          for (const k of s.dots) {
            k.d += 95 * dt
            if (k.buy && k.d >= k.buyAt && !k.marked) { k.marked = true; k.c.setAttribute('fill', 'var(--coral)'); k.c.setAttribute('r', 4.6); k.c.setAttribute('opacity', '1'); setOrders(x => x + 1) }
            if (k.d >= k.L.at(-1)) { k.fade -= dt * 1.4; k.c.setAttribute('opacity', Math.max(0, k.fade).toFixed(2)) }
            const [x, y] = at(k.pts, k.L, k.d); k.c.setAttribute('cx', x.toFixed(1)); k.c.setAttribute('cy', y.toFixed(1))
          }
          s.dots = s.dots.filter(k => { if (k.fade <= 0) { k.c.remove(); return false } return true })
        }
      } else {
        if (playing) { s.clock = Math.min(STORY_END, s.clock + dt * 14); setClock(s.clock); if (s.clock >= STORY_END) setPlaying(false) }
        if (!g.childNodes.length) STORIES.forEach(st => {
          const c = document.createElementNS(NS, 'g')
          c.innerHTML = `<circle r="9" fill="${st.color}" stroke="var(--card)" stroke-width="2"/><text text-anchor="middle" dy="3.5" font-size="10" font-weight="700" fill="var(--card)">${st.name[0]}</text>`
          g.appendChild(c)
        })
        STORIES.forEach((st, i) => { const [x, y] = storyPos(st, s.clock); g.childNodes[i].setAttribute('transform', `translate(${(x + (i - 1) * 7).toFixed(1)},${y.toFixed(1)})`) })
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [mode, playing])

  const scrub = v => { state.current.clock = +v; setClock(+v) }
  const restart = () => { state.current.clock = 0; setClock(0); setOrders(0); setPlaying(true) }

  return (
    <div className="wf">
      <div className="wf-controls">
        <div className="chips" role="group" aria-label="What the dots show" style={{ margin: 0 }}>
          <button className="chip" aria-pressed={mode === 'all'} onClick={() => { setMode('all'); setPlaying(true) }}>All subscribers</button>
          <button className="chip" aria-pressed={mode === 'story'} onClick={() => { setMode('story'); restart() }}>Follow 3 customers</button>
        </div>
        <button className="chip" onClick={() => setPlaying(p => !p)}>{playing ? 'Pause' : 'Play'}</button>
        {mode === 'story' && <button className="chip" onClick={restart}>Restart</button>}
      </div>
      {mode === 'story' && (
        <label className="wf-scrub">{when(clock)}
          <input type="range" min="0" max={STORY_END} step="1" value={Math.round(clock)} onChange={e => { setPlaying(false); scrub(e.target.value) }} aria-label="Time since joining" />
        </label>
      )}
      <div className="wf-grid">
        <div className="wf-svgwrap">
        <p className="note wf-swipe">Swipe sideways to see the whole flow.</p>
        <svg viewBox="0 0 460 940" className="wf-svg" role="img" aria-label="Welcome flow: trigger, filter, five emails on two paths, waits, splits and three outcomes">
          <defs><marker id="ar" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--stone)" /></marker></defs>
          {EDGES.map((e, i) => (
            <g key={i}>
              <polyline points={e.pts.map(p => p.join(',')).join(' ')} fill="none" stroke="var(--stone)" strokeWidth="1.4" markerEnd="url(#ar)" />
              {e.label && <text {...labelAt(e)} fontSize="10.5" fontWeight="700" fill={e.label === 'Yes' ? 'var(--teal)' : 'var(--mut)'} textAnchor="middle">{e.label}</text>}
            </g>
          ))}
          <rect x={RAIL.x - RAIL.w / 2} y={RAIL.y} width={RAIL.w} height={RAIL.h} rx="10" fill="var(--coralbg)" stroke="var(--coral)" strokeDasharray="4 3" />
          <text transform={`translate(${RAIL.x + 4},${RAIL.y + RAIL.h / 2}) rotate(-90)`} textAnchor="middle" fontSize="11.5" fontWeight="700" fill="var(--coral)">Ordered → post-purchase · {fmt(ORDERED)}</text>
          {Object.entries(N).map(([k, n]) => {
            const cls = 'wfn wfn-' + n.kind + (n.id && n.id === picked ? ' on' : '')
            return (
              <g key={k} className={cls} onClick={n.id ? () => onPick(n.id) : undefined} role={n.id ? 'button' : undefined} tabIndex={n.id ? 0 : undefined}
                onKeyDown={n.id ? e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(n.id) } } : undefined} aria-label={n.id ? `${n.t}, show details` : undefined}>
                <rect x={n.x - n.w / 2} y={n.y} width={n.w} height={n.h} rx={n.kind === 'split' ? 18 : n.kind === 'wait' ? 14 : 9} />
                <text x={n.x} y={n.y + (n.s ? n.h / 2 - 3 : n.h / 2 + 4)} textAnchor="middle" className="t">{n.t}</text>
                {n.s && <text x={n.x} y={n.y + n.h / 2 + 12} textAnchor="middle" className="s">{n.s}</text>}
              </g>
            )
          })}
          <g ref={layer} />
        </svg>
        </div>
        <aside className="wf-side">
          {mode === 'all' ? (
            <>
              <h3>Each dot is a subscriber</h3>
              <p>Dots take each path in the same share as the 26,525 subscribers in the data. A dot turns coral when that person orders and leaves for post-purchase.</p>
              <div className="nums" style={{ gridTemplateColumns: 'repeat(2,minmax(0,1fr))' }}>
                <div><b>{pct(M.product_path / M.reached_split, 0)}</b><span>viewed a product by day 1: product path</span></div>
                <div><b>{pct(pSwitch, 0)}</b><span>of the brand path start browsing and switch</span></div>
                <div><b>{pct(ORDERED / M.entered)}</b><span>order within the welcome and education track</span></div>
                <div><b>{fmt(orders)}</b><span>orders in this animation so far</span></div>
              </div>
              <p className="note">Tap any email box to see its goal, subject line and layout.</p>
            </>
          ) : (
            <>
              <h3>Three real profiles from the data</h3>
              {STORIES.map(st => (
                <div key={st.id} className="story" style={{ borderColor: st.color }}>
                  <b style={{ color: st.color }}>{st.name}</b> <span className="note">{st.id} · {st.state} · came from the {SOURCE_LABEL[st.source].toLowerCase()}{st.concern ? `, picked ${st.concern}` : ''}</span>
                  <ul>{storyLines(st).filter(l => l.h <= clock).slice(-4).map((l, i) => <li key={i}><time>{when(l.h)}</time> {l.text}</li>)}</ul>
                </div>
              ))}
              <p className="note">Names are labels. Everything else is these profiles' real records in the dataset.</p>
            </>
          )}
        </aside>
      </div>
    </div>
  )
}

const EMAIL_LABEL = Object.fromEntries(Object.entries(N).filter(([, n]) => n.id).map(([, n]) => [n.id, n.t]))
function storyLines(st) {
  const lines = []
  for (const e of st.timeline) {
    if (e.h > STORY_END) break
    if (e.k === 'email') {
      const nm = EMAIL_LABEL[e.p] || { N1: 'Education: routine basics', N2: 'Education: ingredients 101', C1: 'Cart recovery email 1', C2: 'Cart recovery email 2' }[e.p] || e.p
      if (/^P\d/.test(e.p)) continue
      lines.push({ h: e.h, text: `Email: ${nm} (${e.d})` })
    } else if (EVENT_TEXT[e.k] && e.d !== 'signup session') lines.push({ h: e.h, text: EVENT_TEXT[e.k](e) })
    if (e.k === 'placed_order') { lines.push({ h: e.h + 0.01, text: 'Leaves welcome, enters post-purchase' }); break }
  }
  if (st.bought === null) lines.push({ h: 216, text: `Day 9 split: ${st.outcome === 'nurture' ? 'clicked or browsed, moves to the education track' : st.outcome}` })
  return lines
}

export function WelcomeSources() {
  const max = Math.max(...Object.values(M.sources))
  return Object.entries(M.sources).map(([k, v]) => (
    <div className="bar" key={k}><span>{SOURCE_LABEL[k]}</span><i style={{ width: v / max * 100 + '%' }} /><em>{fmt(v)}</em></div>
  ))
}

export const WELCOME_NUMBERS = { M, ORDERED, pSwitch }
