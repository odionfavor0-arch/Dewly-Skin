import { useEffect, useRef, useState } from 'react'
import S from './data/summary.json'

// Dewly Skin welcome flow: pop-up sign-up -> offer -> one behavioral decision -> three paths.
// Dots are subscribers; every branch share comes from the simulated data (pop-up subscribers).

const M = S.welcome_map
const E = M.emails
const fmt = n => Math.round(n).toLocaleString('en-US')
const pct = (n, d = 1) => (n * 100).toFixed(d) + '%'
const sub = id => E[id] ? `${fmt(E[id].sent)} sent · ${fmt(E[id].orders)} orders` : ''

const CX = 307, AX = 100, BX = 290, CCX = 490
const N = {
  ENTRY: { x: CX, y: 8, w: 360, h: 46, kind: 'entry', t: 'Entry: pop-up sign-up', s: `${fmt(M.entered)} subscribers in 24 months` },
  FILTER: { x: CX, y: 72, w: 360, h: 44, kind: 'filter', t: 'Entry filters: consent given, never ordered', s: 'flow filter checks for an order before every email' },
  W1: { x: CX, y: 136, w: 360, h: 52, kind: 'email', id: 'W1', t: 'Welcome email 1 · Deliver the offer', s: 'straight away · ' + sub('W1') },
  WAIT1: { x: CX, y: 206, w: 170, h: 28, kind: 'wait', t: 'Wait 1 hour' },
  DECIDE: { x: CX, y: 252, w: 420, h: 42, kind: 'decide', t: 'Behavioral decision: what did they do?' },
  PA: { x: AX, y: 330, w: 170, h: 62, kind: 'pathA', t: 'Path A · Browses', s: `viewed, no cart · ${fmt(M.pathA)}` },
  PB: { x: BX, y: 330, w: 170, h: 62, kind: 'pathB', t: 'Path B · Adds to cart', s: `cart or checkout · ${fmt(M.pathB)}` },
  PC: { x: CCX, y: 330, w: 220, h: 62, kind: 'pathC', t: 'Path C · No further action', s: `no browse, no cart · ${fmt(M.pathC)}` },
  WPE: { x: AX, y: 420, w: 170, h: 50, kind: 'email', id: 'WPE', t: 'Product education', s: '1 hour after browsing' },
  C1: { x: BX, y: 420, w: 170, h: 50, kind: 'cart', id: 'C1', t: 'Cart reminder', s: 'cart flow · 1 hour later' },
  WBE: { x: CCX, y: 420, w: 220, h: 50, kind: 'email', id: 'WBE', t: 'Brand education: a myth', s: 'same day, 5 hours in' },
  WAITA: { x: AX, y: 488, w: 160, h: 28, kind: 'wait', t: 'Wait until 10am next day' },
  WAITB: { x: BX, y: 488, w: 160, h: 28, kind: 'wait', t: 'Wait 1 day' },
  WAITC: { x: CCX, y: 488, w: 180, h: 28, kind: 'wait', t: 'Wait until 10am next day' },
  SPLITA: { x: AX, y: 534, w: 160, h: 38, kind: 'split', t: 'Added to cart?' },
  C2: { x: BX, y: 534, w: 170, h: 50, kind: 'cart', id: 'C2', t: 'Reassurance + objections', s: 'cart flow · day 1' },
  SPLITC: { x: CCX, y: 534, w: 200, h: 38, kind: 'split', t: 'Clicked the brand email?' },
  WPO: { x: AX, y: 604, w: 170, h: 50, kind: 'email', id: 'WPO', t: 'Objections + reviews', s: 'plus a cross-sell' },
  WAITB2: { x: BX, y: 604, w: 160, h: 28, kind: 'wait', t: 'Wait 2 days' },
  WOH: { x: 435, y: 604, w: 108, h: 50, kind: 'email', id: 'WOH', t: 'Objection handling', s: 'tap to answer' },
  WNA: { x: 547, y: 604, w: 108, h: 50, kind: 'email', id: 'WNA', t: 'A new angle', s: 'shop by concern' },
  C3: { x: BX, y: 650, w: 170, h: 50, kind: 'cart', id: 'C3', t: 'Last reminder', s: 'cart flow · day 3' },
  SERIES: { x: CX, y: 730, w: 440, h: 32, kind: 'head', t: 'No order yet: welcome nurture series, inside 10 days' },
  S2: { x: CX, y: 780, w: 360, h: 46, kind: 'email', id: 'S2', t: 'Day 2 · Problem to solution', s: sub('S2') },
  S3: { x: CX, y: 836, w: 360, h: 46, kind: 'email', id: 'S3', t: 'Day 4 · Positioning', s: sub('S3') },
  S4: { x: CX, y: 892, w: 360, h: 46, kind: 'email', id: 'S4', t: 'Day 5 · Relationship: brand story', s: sub('S4') },
  S5: { x: CX, y: 948, w: 360, h: 46, kind: 'email', id: 'S5', t: 'Day 7 · Proof: one strong review', s: sub('S5') },
  S6: { x: CX, y: 1004, w: 360, h: 46, kind: 'email', id: 'S6', t: 'Day 9 · Offer reminder', s: sub('S6') },
  WAIT10: { x: CX, y: 1068, w: 210, h: 28, kind: 'wait', t: 'Day 10: code expires' },
  SPLIT10: { x: CX, y: 1114, w: 260, h: 38, kind: 'split', t: 'How engaged were they?' },
  HIDDEN: { x: 120, y: 1180, w: 170, h: 56, kind: 'out', t: '3+ site visits', s: `${fmt(M.outcomes.hidden_buyer)} hidden buyers` },
  ENG: { x: CX, y: 1180, w: 170, h: 56, kind: 'out', t: 'Clicked or visited', s: `${fmt(M.outcomes.engaged)} to campaigns` },
  LOW: { x: 494, y: 1180, w: 170, h: 56, kind: 'out', t: 'Never engaged', s: `${fmt(M.outcomes.unengaged)} low frequency` },
}
const RAIL = { x: 624, y: 136, w: 28, h: 920 }

