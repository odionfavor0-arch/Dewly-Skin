// Writes docs/flow-specifications.md from src/flows.js and the data summary,
// so the written spec can never drift from the site.
import { readFileSync, writeFileSync } from 'node:fs'
import { FLOWS } from '../src/flows.js'
const S = JSON.parse(readFileSync(new URL('../src/data/summary.json', import.meta.url)))
const P = Object.fromEntries(Object.values(S.flows).flat().map(e => [e.email_id, e]))
const pct = (a, b, d = 1) => (100 * a / b).toFixed(d) + '%'
let md = `# Flow specifications\n\nGenerated from \`src/flows.js\` and \`src/data/summary.json\` by \`node analytics/build_flow_docs.mjs\`. Numbers are from the simulated dataset (as of ${S.as_of}).\n\nPriority when flows compete: checkout recovery > cart recovery > welcome > browse recovery. Browse recovery is skipped if any email went out in the last 16 hours.\n`
for (const f of FLOWS) {
  md += `\n## ${f.name}\n\n**Job:** ${f.job}\n\n**Trigger:** ${f.trigger}\n\n**Who enters:** ${f.entry}\n\n${f.filter ? `**Flow filter:** ${f.filter}\n\n` : ''}${f.branching ? '**Structure:** W1 offer straight away → wait 1 hour → split: browsing the site right now? Yes → WPE product education 1 hour after browsing → wait until 10am next day → split: added to cart? Yes → cart recovery takes over / No → WPO objections, reviews and a cross-sell. No → WBE brand education (myth) the same day → wait until 10am next day → split: clicked WBE? Yes → WOH objection handling (tap to answer) / No → WNA a new angle. Everyone still without an order → the series: S2 problem to solution (day 2), S3 positioning (day 4), S4 relationship (day 5), S5 proof (day 7), S6 offer reminder (day 9). Code expires end of day 10 → split by engagement: 3+ site visits = hidden buyers; clicked or visited = campaigns; nothing = low frequency. At any step: an order exits to post-purchase; a cart, checkout or later browse hands off to that recovery flow and welcome pauses.\n\n' : ''}**Exits and hand-offs**\n${f.exits.map(x => '- ' + x).join('\n')}\n\n**Rules**\n${f.rules.map(x => '- ' + x).join('\n')}\n\n`
  md += `| # | When | Path | Email | Goal | Subject | Sent | Click | Orders per send | Revenue |\n|---|---|---|---|---|---|---:|---:|---:|---:|\n`
  f.emails.forEach((e, i) => { const p = P[e.id]; md += `| ${i + 1} | ${e.when} | ${e.path || 'all'} | ${e.name} | ${e.goal} | ${e.subject.replace(/\|/g, '\\|')} | ${p.sent.toLocaleString('en-US')} | ${pct(p.clicked, p.sent, 2)} | ${pct(p.orders, p.sent, 2)} | $${Math.round(p.revenue).toLocaleString('en-US')} |\n` })
  md += `\n**Email blueprints**\n\n`
  f.emails.filter(e => e.wire.length).forEach((e, i) => { md += `*${e.id}, ${e.name}.* Preview text: "${e.preview}" Watch: ${e.watch}\n\n${e.wire.map(([k, t, s]) => `1. ${t.replace(/\|/g, ' / ')}${s ? ' — ' + s : ''}`).join('\n')}\n\n` })
  md += `Ends: ${f.end.when}, ${f.end.title.toLowerCase()}. ${f.end.note}\n`
}
writeFileSync(new URL('../docs/flow-specifications.md', import.meta.url), md)
console.log('wrote docs/flow-specifications.md')
