import { useEffect, useRef, useState } from 'react'
import S from './data/summary.json'

// Welcome flow drawn as it runs: it reacts to what each subscriber does.
// Dots are subscribers; every branch share comes from the simulated data.

const M = S.welcome_map
const E = M.emails
const fmt = n => Math.round(n).toLocaleString('en-US')
const pct = (n, d = 1) => (n * 100).toFixed(d) + '%'
const SOURCE_LABEL = { popup: 'Website pop-up', quiz: 'Skin quiz', social_lead_ad: 'Meta and TikTok lead ads', giveaway: 'Giveaway', webinar: 'Live skin class' }
const sub = id => E[id] ? `${fmt(E[id].sent)} sent · ${fmt(E[id].orders)} orders` : ''

const CX = 262
const N = {
  ENTRY: { x: CX, y: 8, w: 290, h: 42, kind: 'entry', t: 'Joins the list', s: `${fmt(M.entered)} people from 5 sources` },
  FILTER: { x: CX, y: 66, w: 290, h: 42, kind: 'filter', t: 'Filter: never ordered, not an import', s: 'checked again before every email' },
  W1: { x: CX, y: 124, w: 290, h: 46, kind: 'email', id: 'W1', t: 'Email 1 · The offer, code at the top', s: 'straight away · ' + sub('W1') },
  WAIT1: { x: CX, y: 188, w: 170, h: 28, kind: 'wait', t: 'Wait 1 hour' },
  SPLIT1: { x: CX, y: 234, w: 250, h: 36, kind: 'split', t: 'Browsing the site right now?' },
  WPE: { x: 140, y: 302, w: 190, h: 50, kind: 'email', id: 'WPE', t: 'Product education', s: '1 hour after browsing' },
  WBE: { x: 368, y: 302, w: 230, h: 50, kind: 'email', id: 'WBE', t: 'Brand education: a myth', s: 'same day, 5 hours in' },
  WAITL: { x: 140, y: 370, w: 170, h: 28, kind: 'wait', t: 'Wait until 10am next day' },
  WAITR: { x: 368, y: 370, w: 170, h: 28, kind: 'wait', t: 'Wait until 10am next day' },
  SPLITC: { x: 140, y: 418, w: 180, h: 36, kind: 'split', t: 'Added to cart?' },
  SPLITE: { x: 368, y: 418, w: 230, h: 36, kind: 'split', t: 'Clicked the brand email?' },
  WPO: { x: 140, y: 488, w: 190, h: 50, kind: 'email', id: 'WPO', t: 'Objections + reviews', s: 'plus a cross-sell' },
  WOH: { x: 305, y: 488, w: 118, h: 50, kind: 'email', id: 'WOH', t: 'Objection handling', s: 'tap to answer' },
  WNA: { x: 431, y: 488, w: 118, h: 50, kind: 'email', id: 'WNA', t: 'A new angle', s: 'shop by concern' },
  SERIES: { x: CX, y: 574, w: 320, h: 30, kind: 'head', t: 'No order yet: the series, inside 10 days' },
  S2: { x: CX, y: 622, w: 290, h: 44, kind: 'email', id: 'S2', t: 'Day 2 · Problem to solution', s: sub('S2') },
  S3: { x: CX, y: 680, w: 290, h: 44, kind: 'email', id: 'S3', t: 'Day 4 · Positioning', s: sub('S3') },
  S4: { x: CX, y: 738, w: 290, h: 44, kind: 'email', id: 'S4', t: 'Day 5 · Relationship: brand story', s: sub('S4') },
  S5: { x: CX, y: 796, w: 290, h: 44, kind: 'email', id: 'S5', t: 'Day 7 · Proof: one strong review', s: sub('S5') },
  S6: { x: CX, y: 854, w: 290, h: 44, kind: 'email', id: 'S6', t: 'Day 9 · Offer reminder', s: sub('S6') },
  WAIT10: { x: CX, y: 918, w: 210, h: 28, kind: 'wait', t: 'Day 10: code expires' },
  SPLIT10: { x: CX, y: 964, w: 250, h: 36, kind: 'split', t: 'How engaged were they?' },
  HIDDEN: { x: 95, y: 1032, w: 158, h: 56, kind: 'out', t: '3+ site visits', s: `${fmt(M.outcomes.hidden_buyer)} hidden buyers` },
  ENG: { x: CX, y: 1032, w: 158, h: 56, kind: 'out', t: 'Clicked or visited', s: `${fmt(M.outcomes.engaged)} to campaigns` },
  LOW: { x: 429, y: 1032, w: 158, h: 56, kind: 'out', t: 'Never engaged', s: `${fmt(M.outcomes.unengaged)} low frequency` },
}
const RAIL_L = { x: 20, y: 300, w: 30, h: 600 }
const RAIL_R = { x: 503, y: 124, w: 30, h: 776 }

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
  ['ENTRY', 'FILTER'], ['FILTER', 'W1'], ['W1', 'WAIT1'], ['WAIT1', 'SPLIT1'],
  ['SPLIT1', 'WPE', 'Yes', `${fmt(M.product)}`], ['SPLIT1', 'WBE', 'No', `${fmt(M.brand)}`],
  ['WPE', 'WAITL'], ['WAITL', 'SPLITC'], ['SPLITC', 'WPO', 'No', `${fmt(M.product_to_objections)}`],
  ['WBE', 'WAITR'], ['WAITR', 'SPLITE'], ['SPLITE', 'WOH', 'Yes', `${fmt(M.brand_engaged)}`], ['SPLITE', 'WNA', 'No', `${fmt(M.brand_new_angle)}`],
  ['WPO', 'SERIES'], ['WOH', 'SERIES'], ['WNA', 'SERIES'],
  ['SERIES', 'S2'], ['S2', 'S3'], ['S3', 'S4'], ['S4', 'S5'], ['S5', 'S6'], ['S6', 'WAIT10'], ['WAIT10', 'SPLIT10'],
  ['SPLIT10', 'HIDDEN'], ['SPLIT10', 'ENG'], ['SPLIT10', 'LOW'],
].map(([a, b, label, n]) => ({ a, b, label, n, pts: elbow(a, b) }))
const CART_EDGE = { a: 'SPLITC', b: 'RAILL', label: 'Yes', n: fmt(M.product_to_cart), pts: [[N.SPLITC.x - N.SPLITC.w / 2, 436], [RAIL_L.x + RAIL_L.w / 2 + 2, 436]] }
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
const toRight = p => [p, [RAIL_R.x - 2, p[1]]]
function measure(pts) { const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return L }
function at(pts, L, d) {
  if (d <= 0) return pts[0]
  if (d >= L.at(-1)) return pts.at(-1)
  let i = 1; while (L[i] < d) i++
  const f = (d - L[i - 1]) / (L[i] - L[i - 1] || 1)
  return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f]
}

