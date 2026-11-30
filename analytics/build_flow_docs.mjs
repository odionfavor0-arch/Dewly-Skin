// Writes docs/flow-specifications.md from src/flows.js and the data summary,
// so the written spec can never drift from the site.
import { readFileSync, writeFileSync } from 'node:fs'
import { FLOWS } from '../src/flows.js'
const S = JSON.parse(readFileSync(new URL('../src/data/summary.json', import.meta.url)))
const P = Object.fromEntries(Object.values(S.flows).flat().map(e => [e.email_id, e]))
const pct = (a, b, d = 1) => (100 * a / b).toFixed(d) + '%'
let md = `# Flow specifications\n\nGenerated from \`src/flows.js\` and \`src/data/summary.json\` by \`node analytics/build_flow_docs.mjs\`. Numbers are from the simulated dataset (as of ${S.as_of}).\n\nPriority when flows compete: checkout recovery > cart recovery > welcome > browse recovery. Browse recovery is skipped if any email went out in the last 16 hours.\n`
for (const f of FLOWS) {
  md += `\n## ${f.name}\n\n**Job:** ${f.job}\n\n**Trigger:** ${f.trigger}\n\n**Who enters:** ${f.entry}\n\n${f.filter ? `**Flow filter:** ${f.filter}\n\n` : ''}${f.branching ? `**Flow logic**\n\n| Component | How this flow handles it |\n|---|---|\n${f.logic.map(([k, v]) => `| ${k} | ${v} |`).join('\n')}\n\n**Structure:** W1 offer straight away → wait 1 hour → behavioral decision. Path A, browses (viewed a product, no cart): WPE product education 1 hour after browsing → 10am next day → added to cart? yes = move to the Path B emails / no = WPO objections, reviews and a cross-sell. Path B, adds to cart (or starts checkout): WCB1 your code works on your cart, 1 hour after the cart → 10am next day → WCB2 questions before you buy. Path A browsers who add to cart move to WCB1. Path C, no further action: WBE brand education the same day → 10am next day → clicked? yes = WOH objection handling / no = WNA a new angle. Anyone still without an order → nurture series: S2 problem to solution (day 2), S3 positioning (day 4), S4 relationship (day 5), S5 proof (day 7), S6 offer reminder (day 9). Day 10: code expires → split by engagement. Before each series email: added to cart since the last email? Yes = the Path B emails go first. An order at any step exits the flow. Browse, cart and checkout recovery do not send to anyone in welcome.\n\n` : ''}**Exits and hand-offs**\n${f.exits.map(x => '- ' + x).join('\n')}\n\n**Rules**\n${f.rules.map(x => '- ' + x).join('\n')}\n\n`
  md += `| # | When | Path | Email | Goal | Subject | Sent | Click | Orders per send | Revenue |\n|---|---|---|---|---|---|---:|---:|---:|---:|\n`
  f.emails.forEach((e, i) => { const p = P[e.id]; md += `| ${i + 1} | ${e.when} | ${e.path || 'all'} | ${e.name} | ${e.goal} | ${e.subject.replace(/\|/g, '\\|')} | ${p.sent.toLocaleString('en-US')} | ${pct(p.clicked, p.sent, 2)} | ${pct(p.orders, p.sent, 2)} | $${Math.round(p.revenue).toLocaleString('en-US')} |\n` })
  md += `\n**Email blueprints**\n\n`
  f.emails.filter(e => e.wire.length).forEach((e, i) => { md += `*${e.id}, ${e.name}.* Preview text: "${e.preview}" Watch: ${e.watch}\n\n${e.wire.map(([k, t, s]) => `1. ${t.replace(/\|/g, ' / ')}${s ? ' — ' + s : ''}`).join('\n')}\n\n` })
  md += `Ends: ${f.end.when}, ${f.end.title.toLowerCase()}. ${f.end.note}\n`
}
writeFileSync(new URL('../docs/flow-specifications.md', import.meta.url), md)
console.log('wrote docs/flow-specifications.md')