const top = n => [n.x, n.y]
const bot = n => [n.x, n.y + n.h]
const mid = n => [n.x, n.y + n.h / 2]
function elbow(a, b) {
  const A = N[a], B = N[b], p = bot(A), q = top(B)
  if (A.x === B.x) return [p, q]
  const m = (p[1] + q[1]) / 2
  return [p, [p[0], m], [q[0], m], q]
}
const EDGES = [
  ['ENTRY', 'FILTER'], ['FILTER', 'W1'], ['W1', 'WAIT1'], ['WAIT1', 'DECIDE'],
  ['DECIDE', 'PA'], ['DECIDE', 'PB'], ['DECIDE', 'PC'],
  ['PA', 'WPE'], ['WPE', 'WAITA'], ['WAITA', 'SPLITA'], ['SPLITA', 'WPO', 'No', fmt(M.A_objections)],
  ['PB', 'C1'], ['C1', 'WAITB'], ['WAITB', 'C2'], ['C2', 'WAITB2'], ['WAITB2', 'C3'],
  ['PC', 'WBE'], ['WBE', 'WAITC'], ['WAITC', 'SPLITC'], ['SPLITC', 'WOH', 'Yes', fmt(M.C_engaged)], ['SPLITC', 'WNA', 'No', fmt(M.C_new_angle)],
  ['WPO', 'SERIES'], ['C3', 'SERIES'], ['WOH', 'SERIES'], ['WNA', 'SERIES'],
  ['SERIES', 'S2'], ['S2', 'S3'], ['S3', 'S4'], ['S4', 'S5'], ['S5', 'S6'], ['S6', 'WAIT10'], ['WAIT10', 'SPLIT10'],
  ['SPLIT10', 'HIDDEN'], ['SPLIT10', 'ENG'], ['SPLIT10', 'LOW'],
].map(([a, b, label, n]) => ({ a, b, label, n, pts: elbow(a, b) }))
// Path A shoppers who add to cart move across to the cart flow
const A_TO_B = { a: 'SPLITA', b: 'C2', label: 'Yes', n: fmt(M.A_to_cart), pts: [[N.SPLITA.x + N.SPLITA.w / 2, 553], [N.C2.x - N.C2.w / 2 - 2, 553]] }
EDGES.push(A_TO_B)
const EDGE = Object.fromEntries(EDGES.map(e => [e.a + '>' + e.b, e]))
const NEXT = {}
EDGES.forEach(e => (NEXT[e.a] ||= []).push(e.b))

