import { useEffect, useMemo, useState } from 'react'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid } from 'recharts'
import S from './data/summary.json'
import PROFILES from './data/profiles_sample.json'
import { FLOWS } from './flows.js'
import { WelcomeDiagram, WELCOME_NUMBERS } from './WelcomeFlow.jsx'

const fmt = n => Math.round(n).toLocaleString('en-US')
const usd = n => '$' + fmt(n)
const usd2 = n => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const pct = (n, d = 1) => (n * 100).toFixed(d) + '%'
const T = S.totals
const PERF = Object.fromEntries(Object.values(S.flows).flat().map(e => [e.email_id, e]))
const VIEWS = [['overview', 'Overview'], ['flows', 'Flows and emails'], ['customers', 'Customers'], ['revenue', 'Revenue'], ['experiments', 'Tests'], ['data', 'Data and method']]

function useHash() {
  const read = () => { const h = location.hash.slice(1); return VIEWS.some(v => v[0] === h) || FLOWS.some(f => 'flow-' + f.key === h) ? h : 'overview' }
  const [h, setH] = useState(read)
  useEffect(() => { const on = () => setH(read()); addEventListener('hashchange', on); return () => removeEventListener('hashchange', on) }, [])
  return h
}

export default function App() {
  const hash = useHash()
  const view = hash.startsWith('flow-') ? 'flows' : hash
  useEffect(() => { if (hash !== 'overview') document.getElementById('main')?.scrollIntoView({ block: 'start' }) }, [hash])
  return (
    <>
      <header className="band top">
        <div className="wrap">
          <div className="brandrow"><span className="dot" aria-hidden="true" />Dewly Skin · lifecycle marketing portfolio</div>
          <h1>How Dewly Skin turns a pop-up sign-up into a second order</h1>
          <p className="lead">Eight email flows, a blueprint for every email, and a simulated 24-month dataset of {fmt(T.profiles)} subscribers and {fmt(T.customers)} customers that every number on this site is calculated from.</p>
          <p className="note">Dewly Skin is a fictional US brand. All data is simulated for this portfolio. It is not a client result.</p>
          <div className="stats">
            <div className="stat"><b>{fmt(T.customers)}</b><span>customers with a delivered order</span></div>
            <div className="stat"><b>{fmt(T.visitors_last_month)}</b><span>site visitors, October 2026</span></div>
            <div className="stat"><b>{pct(T.signup_rate_last_month)}</b><span>of site visitors join the list</span></div>
            <div className="stat"><b>{usd2(T.first_order_aov_usd)}</b><span>average first order</span></div>
            <div className="stat"><b>{pct(T.repeat_rate, 0)}</b><span>customers who ordered again</span></div>
          </div>
          <nav className="tabs" aria-label="Sections">
            {VIEWS.map(([k, l]) => <a key={k} href={'#' + k} aria-current={view === k ? 'page' : undefined}>{l}</a>)}
          </nav>
        </div>
      </header>
      <main id="main" className="band">
        <div className="wrap">
          {view === 'overview' && <Overview />}
          {view === 'flows' && <Flows hash={hash} />}
          {view === 'customers' && <Customers />}
          {view === 'revenue' && <Revenue />}
          {view === 'experiments' && <Experiments />}
          {view === 'data' && <DataMethod />}
        </div>
      </main>
      <footer className="band"><div className="wrap">
        <p>Built by Favour Osereme Odion, lifecycle and email marketing. Data as of {S.as_of}. Source code, SQL and the data generator are in this repository.</p>
      </div></footer>
    </>
  )
}

/* ---------------------------------------------------------------- overview */
const GROUPS = [
  ['Welcome flow', ['Welcome flow'], 'var(--teal)'],
  ['Recovery flows', ['Browse recovery', 'Cart recovery', 'Checkout recovery'], 'var(--coral)'],
  ['Retention flows', ['Post-purchase', 'Replenishment', 'Win-back'], 'var(--plum)'],
  ['Campaigns', ['Campaigns'], 'var(--sand)'],
  ['Direct and organic', ['Direct and organic'], 'var(--stone)'],
]
const short = m => { const [y, mo] = m.split('-'); return ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+mo - 1] + ' ' + y.slice(2) }

