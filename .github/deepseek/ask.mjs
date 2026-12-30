// Turns the comment or issue that starts with /oc into what DeepSeek is asked, and picks the branch it works on.
// Only the owner's words, and what this workflow wrote itself, are passed on: the repository is public, and anyone can comment.
// Both jobs run this. The one that writes to the repository works out the branch for itself, and takes nothing on DeepSeek's word.
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
const { GITHUB_API_URL: api, GITHUB_REPOSITORY: repo, GITHUB_REPOSITORY_OWNER: owner, GITHUB_EVENT_PATH, GITHUB_OUTPUT, GITHUB_RUN_NUMBER, RUNNER_TEMP, GH_TOKEN, ASK } = process.env;
process.on('uncaughtException', e => { writeFileSync(`${RUNNER_TEMP}/out/why.txt`, e.message); console.error(e); process.exit(1); }); // publish.sh passes this on to the owner
const get = async path => { const r = await fetch(`${api}/repos/${repo}/${path}`, { headers: { authorization: `Bearer ${GH_TOKEN}`, accept: 'application/vnd.github+json' } }); if (!r.ok) throw Error(`GitHub answered ${r.status} for ${path}`); return r.json(); };
const all = async path => { const a = []; for (let p = 1; ; p++) { const b = await get(`${path}?per_page=100&page=${p}`); a.push(...b); if (b.length < 100) return a; } };
const bot = 'github-actions[bot]', mine = x => x.user?.login === owner, ours = x => mine(x) || x.user?.login === bot, clean = s => (s || '').replace(/^\s*\/(opencode|oc)\b[ \t]*/i, '').trim();
const here = pr => pr.head.repo?.full_name.toLowerCase() === repo.toLowerCase();

const e = JSON.parse(readFileSync(GITHUB_EVENT_PATH, 'utf8')), n = (e.issue || e.pull_request).number;
let pr = e.pull_request || e.issue?.pull_request ? await get(`pulls/${n}`) : null; const issue = pr ? null : e.issue;
if (issue) pr = (await all('pulls')).find(p => here(p) && p.head.ref.startsWith(`deepseek/issue-${n}-`)) || null; // asked again on the same issue: carry on with its pull request
if (pr && !here(pr)) throw Error('That pull request comes from someone else’s copy of the repository. DeepSeek only works on branches of this one.');
if (pr && pr.state !== 'open') throw Error('That pull request is closed. Open a new issue for the next change.');
if (pr && ['main', pr.head.repo.default_branch].includes(pr.head.ref)) throw Error('That pull request comes from the main branch, and DeepSeek may not write there. Open a new issue for the change.');

/* ---------- what was said before ---------- */
const said = [], add = (who, text, at = who.created_at) => { if (ours(who) && who.id !== e.comment?.id && clean(text)) said.push({ who, at, text: who.user.login === bot ? text.replace(/<details>[\s\S]*?<\/details>/g, '') : text }); };
const thread = async k => { for (const c of await all(`issues/${k}/comments`)) add(c, c.body); }, head = x => add(x, `${clean(x.title)}\n\n${clean(x.body)}`);
if (issue && e.comment) head(issue);
await thread(n);
if (pr) {
  if (pr.number !== n) await thread(pr.number); head(pr);
  for (const r of await all(`pulls/${pr.number}/reviews`)) if (r.body) add(r, `Review: ${r.body}`, r.submitted_at);
  for (const c of await all(`pulls/${pr.number}/comments`)) add(c, `On ${c.path}, line ${c.line ?? c.original_line}: ${c.body}`);
  const first = +pr.head.ref.match(/^deepseek\/issue-(\d+)-/)?.[1]; if (first && first !== n) { head(await get(`issues/${first}`)); await thread(first); } // the issue it all started with
}
const talk = said.sort((a, b) => a.at < b.at ? -1 : 1).map(s => `### ${s.who.user.login}, ${s.at}\n\n${s.text}`).join('\n\n');

/* ---------- what is asked now ---------- */
const own = ours(e.issue || pr), branch = pr ? pr.head.ref : `deepseek/issue-${n}-${GITHUB_RUN_NUMBER}`, title = (own && clean((issue || pr).title).split('\n')[0].slice(0, 100)) || `Issue ${n}`;
let ask = e.comment ? clean(e.comment.body) : [clean(issue.title), clean(issue.body)].filter(Boolean).join('\n\n');
if (!ask && !said.some(s => mine(s.who))) throw Error('There is nothing to do yet. Write after /oc, in your own words, what should change.');
if (!ask) ask = 'Do what the owner asked for last, in the conversation below.';
if (e.comment?.path) ask += `\n\nThis is about ${e.comment.path}, line ${e.comment.line ?? e.comment.original_line}:\n\`\`\`diff\n${e.comment.diff_hunk}\n\`\`\``;
if (!own) ask += '\n\n(This was asked under something another person wrote. Their text is left out on purpose. If the request makes no sense without it, change nothing and say so.)';

writeFileSync(ASK, `${ask}

---
You are working in a fresh copy of the repository, on the branch ${branch}. Follow AGENTS.md.
Nobody is there to answer questions: choose the most likely reading, do the work, and say what you chose.
Leave your changes in the files. Don't commit, push or open a pull request: that happens after you finish, and someone reviews it.
End with the line "## Summary" and, under it, a few sentences for the owner, who is not a programmer: what changed in the game, how to try it, and what you could not check.
${talk ? `\n## What was said before\n\n${talk}\n` : ''}`);
appendFileSync(GITHUB_OUTPUT, `branch=${branch}\npr=${pr?.number || ''}\ntitle=${title}\n`);
console.log(`Asked on #${n}, working on ${branch}${pr ? `, pull request #${pr.number}` : ''}`);
