// Writes docs/flow-specifications.md from src/flows.js and the data summary,
// so the written spec can never drift from the site.
import { readFileSync, writeFileSync } from 'node:fs'
import { FLOWS } from '../src/flows.js'
const S = JSON.parse(readFileSync(new URL('../src/data/summary.json', import.meta.url)))
const P = Object.fromEntries(Object.values(S.flows).flat().map(e => [e.email_id, e]))
const pct = (a, b, d = 1) => (100 * a / b).toFixed(d) + '%'
let md = `# Flow specifications\n\nGenerated from \`src/flows.js\` and \`src/data/summary.json\` by \`node analytics/build_flow_docs.mjs\`. Numbers are from the simulated dataset (as of ${S.as_of}).\n\nPriority when flows compete: checkout recovery > cart recovery > welcome > browse recovery. Browse recovery is skipped if any email went out in the last 16 hours.\n`
for (const f of FLOWS) {
  md += `\n## ${f.name}\n\n**Job:** ${f.job}\n\n**Trigger:** ${f.trigger}\n\n**Who enters:** ${f.entry}\n\n${f.filter ? `**Flow filter:** ${f.filter}\n\n` : ''}${f.branching ? '**Structure:** email 1 for everyone → wait until 10am next day → split: viewed a product since joining? Yes → product path (WP1 product education day 1, WP2 objections day 3, WP3 reviews day 5). No → brand path (WB1 routine day 1 → split: viewed a product since? Yes → WP2, WP3. No → WB2 myths day 3, WB3 proof day 5). Both → W5 last call day 7 → code expires day 9 → split by engagement: 3+ visits = hidden buyer; clicked or browsed = education track N1–N4 weekly from day 14; nothing = low-frequency campaigns.\n\n' : ''}**Exits and hand-offs**\n${f.exits.map(x => '- ' + x).join('\n')}\n\n**Rules**\n${f.rules.map(x => '- ' + x).join('\n')}\n\n`
  md += `| # | When | Path | Email | Goal | Subject | Sent | Click | Orders per send | Revenue |\n|---|---|---|---|---|---|---:|---:|---:|---:|\n`
  f.emails.forEach((e, i) => { const p = P[e.id]; md += `| ${i + 1} | ${e.when} | ${e.path || 'all'} | ${e.name} | ${e.goal} | ${e.subject.replace(/\|/g, '\\|')} | ${p.sent.toLocaleString('en-US')} | ${pct(p.clicked, p.sent, 2)} | ${pct(p.orders, p.sent, 2)} | $${Math.round(p.revenue).toLocaleString('en-US')} |\n` })
  md += `\n**Email blueprints**\n\n`
  f.emails.filter(e => e.wire.length).forEach((e, i) => { md += `*${e.id}, ${e.name}.* Preview text: "${e.preview}" Watch: ${e.watch}\n\n${e.wire.map(([k, t, s]) => `1. ${t.replace(/\|/g, ' / ')}${s ? ' — ' + s : ''}`).join('\n')}\n\n` })
  md += `Ends: ${f.end.when}, ${f.end.title.toLowerCase()}. ${f.end.note}\n`
}
writeFileSync(new URL('../docs/flow-specifications.md', import.meta.url), md)
console.log('wrote docs/flow-specifications.md')