function Overview() {
  const monthly = S.monthly.map(r => ({ month: short(r.month), ...Object.fromEntries(GROUPS.map(([g, keys]) => [g, keys.reduce((a, k) => a + (r[k] || 0), 0)])) }))
  const flowRev = S.revenue_by_source.filter(r => !['Campaigns', 'Direct and organic'].includes(r.source)).reduce((a, r) => a + r.revenue, 0)
  const maxV = Math.max(...S.channels.map(c => c.visitors))
  return (
    <>
      <h2>Flows earn {pct(flowRev / T.revenue_usd, 0)} of revenue on a list that keeps growing</h2>
      <p>Delivered revenue by month and where each order came from. Flow revenue grows with the list because every new subscriber enters the welcome flow and every customer enters post-purchase, replenishment and win-back.</p>
      <div className="card" style={{ marginBottom: 18 }}>
        <div className="chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthly} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--line)" />
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: 'var(--mut)' }} interval="preserveStartEnd" tickLine={false} axisLine={false} />
              <YAxis tickFormatter={v => '$' + v / 1000 + 'k'} tick={{ fontSize: 12, fill: 'var(--mut)' }} width={56} tickLine={false} axisLine={false} />
              <Tooltip formatter={v => usd(v)} contentStyle={{ background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 10 }} />
              <Legend wrapperStyle={{ fontSize: 13 }} />
              {GROUPS.map(([g, , c]) => <Bar key={g} dataKey={g} stackId="a" fill={c} />)}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="grid2" style={{ marginBottom: 26 }}>
        <div className="card">
          <h3>Where visitors come from, last 12 months</h3>
          {S.channels.map(c => <div className="bar" key={c.channel}><span>{c.channel}</span><i style={{ width: c.visitors / maxV * 100 + '%' }} /><em>{fmt(c.visitors)}</em></div>)}
          <p className="note" style={{ marginTop: 10 }}>Pop-up sign-up rate: {S.channels.map(c => `${c.channel.split(' (')[0]} ${pct(c.signup_rate)}`).join(' · ')}. Search visitors sign up most because they arrive looking for a product.</p>
        </div>
        <div className="card">
          <h3>The 24 months in numbers</h3>
          <div className="nums" style={{ gridTemplateColumns: 'repeat(2,minmax(0,1fr))' }}>
            <div><b>{fmt(T.profiles)}</b><span>pop-up sign-ups</span></div>
            <div><b>{fmt(T.subscribed_now)}</b><span>still subscribed</span></div>
            <div><b>{usd(T.revenue_usd)}</b><span>delivered revenue</span></div>
            <div><b>{pct(T.gross_margin, 0)}</b><span>gross margin after product cost</span></div>
            <div><b>{fmt(T.orders_delivered)}</b><span>delivered orders</span></div>
            <div><b>{usd2(T.aov_usd)}</b><span>average order, all orders</span></div>
          </div>
          <p className="note">{fmt(T.refunded)} refunded and {fmt(T.cancelled)} cancelled orders are left out of revenue.</p>
        </div>
      </div>
      <h2>The customer journey, one flow per stage</h2>
      <p>Tap a flow to see its timing, its rules and the blueprint of every email in it.</p>
      <div className="journey">
        {FLOWS.map(f => <a key={f.key} className="jcard" href={'#flow-' + f.key}><small>{f.stage}</small><b>{f.name}</b><span>{f.job}</span></a>)}
      </div>
    </>
  )
}

/* ---------------------------------------------------------------- flows */
function Flows({ hash }) {
  const key = hash.startsWith('flow-') ? hash.slice(5) : 'welcome'
  const flow = FLOWS.find(f => f.key === key) || FLOWS[0]
  const [sel, setSel] = useState(0)
  useEffect(() => setSel(0), [flow.key])
  const e = flow.emails[Math.min(sel, flow.emails.length - 1)]
  const chips = (
    <div className="chips" role="group" aria-label="Choose a flow">
      {FLOWS.map(f => <button key={f.key} className="chip" aria-pressed={f.key === flow.key} onClick={() => { location.hash = 'flow-' + f.key }}>{f.name}</button>)}
    </div>
  )
  if (flow.branching) return <>{chips}<WelcomeView flow={flow} /></>
  const flowTotals = flow.emails.reduce((a, x) => { const p = PERF[x.id]; return { sent: a.sent + p.sent, orders: a.orders + p.orders, revenue: a.revenue + p.revenue } }, { sent: 0, orders: 0, revenue: 0 })
  return (
    <>
      <div className="chips" role="group" aria-label="Choose a flow">
        {FLOWS.map(f => <button key={f.key} className="chip" aria-pressed={f.key === flow.key} onClick={() => { location.hash = 'flow-' + f.key }}>{f.name}</button>)}
      </div>
      <h2>{flow.name}: {flow.job.charAt(0).toLowerCase() + flow.job.slice(1)}</h2>
      <p>In this dataset the flow sent {fmt(flowTotals.sent)} emails, which led to {fmt(flowTotals.orders)} orders and {usd(flowTotals.revenue)} in revenue.</p>
      <div className="facts">
        <div className="card"><h3>Trigger</h3><p style={{ margin: 0 }}>{flow.trigger}</p><h3 style={{ marginTop: 12 }}>Who enters</h3><p style={{ margin: 0 }}>{flow.entry}</p></div>
        <div className="card"><h3>Exits and hand-offs</h3><ul>{flow.exits.map(x => <li key={x}>{x}</li>)}</ul></div>
        <div className="card"><h3>Rules</h3><ul>{flow.rules.map(x => <li key={x}>{x}</li>)}</ul></div>
      </div>
      <div className="flowgrid">
        <ol className="flow">
          <li className="step"><div className="when">Start</div><div className="node fixed"><b>Trigger</b><span>{flow.trigger}</span></div></li>
          {flow.emails.map((x, i) => (
            <li className="step" key={x.id}>
              <div className="when">{x.when}</div>
              <div>
                <button className="node" aria-pressed={i === sel} onClick={() => setSel(i)}>
                  <b>Email {i + 1} · {x.name}</b><span>{x.goal}</span>
                </button>
                {i > 0 && <p className="chk">Sends only if: {x.who.charAt(0).toLowerCase() + x.who.slice(1)}</p>}
              </div>
            </li>
          ))}
          <li className="step"><div className="when">{flow.end.when}</div><div className="node fixed"><b>{flow.end.title}</b><span>{flow.end.note}</span></div></li>
        </ol>
        <EmailPanel e={e} i={flow.emails.indexOf(e)} />
      </div>
    </>
  )
}