function pathNodes(a, b) {
  if (a === b) return [a]
  const prev = { [a]: null }, q = [a]
  while (q.length) {
    const n = q.shift()
    for (const m of NEXT[n] || []) if (!(m in prev)) {
      prev[m] = n; q.push(m)
      if (m === b) { const out = [b]; let k = b; while (prev[k]) { k = prev[k]; out.unshift(k) } return out }
    }
  }
  return null
}
function polyFor(nodes) {
  const pts = [mid(N[nodes[0]])]
  for (let i = 0; i < nodes.length - 1; i++) {
    const e = EDGE[nodes[i] + '>' + nodes[i + 1]]
    pts.push(...(e ? e.pts : [bot(N[nodes[i]]), top(N[nodes[i + 1]])]), mid(N[nodes[i + 1]]))
  }
  return pts
}
const toRail = p => [p, [RAIL.x - 2, p[1]]]
function measure(pts) { const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return L }
function at(pts, L, d) {
  if (d <= 0) return pts[0]
  if (d >= L.at(-1)) return pts.at(-1)
  let i = 1; while (L[i] < d) i++
  const f = (d - L[i - 1]) / (L[i] - L[i - 1] || 1)
  return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f]
}

// branch shares straight from the data
const pBuy = id => (E[id] ? E[id].orders / E[id].sent : 0)
const decided = M.pathA + M.pathB + M.pathC
const pA = M.pathA / decided, pB = M.pathB / decided
const pAtoB = M.A_to_cart / (M.A_to_cart + M.A_objections)
const pEngaged = M.C_engaged / (M.C_engaged + M.C_new_angle)
const pBbuy = M.pathB_bought / M.pathB
const o = M.outcomes, day10 = o.hidden_buyer + o.engaged + o.unengaged
const ORDERED = o.bought
function randomRoute() {
  const stops = ['ENTRY', 'W1']
  const buy = k => Math.random() < pBuy(k)
  if (Math.random() < M.bought_first_hour / M.entered) return { stops, end: 'buy' }
  const r = Math.random()
  if (r < pA) {
    stops.push('WPE'); if (buy('WPE')) return { stops, end: 'buy' }
    stops.push('SPLITA')
    if (Math.random() < pAtoB) { stops.push('C2', 'C3') }
    else { stops.push('WPO'); if (buy('WPO')) return { stops, end: 'buy' } }
  } else if (r < pA + pB) {
    stops.push('C1')
    if (Math.random() < pBbuy) { const k = Math.random(); if (k < 0.6) return { stops, end: 'buy' }; stops.push(k < 0.85 ? 'C2' : 'C3'); return { stops, end: 'buy' } }
    stops.push('C3')
  } else {
    stops.push('WBE'); if (buy('WBE')) return { stops, end: 'buy' }
    const k = Math.random() < pEngaged ? 'WOH' : 'WNA'
    stops.push(k); if (buy(k)) return { stops, end: 'buy' }
  }
  for (const k of ['S2', 'S3', 'S4', 'S5', 'S6']) { stops.push(k); if (buy(k)) return { stops, end: 'buy' } }
  const q = Math.random() * day10
  stops.push(q < o.hidden_buyer ? 'HIDDEN' : q < o.hidden_buyer + o.engaged ? 'ENG' : 'LOW')
  return { stops }
}
function routePoints(r) {
  const nodes = [r.stops[0]]
  for (let i = 1; i < r.stops.length; i++) nodes.push(...pathNodes(r.stops[i - 1], r.stops[i]).slice(1))
  let pts = polyFor(nodes)
  if (r.end === 'buy') pts = pts.concat(toRail(pts.at(-1)).slice(1))
  return pts
}

