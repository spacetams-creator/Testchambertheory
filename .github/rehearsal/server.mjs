// Stand-in for DeepSeek and for the GitHub API. First turn: tool calls. Then: a summary.
import { createServer } from 'node:http'; import { appendFileSync, readFileSync } from 'node:fs';
const log = process.env.LOG, script = () => JSON.parse(readFileSync(process.env.SCRIPT, 'utf8')), gh = () => JSON.parse(readFileSync(process.env.GH, 'utf8'));
createServer((q, r) => { let b = ''; q.on('data', d => b += d); q.on('end', () => {
  if (q.url.startsWith('/gh/')) { const p = q.url.slice(3), k = p.replace(/[?&](per_page|page)=\d+/g, ''), pg = +(p.match(/[?&]page=(\d+)/)?.[1] || 1); const v = gh()[k]; appendFileSync(log, `GH ${p} auth=${!!q.headers.authorization}\n`); if (v === undefined) { r.writeHead(404).end('{}'); return; } r.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(Array.isArray(v) && pg > 1 ? [] : v)); return; }
  const m = JSON.parse(b), tools = (m.tools || []).map(t => t.function.name), done = m.messages.filter(x => x.role === 'tool').length, S = script();
  appendFileSync(log, `LLM ${q.url} model=${m.model} effort=${m.reasoning_effort} key=${(q.headers.authorization || '').slice(0, 14)} tools=${tools.length} done=${done}\n`);
  if (tools.length && !done) appendFileSync(log + '.prompt', JSON.stringify(m.messages, null, 1)); for (const t of m.messages.filter(x => x.role === 'tool').slice(-1)) appendFileSync(log, `  result: ${String(typeof t.content === 'string' ? t.content : JSON.stringify(t.content)).slice(0, 300)}\n`);
  if (S.status) { r.writeHead(S.status, { 'content-type': 'application/json' }).end(JSON.stringify({ error: { message: S.error } })); return; }
  r.writeHead(200, { 'content-type': 'text/event-stream' }); const ev = d => r.write('data: ' + JSON.stringify({ id: 'x', object: 'chat.completion.chunk', created: 1, model: m.model, choices: [d] }) + '\n\n');
  const c = tools.length ? S.calls[done] : null;
  if (c) { ev({ index: 0, delta: { role: 'assistant', content: '', reasoning_content: 'thinking' }, finish_reason: null }); ev({ index: 0, delta: { tool_calls: [{ index: 0, id: 'c' + done, type: 'function', function: { name: c[0], arguments: JSON.stringify(c[1]) } }] }, finish_reason: null }); ev({ index: 0, delta: {}, finish_reason: 'tool_calls' }); }
  else { ev({ index: 0, delta: { role: 'assistant', content: tools.length ? S.text : 'A title' }, finish_reason: null }); ev({ index: 0, delta: {}, finish_reason: 'stop' }); }
  r.write('data: [DONE]\n\n'); r.end(); }); }).listen(+process.env.PORT);