function EmailPanel({ e, i }) {
  const p = PERF[e.id]
  const rate = { click: p.clicked / p.sent, order: p.orders / p.sent }[e.target.metric]
  const met = rate >= e.target.value
  return (
    <div className="panel" key={e.id} aria-live="polite">
      <span className="tag">{e.when}</span><span className={'tag' + (met ? '' : ' warn')}>{met ? 'Meets target' : 'Below target'}</span>
      <h3 style={{ fontSize: 22 }}>Email {i + 1} · {e.name}</h3>
      <dl className="meta">
        <dt>Goal</dt><dd>{e.goal}</dd>
        <dt>Who gets it</dt><dd>{e.who}</dd>
        <dt>Subject</dt><dd>{e.subject}</dd>
        <dt>Preview text</dt><dd>{e.preview}</dd>
        <dt>Watch</dt><dd>{e.watch} Target: {pct(e.target.value)} {e.target.metric === 'click' ? 'click rate' : 'orders per send'}, actual {pct(rate, 2)}.</dd>
      </dl>
      <div className="nums">
        <div><b>{fmt(p.sent)}</b><span>sent</span></div>
        <div><b>{pct(p.opened / p.sent)}</b><span>opened</span></div>
        <div><b>{pct(p.clicked / p.sent, 2)}</b><span>clicked</span></div>
        <div><b>{fmt(p.orders)}</b><span>orders</span></div>
        <div><b>{pct(p.orders / p.sent, 2)}</b><span>orders per send</span></div>
        <div><b>{usd(p.revenue)}</b><span>revenue</span></div>
      </div>
      <div className="wire">
        <div className="note" style={{ marginBottom: 8 }}>Email blueprint, top to bottom. Each block has one job.</div>
        <div className="email">{e.wire.map((b, k) => <Block key={k} b={b} />)}</div>
      </div>
      <p className="note" style={{ marginTop: 10 }}>Open rates include machine opens and are a weak signal. Decisions use clicks and orders.</p>
    </div>
  )
}

function Block({ b: [k, t, s] }) {
  if (k === 'pair' || k === 'trio' || k === 'row4') return (
    <div>
      <div className={k === 'pair' ? 'row2' : k === 'row4' ? 'row4' : 'row3'}>{t.split('|').map(x => <div key={x} className="blk small"><b>{x}</b></div>)}</div>
      {s && <div className="note" style={{ textAlign: 'center', marginTop: 2 }}>{s}</div>}
    </div>
  )
  const cls = { hero: 'blk hero', code: 'blk code', cta: 'blk cta', pre: 'blk small', logo: 'blk small', foot: 'blk small' }[k] || 'blk'
  return <div className={cls}><b>{t}</b>{s && <span>{s}</span>}</div>
}