// three real pop-up subscribers, one per path
const STORY_COLORS = ['var(--teal)', 'var(--coral)', 'var(--plum)']
const STORY_END = 264
const CART_NODE = { C1: 'C1', C2: 'C2', C3: 'C3', K1: 'C1', K2: 'C2', K3: 'C3' }
const PATH_NAME = { product: 'Path A · browses', cart: 'Path B · adds to cart', brand: 'Path C · no further action' }
const STORIES = S.welcome_stories.map((st, i) => {
  const wp = [{ h: 0, n: 'ENTRY' }]
  let bought = null
  for (const e of st.timeline) {
    const node = e.k === 'email' ? (N[e.p] && e.f === 'welcome' ? e.p : CART_NODE[e.p]) : null
    if (node && wp.at(-1).n !== node) wp.push({ h: e.h, n: node })
    if (e.k === 'placed_order') { bought = e.h; break }
  }
  if (bought === null) { wp.push({ h: 240, n: 'SPLIT10' }); wp.push({ h: 246, n: st.outcome === 'hidden_buyer' ? 'HIDDEN' : st.outcome === 'unengaged' ? 'LOW' : 'ENG' }) }
  return { ...st, color: STORY_COLORS[i], wp, bought }
})
function storyPos(st, h) {
  const wp = st.wp
  let i = 0; while (i < wp.length - 1 && wp[i + 1].h <= h) i++
  const here = mid(N[wp[i].n])
  if (st.bought !== null && h >= st.bought) { const r = toRail(here); const f = Math.min(1, (h - st.bought) / 6); return at(r, measure(r), f * measure(r).at(-1)) }
  if (i === wp.length - 1) return here
  const a = wp[i], b = wp[i + 1]
  const path = pathNodes(a.n, b.n)
  const pts = path ? polyFor(path) : [here, mid(N[b.n])]
  const L = measure(pts)
  const f = Math.max(0, Math.min(1, (h - a.h) / (b.h - a.h)))
  return at(pts, L, f * L.at(-1))
}

const PRODUCT = Object.fromEntries(S.products.map(p => [p.id, p.name]))
const EMAIL_LABEL = Object.fromEntries(Object.values(N).filter(n => n.id).map(n => [n.id, n.t.replace(/^Welcome email 1 · /, 'Welcome email 1: ')]))
const RECOVERY = { C1: 'Cart reminder', C2: 'Cart: reassurance + objections', C3: 'Cart: last reminder', K1: 'Checkout reminder', K2: 'Checkout: shipping and returns', K3: 'Checkout: last reminder' }
const when = h => { const d = Math.floor(h / 24), hr = Math.floor(h % 24), mi = Math.round((h * 60) % 60); return d ? `${d} day${d > 1 ? 's' : ''} ${hr}h in` : hr ? `${hr}h ${mi}m in` : `${mi} min in` }
function storyLines(st) {
  const lines = []
  for (const e of st.timeline) {
    if (e.h > STORY_END) break
    if (e.k === 'email') {
      if (e.f === 'welcome') lines.push({ h: e.h, text: `${EMAIL_LABEL[e.p] || e.p} (${e.d})` })
      else if (RECOVERY[e.p]) lines.push({ h: e.h, text: `${RECOVERY[e.p]} (${e.d}). Welcome waits.` })
    } else if (e.k === 'viewed_product' && e.d !== 'signup session') lines.push({ h: e.h, text: `Views ${PRODUCT[e.p] || e.p}` })
    else if (e.k === 'added_to_cart' && !e.d) lines.push({ h: e.h, text: `Adds ${PRODUCT[e.p] || e.p} to cart` })
    else if (e.k === 'answered_quiz') lines.push({ h: e.h, text: `Skin concern saved: ${e.d}` })
    else if (e.k === 'placed_order') {
      lines.push({ h: e.h, text: `First order (${e.d}). Leaves welcome for post-purchase${st.second_order_days ? `, and orders again on day ${Math.round(st.second_order_days)}` : ''}.` })
      break
    }
  }
  return lines
}

