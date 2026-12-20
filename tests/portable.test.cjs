const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { createHash } = require('node:crypto');
const { Script } = require('node:vm');
const html = fs.readFileSync(__dirname+'/../dist/Rewind.html','utf8');
test('Portable release has local assets and no remote dependencies',()=>{
  assert.doesNotMatch(html,/<script[^>]+src=|src="(?!data:)|url\('(?!data:)|href="Rewind.html"/);
  assert.match(html,/connect-src 'none'/);
  assert.match(html,/SIL OPEN FONT LICENSE/);
  assert.doesNotMatch(html,/sellauth|stripe|immune\.gg|onrender\.com|\bfetch\(|XMLHttpRequest/i);
});
test('Portable CSS and JS match their allowed CSP hashes',()=>{
  for (const tag of ['style','script']) {
    const content = html.split('<'+tag+'>')[1].split('</'+tag+'>')[0].replace(/\r\n?/g,'\n');
    const hash = createHash('sha256').update(content).digest('base64');
    assert.ok(html.includes(tag+"-src 'sha256-"+hash+"'"));
    if(tag==='script') new Script(content);
  }
});
test('All static controls have matching targets and unique IDs',()=>{
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(new Set(ids).size,ids.length);
  for(const [,id] of html.matchAll(/\$\('([^']+)'\)|href="#([^"]+)"/g)) if(id) assert.ok(ids.includes(id),id);
  for(const [,id] of html.matchAll(/(?:aria-controls="|href="#)([^"]+)"/g)) assert.ok(ids.includes(id),id);
});