/* ---------------------------------------------------------------- welcome, branching */
const CART = Object.fromEntries(FLOWS.find(f => f.key === 'cart').emails.map(e => [e.id, e]))
const PATH_GROUPS = [
  ['all', 'Welcome email 1, for everyone', 'They signed up for an offer, so they get it straight away, with the code at the top.', ['W1']],
  ['A', 'Path A · Browses', 'Viewed a product in the hour after email 1 but did not add it to cart. The next email is about that product, sent while they still have it in mind. If they then add to cart, they move to Path B.', ['WPE', 'WPO']],
  ['B', 'Path B · Adds to cart', 'Added to cart or started checkout. They leave the browsing logic and the abandoned cart (or checkout) flow takes over. Welcome waits until that flow ends.', ['C1', 'C2', 'C3']],
  ['C', 'Path C · No further action', 'Did not browse or add anything. They get brand education the same day, and whether they click it decides the next email.', ['WBE', 'WOH', 'WNA']],
  ['series', 'Welcome nurture series, for anyone still without an order', 'Whichever path they took, people without an order get the rest of the series inside 10 days. Email 1, the offer, was step one.', ['S2', 'S3', 'S4', 'S5', 'S6']],
]
function WelcomeView({ flow }) {
  const [picked, setPicked] = useState('W1')
  const { M, ORDERED } = WELCOME_NUMBERS
  const byId = { ...Object.fromEntries(flow.emails.map(e => [e.id, e])), ...CART }
  const pick = id => { setPicked(id); document.getElementById('email-' + id)?.scrollIntoView({ behavior: 'smooth', block: 'center' }) }
  return (
    <>
      <h2>{flow.title}</h2>
      <p>Subscribers don't all get the same sequence. Everyone gets the offer, then one behavioral decision sends each person down the path that fits what they did: browsing, adding to cart, or nothing yet. Anyone who orders leaves for post-purchase, where the work on the second order starts. {fmt(ORDERED)} of {fmt(M.entered)} pop-up subscribers ({pct(ORDERED / M.entered)}) ordered within the 10 days, and {fmt(M.second_order)} of them have already ordered again.</p>
      <div className="scroll" style={{ marginBottom: 22 }}><table className="logic">
        <thead><tr><th>Component</th><th>How this flow handles it</th></tr></thead>
        <tbody>{flow.logic.map(([k, v]) => <tr key={k}><th scope="row">{k}</th><td>{v}</td></tr>)}</tbody>
      </table></div>
      <WelcomeDiagram onPick={pick} picked={picked} />
      <p className="note" style={{ marginTop: 10 }}>Numbers on this page are for pop-up subscribers. The other {fmt(M.all_sources - M.entered)} subscribers (quiz, lead ads, giveaway, live class) go through the same logic and are counted on the overview.</p>
      <h2 style={{ marginTop: 30 }}>The emails, path by path</h2>
      <p>Each email has one job. Tap "Show the layout" for the block-by-block layout.</p>
      {PATH_GROUPS.map(([k, title, note, ids]) => (
        <section key={k} style={{ marginBottom: 22 }}>
          <h3 style={{ fontSize: 20 }}>{title}</h3>
          <p className="note" style={{ fontSize: 15 }}>{note}{k === 'B' && <> <a href="#flow-cart">See the full cart recovery flow</a>.</>}</p>
          <div className="grid2">{ids.map(id => <EmailCard key={id} e={byId[id]} on={picked === id} stats={M.emails[id]} />)}</div>
        </section>
      ))}
    </>
  )
}

function EmailCard({ e, on, stats }) {
  const [open, setOpen] = useState(false)
  const [variant, setVariant] = useState('popup')
  const p = stats || PERF[e.id]
  const rate = { click: p.clicked / p.sent, order: p.orders / p.sent }[e.target.metric]
  const wire = variant === 'quiz' && e.wireQuiz ? e.wireQuiz : e.wire
  return (
    <div className="card" id={'email-' + e.id} style={on ? { borderColor: 'var(--teal)', boxShadow: '0 0 0 2px var(--teal)' } : undefined}>
      <span className="tag">{e.when}</span><span className={'tag' + (rate >= e.target.value ? '' : ' warn')}>{rate >= e.target.value ? 'Meets target' : 'Below target'}</span>
      <h3>{e.name}</h3>
      <dl className="meta">
        <dt>Goal</dt><dd>{e.goal}</dd>
        <dt>Who gets it</dt><dd>{e.who}</dd>
        <dt>Subject</dt><dd>{e.subject}</dd>
        <dt>Preview</dt><dd>{e.preview}</dd>
        <dt>Watch</dt><dd>{e.watch} Target {pct(e.target.value)}, actual {pct(rate, 2)}.</dd>
      </dl>
      <div className="nums">
        <div><b>{fmt(p.sent)}</b><span>sent</span></div>
        <div><b>{pct(p.clicked / p.sent, 2)}</b><span>clicked</span></div>
        <div><b>{fmt(p.orders)}</b><span>orders</span></div>
      </div>
      {e.wire.length > 0 && <button className="chip" onClick={() => setOpen(x => !x)} aria-expanded={open}>{open ? 'Hide the layout' : 'Show the layout'}</button>}
      {open && (
        <div className="wire" style={{ marginTop: 12 }}>
          {e.wireQuiz && (
            <div className="chips" role="group" aria-label="Layout version" style={{ marginBottom: 10 }}>
              <button className="chip" aria-pressed={variant === 'popup'} onClick={() => setVariant('popup')}>Joined from the pop-up</button>
              <button className="chip" aria-pressed={variant === 'quiz'} onClick={() => setVariant('quiz')}>Joined from the quiz: breakouts</button>
            </div>
          )}
          <div className="email">{wire.map((b, k) => <Block key={k} b={b} />)}</div>
        </div>
      )}
    </div>
  )
}

