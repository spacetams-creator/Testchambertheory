// Turns the comment or issue that starts with /oc into what DeepSeek is asked, and picks the branch it works on.
// Only the owner's words, and what this workflow wrote itself, are passed on: the repository is public, and anyone can comment.
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
const { GITHUB_API_URL: api, GITHUB_REPOSITORY: repo, GITHUB_REPOSITORY_OWNER: owner, GITHUB_EVENT_PATH, GITHUB_OUTPUT, GITHUB_RUN_NUMBER, RUNNER_TEMP, GH_TOKEN, ASK } = process.env;
process.on('uncaughtException', e => { writeFileSync(`${RUNNER_TEMP}/out/why.txt`, e.message); console.error(e); process.exit(1); }); // publish.sh passes this on to the owner
const get = async path => { const r = await fetch(`${api}/repos/${repo}/${path}`, { headers: { authorization: `Bearer ${GH_TOKEN}`, accept: 'application/vnd.github+json' } }); if (!r.ok) throw Error(`GitHub answered ${r.status} for ${path}`); return r.json(); };
const all = async path => { const a = []; for (let p = 1; ; p++) { const b = await get(`${path}?per_page=100&page=${p}`); a.push(...b); if (b.length < 100) return a; } };
const ours = x => x.user?.login === owner || x.user?.login === 'github-actions[bot]', clean = s => (s || '').replace(/^\s*\/(opencode|oc)\b[ \t]*/i, '').trim();

const e = JSON.parse(readFileSync(GITHUB_EVENT_PATH, 'utf8')), n = (e.issue || e.pull_request).number, home = `${repo}`.toLowerCase();
let pr = e.pull_request || e.issue?.pull_request ? await get(`pulls/${n}`) : null; const issue = pr ? null : e.issue;
if (issue) pr = (await all('pulls')).find(p => p.head.ref.startsWith(`deepseek/issue-${n}-`)) || null; // asked again on the same issue: carry on with its pull request
if (pr && pr.head.repo?.full_name.toLowerCase() !== home) throw Error('That pull request comes from someone else’s copy of the repository. DeepSeek only works on branches of this one.');
if (pr && pr.state !== 'open') throw Error('That pull request is closed. Open a new issue for the next change.');

const branch = pr ? pr.head.ref : `deepseek/issue-${n}-${GITHUB_RUN_NUMBER}`, title = clean(issue?.title || pr?.title).split('\n')[0].slice(0, 100) || `Issue ${n}`;
let ask = e.comment ? clean(e.comment.body) : [clean(issue.title), clean(issue.body)].filter(Boolean).join('\n\n');
if (e.comment?.path) ask += `\n\nThis is about ${e.comment.path}, line ${e.comment.line ?? e.comment.original_line}:\n\`\`\`diff\n${e.comment.diff_hunk}\n\`\`\``;
if (!ask) ask = pr ? 'Do what the latest review below asks for.' : 'Do what this issue asks for.';

const said = [];
if (issue && e.comment) said.push({ at: issue.created_at, who: issue, text: `${issue.title}\n\n${issue.body || ''}` });
for (const c of await all(`issues/${n}/comments`)) said.push({ at: c.created_at, who: c, text: c.body, id: c.id });
if (pr) {
  if (pr.number !== n) for (const c of await all(`issues/${pr.number}/comments`)) said.push({ at: c.created_at, who: c, text: c.body });
  said.push({ at: pr.created_at, who: pr, text: `${pr.title}\n\n${pr.body || ''}` });
  for (const r of await all(`pulls/${pr.number}/reviews`)) if (r.body) said.push({ at: r.submitted_at, who: r, text: `Review: ${r.body}` });
  for (const c of await all(`pulls/${pr.number}/comments`)) said.push({ at: c.created_at, who: c, text: `On ${c.path}, line ${c.line ?? c.original_line}: ${c.body}`, id: c.id });
}
const talk = said.filter(s => ours(s.who) && s.id !== e.comment?.id).sort((a, b) => a.at < b.at ? -1 : 1).map(s => `### ${s.who.user.login}, ${s.at}\n\n${s.text}`).join('\n\n');

writeFileSync(ASK, `${ask}

---
You are working in a fresh copy of the repository, on the branch ${branch}. Follow AGENTS.md.
Nobody is there to answer questions: choose the most likely reading, do the work, and say what you chose.
Leave your changes in the files. Don't commit, push or open a pull request: that happens after you finish, and someone reviews it.
End with the line "## Summary" and, under it, a few sentences for the owner, who is not a programmer: what changed in the game, how to try it, and what you could not check.
${talk ? `\n## What was said before\n\n${talk}\n` : ''}`);
appendFileSync(GITHUB_OUTPUT, `branch=${branch}\nnumber=${n}\npr=${pr?.number || ''}\ntitle=${title}\n`);
console.log(`Asked on #${n}, working on ${branch}${pr ? `, pull request #${pr.number}` : ''}`);