export function WelcomeDiagram({ onPick, picked }) {
  const [mode, setMode] = useState('all')
  const [playing, setPlaying] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [clock, setClock] = useState(0)
  const [counts, setCounts] = useState(0)
  const layer = useRef(null)
  const state = useRef({ dots: [], last: 0, spawn: 0, clock: 0 })

  useEffect(() => {
    const g = layer.current; if (!g) return
    g.innerHTML = ''; state.current.dots = []; state.current.last = 0
    const NS = 'http://www.w3.org/2000/svg'
    let raf
    const loop = t => {
      const s = state.current, dt = Math.min(0.05, (t - (s.last || t)) / 1000); s.last = t
      if (mode === 'all' && playing) {
        s.spawn -= dt
        if (s.spawn <= 0 && s.dots.length < 170) {
          s.spawn = 0.12
          const r = randomRoute(), pts = routePoints(r), L = measure(pts)
          const c = document.createElementNS(NS, 'circle'); c.setAttribute('r', 3.6); c.setAttribute('fill', 'var(--stone)'); g.appendChild(c)
          s.dots.push({ c, pts, L, d: 0, end: r.end, turnAt: r.end ? L.at(-2) : null, fade: 1 })
        }
        for (const k of s.dots) {
          k.d += 105 * dt
          if (k.end && !k.marked && k.d >= k.turnAt) { k.marked = true; k.c.setAttribute('fill', 'var(--coral)'); k.c.setAttribute('r', 4.8); setCounts(x => x + 1) }
          if (k.d >= k.L.at(-1)) { k.fade -= dt * 1.5; k.c.setAttribute('opacity', Math.max(0, k.fade).toFixed(2)) }
          const [x, y] = at(k.pts, k.L, k.d); k.c.setAttribute('cx', x.toFixed(1)); k.c.setAttribute('cy', y.toFixed(1))
        }
        s.dots = s.dots.filter(k => (k.fade > 0) || (k.c.remove(), false))
      }
      if (mode === 'story') {
        if (playing) { s.clock = Math.min(STORY_END, s.clock + dt * 11); setClock(s.clock); if (s.clock >= STORY_END) setPlaying(false) }
        if (!g.childNodes.length) STORIES.forEach(st => {
          const c = document.createElementNS(NS, 'g')
          c.innerHTML = `<circle r="10" fill="${st.color}" stroke="var(--card)" stroke-width="2"/><text text-anchor="middle" dy="3.8" font-size="11" font-weight="700" fill="var(--card)">${st.name[0]}</text>`
          g.appendChild(c)
        })
        STORIES.forEach((st, i) => { const [x, y] = storyPos(st, s.clock); g.childNodes[i]?.setAttribute('transform', `translate(${(x + (i - 1) * 9).toFixed(1)},${y.toFixed(1)})`) })
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [mode, playing])

  const restart = () => { state.current.clock = 0; setClock(0); setCounts(0); setPlaying(true) }
  const scrub = v => { setPlaying(false); state.current.clock = +v; setClock(+v) }
  const labelPos = e => e === A_TO_B ? { x: 184, y: 547 } : e.pts.length === 2 ? { x: e.pts[0][0] + 18, y: (e.pts[0][1] + e.pts[1][1]) / 2 + 4 } : { x: (e.pts[1][0] + e.pts[2][0]) / 2, y: e.pts[1][1] - 5 }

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
          <input type="range" min="0" max={STORY_END} step="1" value={Math.round(clock)} onChange={e => scrub(e.target.value)} aria-label="Time since joining" />
        </label>
      )}
      <div className="wf-grid">
        <div className="wf-svgwrap">
          <p className="note wf-swipe">Swipe sideways to see the whole flow.</p>
          <svg viewBox="0 0 650 1250" className="wf-svg" role="img" aria-label="Welcome flow: pop-up sign-up, offer email, a one-hour behavioral decision into three paths (browses, adds to cart, no further action), then the nurture series, with an exit to post-purchase on order">
            <defs><marker id="ar" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--stone)" /></marker></defs>
            <rect x={RAIL.x - RAIL.w / 2} y={RAIL.y} width={RAIL.w} height={RAIL.h} rx="10" fill="var(--coralbg)" stroke="var(--coral)" strokeDasharray="4 3" />
            <text transform={`translate(${RAIL.x + 4},${RAIL.y + RAIL.h / 2}) rotate(-90)`} textAnchor="middle" fontSize="11.5" fontWeight="700" fill="var(--coral)">Exit at any step: order → post-purchase, toward the second order · {fmt(ORDERED)} ordered · {fmt(M.second_order)} ordered again</text>
            {EDGES.map((e, i) => (
              <g key={i}>
                <polyline points={e.pts.map(p => p.join(',')).join(' ')} fill="none" stroke={e === A_TO_B ? 'var(--coral)' : 'var(--stone)'} strokeWidth="1.4" markerEnd="url(#ar)" />
                {e.label && <text textAnchor={e === A_TO_B ? 'start' : 'middle'} {...labelPos(e)} fontSize="10.5" fontWeight="700" fill={e.label === 'Yes' ? 'var(--teal)' : 'var(--mut)'}>{e === A_TO_B ? e.label : `${e.label} · ${e.n}`}</text>}
              </g>
            ))}
            {Object.entries(N).map(([k, n]) => (
              <g key={k} className={'wfn wfn-' + n.kind + (n.id && n.id === picked ? ' on' : '')} onClick={n.id ? () => onPick(n.id) : undefined}
                role={n.id ? 'button' : undefined} tabIndex={n.id ? 0 : undefined} aria-label={n.id ? `${n.t}, show the email` : undefined}
                onKeyDown={n.id ? e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(n.id) } } : undefined}>
                <rect x={n.x - n.w / 2} y={n.y} width={n.w} height={n.h} rx={n.kind === 'split' || n.kind === 'decide' ? 19 : n.kind === 'wait' ? 14 : 9} />
                <text x={n.x} y={n.y + (n.s ? n.h / 2 - 3 : n.h / 2 + 4)} textAnchor="middle" className={'t' + (n.w < 120 ? ' sm' : '')}>{n.t}</text>
                {n.s && <text x={n.x} y={n.y + n.h / 2 + 13} textAnchor="middle" className="s">{n.s}</text>}
              </g>
            ))}
            <g ref={layer} />
          </svg>
        </div>
        <aside className="wf-side">
          {mode === 'all' ? (
            <>
              <h3>Each dot is a pop-up subscriber</h3>
              <p>Dots take each path in the same share as the {fmt(M.entered)} pop-up subscribers in the data. A dot turns coral when that person orders, and leaves for post-purchase.</p>
              <div className="nums" style={{ gridTemplateColumns: 'repeat(2,minmax(0,1fr))' }}>
                <div><b>{pct(M.pathA_bought / M.pathA)}</b><span>of Path A (browsers) ordered</span></div>
                <div><b>{pct(M.pathB_bought / M.pathB)}</b><span>of Path B (cart) ordered</span></div>
                <div><b>{pct(M.pathC_bought / M.pathC)}</b><span>of Path C (no action) ordered</span></div>
                <div><b>{pct(ORDERED / M.entered)}</b><span>of all pop-up subscribers ordered in 10 days</span></div>
              </div>
              <p className="note">{fmt(counts)} orders in this animation so far. Tap any email box to read it below.</p>
            </>
          ) : (
            <>
              <h3>One real customer on each path</h3>
              {STORIES.map(st => (
                <div key={st.id} className="story" style={{ borderColor: st.color }}>
                  <b style={{ color: st.color }}>{st.name}</b> <span className="note">{PATH_NAME[st.path]} · {st.id} · {st.state}</span>
                  <ul>{storyLines(st).filter(l => l.h <= clock).slice(-4).map((l, i) => <li key={i}><time>{when(l.h)}</time> {l.text}</li>)}</ul>
                </div>
              ))}
              <p className="note">Names are labels. Everything else is these subscribers' real records in the dataset.</p>
            </>
          )}
        </aside>
      </div>
    </div>
  )
}

export const WELCOME_NUMBERS = { M, ORDERED }