/* ---------------------------------------------------------------- customers */
const STAGE_ORDER = ['New customer', 'Active', 'At risk', 'Lapsed', 'Inactive', 'Subscriber, no order', 'Unsubscribed, no order']
const STAGE_RULE = { 'New customer': 'first order in the last 30 days', Active: 'ordered in the last 60 days', 'At risk': '61 to 90 days since last order', Lapsed: '91 to 365 days, in win-back', Inactive: 'over a year since last order', 'Subscriber, no order': 'on the list, never bought', 'Unsubscribed, no order': 'left before buying' }

function Customers() {
  const seg = Object.fromEntries(S.segments.map(s => [s.stage, s.count]))
  const cust = STAGE_ORDER.slice(0, 5)
  const maxC = Math.max(...cust.map(s => seg[s] || 0))
  const grid = {}; S.rfm_grid.forEach(g => { grid[g.r + '-' + g.f] = g.n })
  const maxG = Math.max(...S.rfm_grid.map(g => g.n))
  const quiz = Object.entries(S.quiz_answers)
  const quizTotal = quiz.reduce((a, [, v]) => a + v, 0)
  return (
    <>
      <h2>{pct(((seg.Lapsed || 0) + (seg.Inactive || 0)) / T.customers, 0)} of customers have not ordered in 90 days, so win-back matters as much as acquisition</h2>
      <p>Every customer gets one lifecycle stage, set only by days since their last delivered order. The rules are checked automatically every time the data is rebuilt.</p>
      <div className="grid2" style={{ marginBottom: 18 }}>
        <div className="card">
          <h3>Customers by lifecycle stage</h3>
          {cust.map(s => <div className="bar" key={s}><span>{s}<br /><small className="note">{STAGE_RULE[s]}</small></span><i style={{ width: (seg[s] || 0) / maxC * 100 + '%', background: ['At risk', 'Lapsed', 'Inactive'].includes(s) ? 'var(--coral)' : 'var(--teal)' }} /><em>{fmt(seg[s] || 0)}</em></div>)}
          <p className="note" style={{ marginTop: 10 }}>Plus {fmt(seg['Subscriber, no order'])} subscribers who have not bought and {fmt(seg['Unsubscribed, no order'])} who unsubscribed before buying.</p>
        </div>
        <div className="card">
          <h3>RFM grid: recency against frequency</h3>
          <p className="note">R5 ordered most recently, F5 has 6 or more orders. Each cell counts customers. The top-right corner is the VIP pool; the left column is where win-back works.</p>
          <div className="rfm" role="table" aria-label="Customers by recency and frequency score">
            <div className="h" />{[1, 2, 3, 4, 5].map(f => <div key={f} className="h">F{f}</div>)}
            {[5, 4, 3, 2, 1].map(r => [<div key={'r' + r} className="h">R{r}</div>, ...[1, 2, 3, 4, 5].map(f => {
              const n = grid[r + '-' + f] || 0
              return <div key={r + '-' + f} style={{ background: `color-mix(in srgb, var(--teal) ${Math.round(n / maxG * 85) + (n ? 6 : 0)}%, var(--blush2))`, color: n / maxG > .45 ? 'var(--bg)' : 'var(--ink)' }}>{fmt(n)}</div>
            })])}
          </div>
          <p className="note" style={{ marginTop: 10 }}>F1 is one order, F2 two, F3 three, F4 four or five, F5 six or more. R is split into five equal groups by days since last order.</p>
        </div>
      </div>
      <div className="grid2" style={{ marginBottom: 18 }}>
        <div className="card">
          <h3>Repeat rate by first-order quarter</h3>
          <div className="scroll"><table className="stack">
            <thead><tr><th>First order</th><th className="n">Customers</th><th className="n">Within 60 days</th><th className="n">90 days</th><th className="n">180 days</th></tr></thead>
            <tbody>{S.cohorts.map(c => <tr key={c.cohort}><td data-l="First order">{c.cohort}</td><td className="n" data-l="Customers">{fmt(c.customers)}</td><td className="n" data-l="Within 60 days">{pct(c.repeat_60)}</td><td className="n" data-l="90 days">{pct(c.repeat_90)}</td><td className="n" data-l="180 days">{pct(c.repeat_180)}</td></tr>)}</tbody>
          </table></div>
          <p className="note" style={{ marginTop: 8 }}>Only quarters with at least 180 days of history are shown.</p>
        </div>
        <div className="card">
          <h3>VIP tiers and skin types</h3>
          {S.vip.map(v => <div className="bar" key={v.tier}><span>{v.tier}<br /><small className="note">{{ Member: 'under $100 in 12 months', Insider: '$100 to $199', VIP: '$200 or more' }[v.tier]}</small></span><i style={{ width: v.count / T.customers * 100 + '%' }} /><em>{fmt(v.count)}</em></div>)}
          <h3 style={{ marginTop: 18 }}>Skin type from the welcome quiz</h3>
          {quiz.map(([k, v]) => <div className="bar" key={k}><span style={{ textTransform: 'capitalize' }}>{k}</span><i style={{ width: v / quizTotal * 100 + '%', background: 'var(--plum)' }} /><em>{fmt(v)}</em></div>)}
          <p className="note" style={{ marginTop: 8 }}>{fmt(quizTotal)} people tapped a skin type in welcome email 3. Every later email can use it.</p>
        </div>
      </div>
      <ProfileExplorer />
    </>
  )
}