// branch shares straight from the data
const pBuy = id => E[id].orders / E[id].sent
const pProduct = M.product / M.after_w1
const pCart = M.product_to_cart / (M.product_to_cart + M.product_to_objections)
const pEngaged = M.brand_engaged / (M.brand_engaged + M.brand_new_angle)
const o = M.outcomes, day10 = o.hidden_buyer + o.engaged + o.unengaged
const ORDERED = o.bought
function randomRoute() {
  const stops = ['ENTRY', 'W1']
  const buy = k => Math.random() < pBuy(k)
  if (buy('W1')) return { stops, end: 'buy' }
  if (Math.random() < pProduct) {
    stops.push('WPE'); if (buy('WPE')) return { stops, end: 'buy' }
    stops.push('SPLITC'); if (Math.random() < pCart) return { stops, end: 'handoff' }
    stops.push('WPO'); if (buy('WPO')) return { stops, end: 'buy' }
  } else {
    stops.push('WBE'); if (buy('WBE')) return { stops, end: 'buy' }
    const k = Math.random() < pEngaged ? 'WOH' : 'WNA'
    stops.push(k); if (buy(k)) return { stops, end: 'buy' }
  }
  for (const k of ['S2', 'S3', 'S4', 'S5', 'S6']) { stops.push(k); if (buy(k)) return { stops, end: 'buy' } }
  const r = Math.random() * day10
  stops.push(r < o.hidden_buyer ? 'HIDDEN' : r < o.hidden_buyer + o.engaged ? 'ENG' : 'LOW')
  return { stops }
}
function routePoints(r) {
  const nodes = [r.stops[0]]
  for (let i = 1; i < r.stops.length; i++) nodes.push(...pathNodes(r.stops[i - 1], r.stops[i]).slice(1))
  let pts = polyFor(nodes)
  if (r.end === 'buy') pts = pts.concat(toRight(pts.at(-1)).slice(1))
  if (r.end === 'handoff') pts = pts.concat(CART_EDGE.pts, [[RAIL_L.x + 2, 436]])
  return pts
}

