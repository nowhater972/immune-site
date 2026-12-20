/*
 * Rewind — GTA V story mode, standard layouts only.
 * Inputs are paths relative to the selected folder, never file contents.
 * Keep these checks in sync with the upstream guides linked below.
 */
(function (root) {
  'use strict';
  const docs = {
    shv: 'https://www.dev-c.com/gtav/scripthookv/',
    dotnet: 'https://github.com/scripthookvdotnet/scripthookvdotnet/wiki/User-Guides',
    enhanced: 'https://github.com/Chiheb-Bacha/ScriptHookVDotNetEnhanced#installation',
    lemon: 'https://github.com/LemonUIbyLemon/LemonUI#installation'
  };
  const games = {
    'gta5.exe': 'Legacy',
    'gta5_enhanced.exe': 'Enhanced'
  };
  const files = {
    hook: 'ScriptHookV.dll',
    loader: 'dinput8.dll',
    bridge: 'ScriptHookVDotNet.asi',
    net2: 'ScriptHookVDotNet2.dll',
    net3: 'ScriptHookVDotNet3.dll',
    ui2: 'LemonUI.SHVDN2.dll',
    ui3: 'LemonUI.SHVDN3.dll'
  };
  const profiles = ['auto', 'shv', 'net', 'ui3'];
  const folders = ['', 'scripts/', 'scripts/scripts/', 'plugins/', 'bin/', 'shvdn2/', 'shvdn3/',
    'scripts/shvdn2/', 'scripts/shvdn3/'];
  const expected = key => (key.startsWith('ui') ? 'scripts/' : '') + files[key];
  const known = new Map(Object.keys(files).map(key => [files[key].toLowerCase(), key]));
  const validPaths = new Set(Object.keys(games));
  for (const dir of folders) {
    for (const file of known.keys()) validPaths.add(dir + file);
  }
  // Strong signals for the standard setup. An arbitrary .asi or .dll alone is
  // not evidence that a specific optional dependency is required.
  validPaths.add('nativetrainer.asi');
  validPaths.add('dsound.dll');
  validPaths.add('version.dll');

  function normalise(path) {
    return path.trim().replaceAll('\\', '/').replace(/^\.\//, '').toLowerCase();
  }

  function reader() {
    const seen = new Set();
    function add(path) {
      const key = normalise(path);
      if (validPaths.has(key)) seen.add(key);
    }
    function finish(profile = 'auto') {
      if (!profiles.includes(profile)) throw Error('profile');
      const roots = Object.keys(games).filter(x => seen.has(x));
      if (!roots.length) throw Error('root');
      if (roots.length > 1) throw Error('ambiguous');
      const edition = games[roots[0]];
      const located = {};
      for (const key of Object.keys(files)) {
        located[key] = folders.filter(dir => seen.has(dir + files[key].toLowerCase()))
          .map(dir => dir + files[key]);
      }
      const has = key => located[key].length > 0;
      const wantsDotNet = ['net', 'ui3'].includes(profile)
        || ['bridge', 'net2', 'net3', 'ui2', 'ui3'].some(has);
      const wantsHook = profile !== 'auto' || wantsDotNet || has('hook') || seen.has('nativetrainer.asi');
      const checks = [];
      function inspect(key, doc) {
        const paths = located[key];
        const target = expected(key);
        const found = paths.includes(target);
        let status = !paths.length ? 'missing' : !found ? 'moved' : paths.length > 1 ? 'copies' : 'ok';
        // Presence of dinput8.dll cannot establish its role. Other ASI loaders exist.
        if (key === 'loader' && !found) status = 'review';
        checks.push({ key, file: files[key], paths, target, status, doc });
      }
      if (wantsHook) {
        inspect('hook', docs.shv);
        inspect('loader', docs.shv);
      }
      if (wantsDotNet) {
        const doc = edition === 'Enhanced' ? docs.enhanced : docs.dotnet;
        for (const key of ['bridge', 'net2', 'net3']) inspect(key, doc);
      }
      if (has('ui2')) inspect('ui2', docs.lemon);
      if (profile === 'ui3' || has('ui3')) inspect('ui3', docs.lemon);
      const order = ['moved', 'missing', 'copies', 'review', 'ok'];
      checks.sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status));
      return { edition, profile, checks, paths: Array.from(seen).sort(),
        alternate: seen.has('dsound.dll') || seen.has('version.dll') };
    }
    return { add, finish };
  }

  function analyse(paths, profile) {
    const scan = reader();
    for (const p of paths) scan.add(p);
    return scan.finish(profile);
  }

  // webkitdirectory prefixes every relative path with the name of the selected root.
  function fromFiles(list, profile) {
    const scan = reader();
    for (const file of list) {
      const p = file.webkitRelativePath;
      if (!p || !p.includes('/')) throw Error('unsupported');
      scan.add(p.slice(p.indexOf('/') + 1));
    }
    return scan.finish(profile);
  }

  // On supported browsers, only enumerate the root and a small set of mod folders.
  // Never call getFile(), request write permission or follow unrelated directories.
  async function fromHandle(handle, profile, signal) {
    const scan = reader();
    async function visit(dir, prefix) {
      const children = [];
      for await (const [name, entry] of dir.entries()) {
        if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
        const path = prefix + name.toLowerCase();
        if (entry.kind === 'file') scan.add(path);
        else if (folders.includes(path + '/')) children.push([entry, path + '/']);
      }
      if (!prefix) scan.finish(profile); // Don't descend if this isn't the game root.
      for (const child of children) await visit(...child);
    }
    await visit(handle, '');
    return scan.finish(profile);
  }
  const api = { analyse, reader, fromFiles, fromHandle, profiles };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Rewind = api;
})(globalThis);