const EVENT_LABEL = { subscribed: 'Signed up via pop-up', viewed_product: 'Viewed', added_to_cart: 'Added to cart', started_checkout: 'Started checkout', placed_order: 'Placed order', order_delivered: 'Order delivered', submitted_review: 'Left a review', shared_referral: 'Shared referral link', answered_quiz: 'Answered skin quiz', unsubscribed: 'Unsubscribed' }
const EMAIL_NAME = Object.fromEntries(FLOWS.flatMap(f => f.emails.map(e => [e.id, f.name + ' · ' + e.name])))
const PRODUCT = Object.fromEntries(S.products.map(p => [p.id, p.name]))
const when = t => new Date(t).toLocaleString('en-US', { month: 'short', day: 'numeric', year: '2-digit', hour: 'numeric', minute: '2-digit', timeZone: 'UTC' })

function ProfileExplorer() {
  const [id, setId] = useState(PROFILES[0].id)
  const p = PROFILES.find(x => x.id === id)
  return (
    <div className="card">
      <h3>Follow one person through the system</h3>
      <p className="note">{PROFILES.length} sample profiles from the dataset. Every email, visit and order appears in time order (UTC).</p>
      <label style={{ maxWidth: 420, marginBottom: 14 }}>Profile
        <select value={id} onChange={e => setId(e.target.value)}>
          {PROFILES.map(x => <option key={x.id} value={x.id}>{x.id} · {x.stage} · {x.orders} order{x.orders === 1 ? '' : 's'}</option>)}
        </select>
      </label>
      <div className="nums">
        <div><b>{p.state}</b><span>state</span></div>
        <div><b style={{ fontSize: 15, whiteSpace: 'normal' }}>{p.channel}</b><span>came from</span></div>
        <div><b>{p.stage}</b><span>stage</span></div>
        <div><b>{p.orders}</b><span>delivered orders</span></div>
        <div><b>{usd2(p.ltv)}</b><span>lifetime revenue</span></div>
        <div><b>{p.skin || 'Unknown'}</b><span>skin type</span></div>
      </div>
      <ul className="timeline">
        {p.timeline.map((x, k) => (
          <li key={k}>
            <time>{when(x.t)}</time>
            {x.k === 'email'
              ? <span className="em">Email: {EMAIL_NAME[x.p] || x.p} <span className="note">({x.d})</span></span>
              : <span className={x.k === 'placed_order' ? 'ord' : ''}>{EVENT_LABEL[x.k] || x.k}{x.p ? ' · ' + (PRODUCT[x.p] || x.p) : ''}{x.k === 'submitted_review' ? ' · ' + x.d : ''}{x.k === 'answered_quiz' ? ' · ' + x.d : ''}</span>}
          </li>
        ))}
      </ul>
      {p.timeline.length >= 80 && <p className="note">Showing the first 80 records.</p>}
    </div>
  )
}