// three real profiles: their timeline becomes waypoints (hours after joining)
const STORY_COLORS = ['var(--teal)', 'var(--coral)', 'var(--plum)']
const STORY_END = 264
const STORIES = S.welcome_stories.map((st, i) => {
  const wp = [{ h: 0, n: 'ENTRY' }]
  let bought = null
  for (const e of st.timeline) {
    if (e.k === 'email' && N[e.p]) wp.push({ h: e.h, n: e.p })
    else if (e.k === 'email' && e.f && e.f !== 'welcome' && e.h < 240 && wp.at(-1).n !== 'RAILL' && !/^[PRXV]\d/.test(e.p)) wp.push({ h: e.h, n: 'RAILL' })
    if (e.k === 'placed_order') { bought = e.h; break }
  }
  if (bought === null) { wp.push({ h: 240, n: 'SPLIT10' }); wp.push({ h: 246, n: st.outcome === 'hidden_buyer' ? 'HIDDEN' : st.outcome === 'unengaged' ? 'LOW' : 'ENG' }) }
  return { ...st, color: STORY_COLORS[i], wp, bought }
})
const GAPS = [286, 362, 410, 470, 560, 612, 672, 730, 788, 846, 908]
const gapAbove = y => GAPS.filter(g => g < y).at(-1) ?? 286
function wpPoint(w, prev) { return w.n === 'RAILL' ? [RAIL_L.x + 2, prev ? gapAbove(prev[1]) : 436] : mid(N[w.n]) }
function storyPos(st, h) {
  const wp = st.wp
  let i = 0; while (i < wp.length - 1 && wp[i + 1].h <= h) i++
  let prevPt = null
  for (let k = 0; k <= i; k++) prevPt = wpPoint(wp[k], prevPt)
  if (st.bought !== null && h >= st.bought) { const r = toRight(prevPt); const f = Math.min(1, (h - st.bought) / 6); return at(r, measure(r), f * measure(r).at(-1)) }
  if (i === wp.length - 1) return prevPt
  const a = wp[i], b = wp[i + 1]
  const path = a.n !== 'RAILL' && b.n !== 'RAILL' ? pathNodes(a.n, b.n) : null
  // going to the hand-off rail: rise to the nearest gap between rows, then go left, so the dot never crosses an email box
  const pts = path ? polyFor(path) : b.n === 'RAILL' ? [prevPt, [prevPt[0], gapAbove(prevPt[1])], [RAIL_L.x + 2, gapAbove(prevPt[1])]] : [prevPt, wpPoint(b, prevPt)]
  const L = measure(pts)
  const f = Math.max(0, Math.min(1, (h - a.h) / (b.h - a.h)))
  return at(pts, L, f * L.at(-1))
}

const PRODUCT = Object.fromEntries(S.products.map(p => [p.id, p.name]))
const EMAIL_LABEL = Object.fromEntries(Object.values(N).filter(n => n.id).map(n => [n.id, n.t.replace(/^Email 1 · /, '')]))
const FLOW_LABEL = { cart: 'cart recovery', checkout: 'checkout recovery', browse: 'browse recovery' }
const when = h => { const d = Math.floor(h / 24), hr = Math.floor(h % 24), mi = Math.round((h * 60) % 60); return d ? `${d} day${d > 1 ? 's' : ''} ${hr}h in` : hr ? `${hr}h ${mi}m in` : `${mi} min in` }
function storyLines(st) {
  const lines = [], seen = new Set()
  for (const e of st.timeline) {
    if (e.h > STORY_END) break
    if (e.k === 'email') {
      if (e.f && e.f !== 'welcome') {
        if (FLOW_LABEL[e.f] && !seen.has(e.f)) { seen.add(e.f); lines.push({ h: e.h, text: `Hands off: ${FLOW_LABEL[e.f]} email (${e.d}). Welcome pauses.` }) }
        continue
      }
      lines.push({ h: e.h, text: `Email: ${EMAIL_LABEL[e.p] || e.p} (${e.d})` })
    } else if (e.k === 'subscribed') lines.push({ h: e.h, text: `Joins from the ${SOURCE_LABEL[e.d]?.toLowerCase() || e.d}` })
    else if (e.k === 'answered_quiz') lines.push({ h: e.h, text: `Skin concern saved: ${e.d}` })
    else if (e.k === 'viewed_product' && e.d !== 'signup session') lines.push({ h: e.h, text: `Views ${PRODUCT[e.p] || e.p}` })
    else if (e.k === 'added_to_cart') lines.push({ h: e.h, text: `Adds ${PRODUCT[e.p] || e.p} to cart` })
    else if (e.k === 'placed_order') { lines.push({ h: e.h, text: `Places order ${e.d}, leaves welcome for post-purchase` }); break }
  }
  if (st.bought === null) lines.push({ h: 240, text: st.outcome === 'hidden_buyer' ? 'Day 10: 3+ visits, flagged as a hidden buyer' : 'Day 10: engaged but no order, moves to campaigns' })
  return lines
}

