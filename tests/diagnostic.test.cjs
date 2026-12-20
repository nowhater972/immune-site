const test = require('node:test');
const assert = require('node:assert/strict');
const { analyse, fromFiles, fromHandle } = require('../diagnostic.js');
const root = 'GTA5.exe';
const good = [root, 'ScriptHookV.dll', 'dinput8.dll', 'ScriptHookVDotNet.asi',
  'ScriptHookVDotNet2.dll', 'ScriptHookVDotNet3.dll', 'scripts/LemonUI.SHVDN3.dll'];
const status = (report,key) => report.checks.find(c=>c.key===key)?.status;

test('Legacy: full SHVDN3 installation', () => {
  const r = analyse(good);
  assert.equal(r.edition,'Legacy');
  assert.equal(r.checks.length,6);
  assert.ok(r.checks.every(c=>c.status==='ok'));
});
test('Enhanced: case-insensitive Windows paths, wrong folder, missing prerequisite', () => {
  const r = analyse(['gta5_ENHANCED.exe','SCRIPTS\\Scripts\\LEMONui.shvdn3.dll']);
  assert.equal(r.edition,'Enhanced');
  assert.equal(status(r,'ui3'),'moved');
  assert.equal(status(r,'net3'),'missing');
  assert.equal(r.checks[0].target,'scripts/LemonUI.SHVDN3.dll');
});
test('Report contains no private or unrelated entries', () => {
  assert.deepEqual(analyse([...good,'private/Memo.txt','C:/Users/personal/credentials','../dinput8.dll','backup/LemonUI.SHVDN3.dll']),analyse(good));
});
test('Reject empty directory, parent and ambiguous edition', () => {
  assert.throws(()=>analyse([]),/root/);
  assert.throws(()=>analyse(['Grand Theft Auto V/GTA5.exe']),/root/);
  assert.throws(()=>analyse([root,'GTA5_Enhanced.exe']),/ambiguous/);
});
test('Optional packages are only expected on evidence or explicit selection', () => {
  assert.equal(analyse([root,'other.asi']).checks.length,0);
  assert.equal(status(analyse([root,'ScriptHookV.dll']),'ui3'),undefined);
  assert.equal(status(analyse([root],'net'),'ui3'),undefined);
  assert.equal(status(analyse([root],'ui3'),'ui3'),'missing');
  assert.equal(status(analyse([root,'scripts/LemonUI.SHVDN2.dll']),'ui3'),undefined);
  assert.equal(status(analyse([root,'scripts/LemonUI.SHVDN2.dll']),'ui2'),'ok');
  assert.throws(()=>analyse(good,'other'),/profile/);
});
test('Copies and alternative loaders require review', () => {
  assert.equal(status(analyse([...good,'bin/ScriptHookV.dll']),'hook'),'copies');
  const alt=analyse([root,'version.dll','NativeTrainer.asi']);
  assert.equal(alt.alternate,true);
  assert.equal(status(alt,'loader'),'review');
});
test('Folder input removes one root only', () => {
  const names = good.map(p=>({webkitRelativePath:'Private Folder/'+p}));
  assert.deepEqual(fromFiles(names),analyse(good));
  assert.throws(()=>fromFiles([{name:root}]),/unsupported/);
  assert.throws(()=>fromFiles([{webkitRelativePath:'parent/child/'+root}]),/root/);
});
test('Directory handles enumerate narrowly, never reading bytes', async () => {
  const file={kind:'file',getFile(){assert.fail('read bytes')}};
  const dir=entries=>({kind:'directory',async *entries(){yield* entries}});
  const ignored={kind:'directory',entries(){assert.fail('visited unrelated folder')}};
  const handle=dir([...good.slice(0,6).map(p=>[p,file]),['Documents',ignored],['Scripts',dir([['LemonUI.SHVDN3.dll',file]])]]);
  assert.deepEqual(await fromHandle(handle),analyse(good));
  await assert.rejects(fromHandle(handle,'auto',AbortSignal.abort()),{name:'AbortError'});
  await assert.rejects(fromHandle(dir([['scripts',ignored]])),/root/);
});