/* ---------------------------------------------------------------- revenue */
function Revenue() {
  const total = T.revenue_usd
  const W = S.flows.welcome
  const [sign, setSign] = useState(T.signups_last_month)
  const [aov, setAov] = useState(Math.round(T.first_order_aov_usd))
  const [rates, setRates] = useState(() => W.map(e => ({ ctr: +(e.clicked / e.sent * 100).toFixed(1), ord: +(e.orders / e.clicked * 100).toFixed(0) })))
  const rows = useMemo(() => {
    let left = Math.max(0, +sign || 0)
    return W.map((e, i) => { const o = left * rates[i].ctr / 100 * rates[i].ord / 100; const r = { e, rec: left, o }; left = Math.max(0, left - o); return r })
  }, [sign, rates])
  const orders = rows.reduce((a, r) => a + r.o, 0)
  const set = (i, k, v) => setRates(rs => rs.map((r, j) => j === i ? { ...r, [k]: Math.min(100, Math.max(0, +v || 0)) } : r))
  return (
    <>
      <h2>The welcome flow alone brought in {usd(S.revenue_by_source.find(r => r.source === 'Welcome flow').revenue)}</h2>
      <p>Revenue by where the order came from. An order is credited to a flow email only when the person clicked that email and ordered within its window; everything else stays with campaigns or direct.</p>
      <div className="scroll" style={{ marginBottom: 26 }}><table className="stack">
        <thead><tr><th>Source</th><th className="n">Orders</th><th className="n">Revenue</th><th className="n">Share</th><th className="n">Average order</th></tr></thead>
        <tbody>{S.revenue_by_source.map(r => <tr key={r.source}><td data-l="Source">{r.source}</td><td className="n" data-l="Orders">{fmt(r.orders)}</td><td className="n" data-l="Revenue">{usd(r.revenue)}</td><td className="n" data-l="Share">{pct(r.revenue / total)}</td><td className="n" data-l="Average order">{usd2(r.revenue / r.orders)}</td></tr>)}</tbody>
        <tfoot><tr><td>Total delivered</td><td className="n">{fmt(T.orders_delivered)}</td><td className="n">{usd(total)}</td><td className="n">100%</td><td className="n">{usd2(T.aov_usd)}</td></tr></tfoot>
      </table></div>
      <div className="card" style={{ background: 'var(--blush)', border: 0 }}>
        <h2>What the welcome flow earns in a month</h2>
        <p>The default rates are this dataset's actual welcome results. Each email reaches the people who have not bought yet. Clicks are a share of everyone who receives it, and orders are a share of clicks. Change any number to test a different list.</p>
        <div className="inputs">
          <label>New subscribers a month<input type="number" min="0" step="100" value={sign} onChange={e => setSign(e.target.value)} /></label>
          <label>Average first order ($)<input type="number" min="0" step="1" value={aov} onChange={e => setAov(e.target.value)} /></label>
        </div>
        <div className="stats" style={{ marginBottom: 16 }}>
          <div className="stat big"><b>{fmt(orders)}</b><span>orders</span></div>
          <div className="stat big"><b>{usd(orders * (+aov || 0))}</b><span>revenue a month</span></div>
          <div className="stat big"><b>{pct(sign ? orders / sign : 0)}</b><span>of sign-ups who buy</span></div>
        </div>
        <div className="scroll"><table className="stack">
          <thead><tr><th>Email</th><th className="n">Receives it</th><th className="n">Click rate %</th><th className="n">Clicks that order %</th><th className="n">Orders</th></tr></thead>
          <tbody>{rows.map((r, i) => <tr key={r.e.email_id}>
            <td data-l="Email">{i + 1} · {r.e.name}</td><td className="n" data-l="Receives it">{fmt(r.rec)}</td>
            <td className="n" data-l="Click rate %"><input aria-label={r.e.name + ' click rate'} type="number" step="0.1" min="0" max="100" value={rates[i].ctr} onChange={e => set(i, 'ctr', e.target.value)} /></td>
            <td className="n" data-l="Clicks that order %"><input aria-label={r.e.name + ' clicks that order'} type="number" step="1" min="0" max="100" value={rates[i].ord} onChange={e => set(i, 'ord', e.target.value)} /></td>
            <td className="n" data-l="Orders">{r.o.toFixed(1)}</td></tr>)}</tbody>
        </table></div>
        <p className="note" style={{ marginTop: 10 }}>Leaves out orders from cart and checkout recovery during the welcome window ({fmt(S.welcome.recovered_in_window)} in this dataset) and unsubscribes.</p>
      </div>
    </>
  )
}

/* ---------------------------------------------------------------- experiments */
function sampleSize(p1, lift) {
  const p2 = p1 * (1 + lift), za = 1.96, zb = 0.8416
  return Math.ceil((za + zb) ** 2 * (p1 * (1 - p1) + p2 * (1 - p2)) / (p2 - p1) ** 2)
}
const TESTS = [
  { id: 'W5', name: 'Last-call deadline', hyp: 'Telling people the code ends in 24 hours (send on day 8) beats 48 hours (day 7), because a closer deadline forces the decision.', metric: 'orders', guard: 'Unsubscribe rate does not rise by more than 0.1 points.' },
  { id: 'C1', name: 'Cart reminder at 60 minutes vs 4 hours', hyp: 'Waiting 4 hours catches fewer people who are still shopping and feels less pushy, without losing orders.', metric: 'orders', guard: 'Recovered revenue per cart does not fall.' },
  { id: 'W3', name: 'Quiz buttons vs a quiz page', hyp: 'Answering in the email with one tap gets more skin-type answers than sending people to a quiz page.', metric: 'clicks', guard: 'Orders from email 3 stay level.' },
  { id: 'R1', name: 'Replenishment 7 days vs 3 days before run-out', hyp: 'Seven days gives time for delivery, so fewer people run out and buy elsewhere.', metric: 'orders', guard: 'Orders per customer over 90 days do not fall.' },
]
function detectable(p1, nPerArm) {
  let lo = 0.01, hi = 5
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; sampleSize(p1, m) > nPerArm ? lo = m : hi = m }
  return hi
}
function Experiments() {
  return (
    <>
      <h2>At this list size, only bold changes can be tested in 8 weeks</h2>
      <p>Each test has a hypothesis, one main number and a guardrail that stops a "win" that hurts something else. The sizes come from this dataset's real send volumes and rates, at 95% confidence and 80% power with half the audience in each version.</p>
      <p>The result is useful in itself: a small brand cannot prove a 5% or 10% lift on a single email in a reasonable time. So each test below changes something big enough to move the number by the amount shown, or it runs on the whole flow instead of one email.</p>
      <div className="grid2">
        {TESTS.map(t => {
          const p = PERF[t.id]; const base = (t.metric === 'orders' ? p.orders : p.clicked) / p.sent
          const perMonth = p.sent_12m / 12
          const inEight = Math.round(perMonth * 8 / 4.345 / 2)
          const mde = detectable(base, inEight)
          const n20 = sampleSize(base, 0.2)
          return (
            <div className="card" key={t.id}>
              <span className="tag">Planned, not run</span>
              <h3>{t.name}</h3>
              <p>{t.hyp}</p>
              <dl className="meta">
                <dt>Email</dt><dd>{EMAIL_NAME[t.id]}</dd>
                <dt>Main number</dt><dd>{t.metric === 'orders' ? 'Orders per send' : 'Clicks per send'}, now {pct(base, 2)}</dd>
                <dt>Guardrail</dt><dd>{t.guard}</dd>
                <dt>In 8 weeks</dt><dd>{fmt(inEight)} people per version, enough to detect a lift of {pct(mde, 0)} or more</dd>
                <dt>For a 20% lift</dt><dd>{fmt(n20)} per version, about {Math.ceil(n20 * 2 / perMonth)} months</dd>
              </dl>
            </div>
          )
        })}
      </div>
      <p className="note" style={{ marginTop: 14 }}>Monthly sends are the average of the last 12 months. As the list grows, the detectable lift shrinks.</p>
    </>
  )
}