export function WelcomeDiagram({ onPick, picked }) {
  const [mode, setMode] = useState('all')
  const [playing, setPlaying] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [clock, setClock] = useState(0)
  const [counts, setCounts] = useState({ buy: 0, hand: 0 })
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
          const c = document.createElementNS(NS, 'circle'); c.setAttribute('r', 3.4); c.setAttribute('fill', 'var(--stone)'); g.appendChild(c)
          const turnAt = r.end ? measure(pts.slice(0, pts.length - (r.end === 'buy' ? 1 : 3))).at(-1) : null
          s.dots.push({ c, pts, L, d: 0, end: r.end, turnAt, fade: 1 })
        }
        for (const k of s.dots) {
          k.d += 100 * dt
          if (k.end && !k.marked && k.d >= k.turnAt) {
            k.marked = true
            k.c.setAttribute('fill', k.end === 'buy' ? 'var(--coral)' : 'var(--plum)'); k.c.setAttribute('r', 4.6)
            setCounts(x => k.end === 'buy' ? { ...x, buy: x.buy + 1 } : { ...x, hand: x.hand + 1 })
          }
          if (k.d >= k.L.at(-1)) { k.fade -= dt * 1.5; k.c.setAttribute('opacity', Math.max(0, k.fade).toFixed(2)) }
          const [x, y] = at(k.pts, k.L, k.d); k.c.setAttribute('cx', x.toFixed(1)); k.c.setAttribute('cy', y.toFixed(1))
        }
        s.dots = s.dots.filter(k => (k.fade > 0) || (k.c.remove(), false))
      }
      if (mode === 'story') {
        if (playing) { s.clock = Math.min(STORY_END, s.clock + dt * 11); setClock(s.clock); if (s.clock >= STORY_END) setPlaying(false) }
        if (!g.childNodes.length) STORIES.forEach(st => {
          const c = document.createElementNS(NS, 'g')
          c.innerHTML = `<circle r="9.5" fill="${st.color}" stroke="var(--card)" stroke-width="2"/><text text-anchor="middle" dy="3.6" font-size="10.5" font-weight="700" fill="var(--card)">${st.name[0]}</text>`
          g.appendChild(c)
        })
        STORIES.forEach((st, i) => { const [x, y] = storyPos(st, s.clock); g.childNodes[i]?.setAttribute('transform', `translate(${(x + (i - 1) * 8).toFixed(1)},${y.toFixed(1)})`) })
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [mode, playing])

  const restart = () => { state.current.clock = 0; setClock(0); setCounts({ buy: 0, hand: 0 }); setPlaying(true) }
  const scrub = v => { setPlaying(false); state.current.clock = +v; setClock(+v) }
  const labelPos = e => e === CART_EDGE ? { x: 54, y: 413, textAnchor: 'start' } : e.pts.length === 2 ? { x: (e.pts[0][0] + e.pts[1][0]) / 2, y: e.pts[0][1] - 5 } : { x: (e.pts[1][0] + e.pts[2][0]) / 2, y: e.pts[1][1] - 5 }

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
          <svg viewBox="0 0 520 1100" className="wf-svg" role="img" aria-label="Welcome flow that reacts to behavior: offer, a one-hour check for browsing, a product branch and a brand branch, then a five-email series, with hand-offs to recovery flows and exits on order">
            <defs><marker id="ar" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--stone)" /></marker></defs>
            <rect x={RAIL_L.x - RAIL_L.w / 2} y={RAIL_L.y} width={RAIL_L.w} height={RAIL_L.h} rx="10" fill="var(--blush)" stroke="var(--plum)" strokeDasharray="4 3" />
            <text transform={`translate(${RAIL_L.x + 4},${RAIL_L.y + RAIL_L.h / 2}) rotate(-90)`} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--plum)">Hands off to browse, cart or checkout recovery · welcome pauses</text>
            <rect x={RAIL_R.x - RAIL_R.w / 2} y={RAIL_R.y} width={RAIL_R.w} height={RAIL_R.h} rx="10" fill="var(--coralbg)" stroke="var(--coral)" strokeDasharray="4 3" />
            <text transform={`translate(${RAIL_R.x + 4},${RAIL_R.y + RAIL_R.h / 2}) rotate(-90)`} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--coral)">Orders at any step → exit to post-purchase · {fmt(ORDERED)}</text>
            {[...EDGES, CART_EDGE].map((e, i) => (
              <g key={i}>
                <polyline points={e.pts.map(p => p.join(',')).join(' ')} fill="none" stroke={e === CART_EDGE ? 'var(--plum)' : 'var(--stone)'} strokeWidth="1.4" markerEnd="url(#ar)" />
                {e.label && <text textAnchor="middle" {...labelPos(e)} fontSize="10.5" fontWeight="700" fill={e.label === 'Yes' ? 'var(--teal)' : 'var(--mut)'}>{e.label}{e.n ? ' · ' + e.n : ''}</text>}
              </g>
            ))}
            {Object.entries(N).map(([k, n]) => (
              <g key={k} className={'wfn wfn-' + n.kind + (n.id && n.id === picked ? ' on' : '')} onClick={n.id ? () => onPick(n.id) : undefined}
                role={n.id ? 'button' : undefined} tabIndex={n.id ? 0 : undefined} aria-label={n.id ? `${n.t}, show the email` : undefined}
                onKeyDown={n.id ? e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(n.id) } } : undefined}>
                <rect x={n.x - n.w / 2} y={n.y} width={n.w} height={n.h} rx={n.kind === 'split' ? 18 : n.kind === 'wait' ? 14 : 9} />
                <text x={n.x} y={n.y + (n.s ? n.h / 2 - 3 : n.h / 2 + 4)} textAnchor="middle" className={'t' + (n.w < 130 ? ' sm' : '')}>{n.t}</text>
                {n.s && <text x={n.x} y={n.y + n.h / 2 + 12} textAnchor="middle" className="s">{n.s}</text>}
              </g>
            ))}
            <g ref={layer} />
          </svg>
        </div>
        <aside className="wf-side">
          {mode === 'all' ? (
            <>
              <h3>Each dot is a subscriber</h3>
              <p>Dots take each branch in the same share as the {fmt(M.entered)} subscribers in the data. Coral means they ordered and left for post-purchase. Plum means they added to cart and cart recovery took over.</p>
              <div className="nums" style={{ gridTemplateColumns: 'repeat(2,minmax(0,1fr))' }}>
                <div><b>{pct(pProduct, 0)}</b><span>were browsing an hour after email 1</span></div>
                <div><b>{pct(M.product_bought / M.product)}</b><span>of browsers ordered, against {pct(M.brand_bought / M.brand)} of non-browsers</span></div>
                <div><b>{pct(ORDERED / M.entered)}</b><span>of subscribers ordered within 10 days</span></div>
                <div><b>{fmt(counts.buy)} · {fmt(counts.hand)}</b><span>orders · hand-offs in this animation</span></div>
              </div>
              <p className="note">Tap any email box to see its goal, subject line and layout.</p>
            </>
          ) : (
            <>
              <h3>Three real profiles from the data</h3>
              {STORIES.map(st => (
                <div key={st.id} className="story" style={{ borderColor: st.color }}>
                  <b style={{ color: st.color }}>{st.name}</b> <span className="note">{st.id} · {st.state} · from the {SOURCE_LABEL[st.source].toLowerCase()}{st.concern ? `, picked ${st.concern}` : ''}</span>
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

export function WelcomeSources() {
  const max = Math.max(...Object.values(M.sources))
  return Object.entries(M.sources).map(([k, v]) => (
    <div className="bar" key={k}><span>{SOURCE_LABEL[k]}</span><i style={{ width: v / max * 100 + '%' }} /><em>{fmt(v)}</em></div>
  ))
}

export const WELCOME_NUMBERS = { M, ORDERED }