/* ---------------------------------------------------------------- data and method */
const TABLES = [
  ['profiles', 'One row per subscriber: state, timezone, sign-up source, consent, skin type, lifecycle stage, VIP tier'],
  ['orders', 'One row per order: source, email credited, discount code, subtotal, discount, revenue, product cost, gross profit, status'],
  ['order_items', 'Products in each order'],
  ['events', 'Site behaviour with real timestamps: views, carts, checkouts, orders, deliveries, reviews, quiz answers, referrals'],
  ['flow_email_performance', 'Sends, opens, clicks, orders and revenue per flow email per month'],
  ['monthly_traffic', 'Visitors, sign-ups and 30-day first orders by channel and month'],
  ['rfm_snapshot', 'Recency, frequency and monetary scores for every customer'],
  ['products', 'Seven products with price, unit cost and days of supply'],
]
const CHECKS = ['Exactly 5,000 customers', 'No order or event before sign-up', 'Gross profit = revenue - product cost on every order', 'Subtotal = item prices, revenue = subtotal - discount', 'WELCOME10 only on first orders, only before it expires', 'One placed_order event per order', 'Every profile in the US with a US timezone', 'Event times spread across all 24 hours', 'Lifecycle stage and VIP tier follow their written rules', 'Orders credited to emails match the orders table', 'Opens ≤ sends, clicks ≤ opens, orders ≤ clicks', 'Site numbers match the CSV files']
function DataMethod() {
  return (
    <>
      <h2>Every number is calculated from one simulated dataset, and 35 checks run before the site is built</h2>
      <p>A Python script follows each subscriber through time: the pop-up visit, the welcome emails, abandoned carts, the first order, delivery, reviews, reorders, win-back. Because it simulates people rather than filling columns at random, the tables agree with each other.</p>
      <div className="grid2" style={{ marginBottom: 18 }}>
        <div className="card">
          <h3>Tables (CSV and SQLite)</h3>
          <dl className="meta" style={{ gridTemplateColumns: '11em minmax(0,1fr)' }}>{TABLES.map(([k, v]) => [<dt key={k}><code>{k}</code></dt>, <dd key={k + 'd'}>{v}</dd>])}</dl>
        </div>
        <div className="card">
          <h3>Checks that must pass</h3>
          <ul className="checks">{CHECKS.map(c => <li key={c}>{c}</li>)}</ul>
          <p className="note">The full list is in analytics/python/validate.py. CI fails the build if any check fails.</p>
        </div>
      </div>
      <div className="card">
        <h3>What this data is, and is not</h3>
        <ul>
          <li>Simulated. Open, click and order rates are assumptions set at plausible levels for a small DTC brand, not observed results.</li>
          <li>Campaign emails are not simulated one by one. Campaign revenue is the orders not credited to a flow.</li>
          <li>Ad spend is not modelled, so there is no ROAS or CAC on this site. Inventing costs would make the money numbers look more certain than they are.</li>
          <li>Credit goes to the last flow email clicked before an order. That shows which email was closest to the sale, not how many orders the email created. Measuring that needs a holdout group that gets no email.</li>
          <li>No live Klaviyo account is connected. docs/klaviyo-implementation.md maps each flow to Klaviyo triggers, filters and properties.</li>
        </ul>
      </div>
    </>
  )
}
