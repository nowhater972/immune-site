// File names, not binaries. These are deliberately partial Windows layout checks.
// SteamDB depots 489832, 489833, 72851, 72852, 72853, 271591 and 3240225.
const gameEngine = (() => {
  'use strict';
  const known = [
    {key:'489830', family:'skyrim', title:'Skyrim Special Edition', aliases:['skyrim','skyrim se','skyrim ae','skyrim special edition','skyrim anniversary edition','the elder scrolls v skyrim special edition','the elder scrolls v skyrim anniversary edition','tes5se','tesvse'], files:['SkyrimSE.exe','SkyrimSELauncher.exe','Data/Skyrim.esm','Data/Update.esm','Data/Dawnguard.esm','Data/HearthFires.esm','Data/Dragonborn.esm']},
    {key:'72850', family:'skyrim', title:'Skyrim (2011)', aliases:['skyrim','the elder scrolls v skyrim','skyrim 2011','skyrim classic','tesv','tes5','skyrim legendary edition'], files:['TESV.exe','SkyrimLauncher.exe','Data/Skyrim.esm','Data/Update.esm']},
    {key:'3240220',family:'gta',title:'GTA V Enhanced', aliases:['gta','gta 5','gta v','grand theft auto v','grand theft auto 5','grand theft auto v enhanced','gta 5 enhanced','gta v enhanced'],files:['GTA5_Enhanced.exe','PlayGTAV.exe','update/update.rpf','update/update2.rpf','update/x64/metadata.dat']},
    {key:'271590',family:'gta',title:'GTA V Legacy',aliases:['gta','gta 5','gta v','grand theft auto v','grand theft auto 5','grand theft auto v legacy','gta 5 legacy','gta v legacy'],files:['GTA5.exe','PlayGTAV.exe','GTAVLauncher.exe','x64/metadata.dat','title.rgl']}
  ];
  const fail=(code,detail='')=>{throw Object.assign(new Error(code),{code,detail})};
  const lower=s=>s.normalize('NFC').toLowerCase();
  const norm=s=>lower(s).normalize('NFD').replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]+/gu,'');
  const leaf=s=>s.slice(s.lastIndexOf('/')+1);
  const dir=s=>s.slice(0,s.lastIndexOf('/')+1);
  const valid=s=>typeof s==='string' && s.length>0 && s.length<=4096 &&
    !/[\x00-\x1f\\\u202a-\u202e\u2066-\u2069]/.test(s) && s.split('/').every(k=>k!==''&&k!=='.'&&k!=='..');
  const matches=(query)=>{
    const q=norm(query);
    if(!q||query.length>120)return [];
    return known.filter(g=>g.key===q||g.aliases.some(a=>norm(a).startsWith(q)));
  };
  const custom=title=>{
    if(typeof title!=='string'||title.length>120||!norm(title)||!valid(title)||title.includes('/'))fail('badTitle');
    return {title:title.trim(),key:'local-'+norm(title),files:[],aliases:[title.trim()]};
  };
  const exact=(g,s)=>g.key===s||g.aliases.some(a=>norm(a)===norm(s));
  const byKey=k=>known.find(g=>g.key===k);
  const evidence=new Map(known.map(g=>[lower(g.files[0]),g]));
  const targets=g=>g.files.map(lower);
  // Select an installation from a folder, a parent folder or a Steam library.
  // Never run an executable. Only the matching manifest fields are retained.
  async function identify(game,files,signal){
    if(!files?.length)fail('empty');
    let root='';
    const all=[],locations=new Map(),exeLocations=[],seenSteam=[],library=new Map();
    const register=(base,profile)=>{
      if(!locations.has(base))locations.set(base,new Set());
      locations.get(base).add(profile);
    };
    const allow=game?new Set([norm(game.title),...game.aliases.map(norm)]):new Set();
    const pathMatches=path=>allow.has(norm(leaf(path.replace(/\/$/,''))));
    for(let i=0;i<files.length;i++){
      if(i%4000===0){check(signal);if(i)await delay()}
      const file=files[i],path=file.webkitRelativePath||file.relativePath;
      if(!path||!valid(path)||!path.includes('/'))fail('paths');
      const top=path.split('/',1)[0];
      if(!root)root=top;
      if(top!==root)fail('mixed');
      const key=lower(leaf(path));
      all.push({path,file});
      const k=evidence.get(key);
      if(k)register(dir(path),k);
      if(!game&&!k){
        const owner=alternates.get(key);
        if(owner)register(dir(path),owner);
      }
      if(key.endsWith('.exe')&&allow.has(norm(key.slice(0,-4))))exeLocations.push(dir(path));
      if(/^appmanifest_\d+\.acf$/.test(key)&&file.size<=1500000&&typeof file.text==='function'){
        try{
          const value=await file.text();
          const get=name=>value.match(new RegExp('"'+name+'"\\s*"([^"]+)"','i'))?.[1]||'';
          const id=get('appid'),name=get('name'),folder=get('installdir'),build=get('buildid');
          if(key!=='appmanifest_'+id+'.acf'||!valid(folder)||folder.includes('/')||!name)continue;
          const base=dir(path)+'common/'+folder+'/';
          library.set(lower(base),{base,id,name,build:/^\d+$/.test(build)?build:''});
          const matchesId=game&&(game.key===id||(!game.files.length&&norm(name)===norm(game.title)));
          if(matchesId)seenSteam.push({base,id,build:/^\d+$/.test(build)?build:''});
        }catch(e){ /* an unreadable unrelated manifest isn't required */ }
      }
    }
    check(signal);
    const primary=root+'/';
    let detectedBy='';
    if(!game){
      const candidates=[...locations.entries()];
      const direct=locations.get(primary);
      if(direct?.size>1||(!direct&&candidates.some(([,set])=>set.size>1)))fail('mixed');
      if(!direct&&candidates.length>1)fail('multiple');
      let manifest=null;
      if(library.size&&!direct){
        const bases=new Map();
        for(const row of all){
          const i=lower(row.path).indexOf('/common/');
          if(i<0)continue;
          const end=row.path.indexOf('/',i+8);
          if(end>0)bases.set(lower(row.path.slice(0,end+1)),row.path.slice(0,end+1));
        }
        const found=[...library.entries()].filter(([k])=>bases.has(k));
        if(found.length>1)fail('multiple');
        if(found.length===1){
          const [k,item]=found[0];
          manifest={...item,base:bases.get(k)};
          if(candidates.length&&candidates[0][0]!==manifest.base)fail('multiple');
          seenSteam.push(manifest);
        }
      }
      const selected=direct||candidates[0]?.[1];
      if(selected){
        game=selected.values().next().value;
        detectedBy='markers';
      }else if(manifest){
        game=byKey(manifest.id)||custom(manifest.name.replace(/[\\/]/g,' ').slice(0,120));
        detectedBy='steam';
      }else{
        // Keep unknown folders usable without treating the folder name as proof.
        game=custom(root.slice(0,120));
        detectedBy='folder';
      }
      allow.add(norm(game.title));
    }
    const roots=[...locations].filter(([,set])=>set.has(game)).map(([d])=>d);
    const unique=arr=>[...new Set(arr)];
    let base='';
    if(game.files.length){
      // Prioritise a game at the root over a nested copy in a backup folder.
      if(locations.has(primary)&&!locations.get(primary).has(game))fail('wrong',[...locations.get(primary)][0].title);
      const steam=seenSteam.filter(s=>roots.includes(s.base));
      if(roots.includes(primary))base=primary;
      else if(steam.length===1)base=steam[0].base;
      else if(roots.length===1)base=roots[0];
      else if(roots.length>1)fail('multiple');
      else {
        // A missing executable can still be diagnosed using edition-specific files.
        const second=game.family==='skyrim'?game.files[1]:game.key==='271590'?'GTAVLauncher.exe':'GTA5_Enhanced_BE.exe';
        const alt=unique(all.filter(f=>lower(leaf(f.path))===lower(second)).map(f=>dir(f.path)));
        const third=game.key==='271590'?game.files[1]:game.files[2];
        const list=alt.filter(d=>all.some(f=>lower(f.path)===lower(d+third)));
        if(list.length===1)base=list[0];
        else if(list.length>1)fail('multiple');
        else if(locations.size===1)fail('wrong',[...[...locations.values()][0]][0].title);
        else fail('unconfirmed',game.files[0]);
      }
    }else{
      if(seenSteam.length>1)fail('multiple');
      if(seenSteam.length===1)base=seenSteam[0].base;
      if(!base&&pathMatches(primary))base=primary;
      if(!base){
        const set=new Set();
        for(const row of all){
          const pieces=dir(row.path).split('/');
          for(let n=1;n<pieces.length-1;n++){
            if(allow.has(norm(pieces[n]))){set.add(pieces.slice(0,n+1).join('/')+'/');break}
          }
          if(set.size>1)fail('multiple');
        }
        base=[...set][0]||'';
      }
      if(!base&&unique(exeLocations).length>1)fail('multiple');
      if(!base)base=exeLocations[0];
      if(!base&&locations.size===1)fail('wrong',[...[...locations.values()][0]][0].title);
      if(!base)fail('unknown',game.title);
    }
    const identified=locations.get(base);
    if(identified?.size>1)fail('mixed');
    if(identified?.size&&!identified.has(game))fail('wrong',[...identified][0].title);
    const entries=new Map();
    for(const row of all){
      if(!row.path.startsWith(base))continue;
      const name=row.path.slice(base.length),id=lower(name);
      if(entries.has(id))fail('collision',name);
      entries.set(id,{path:name,size:row.file.size,file:row.file});
    }
    if(!entries.size)fail('empty');
    if(game.files.length){
      const hits=targets(game).filter(k=>entries.has(k));
      const rivals=known.filter(g=>g.family!==game.family);
      for(const rival of rivals){
        if(targets(rival).slice(1).filter(k=>entries.has(k)).length>=2)fail('mixed');
      }
      if(hits.length<2)fail('unconfirmed',game.files.slice(0,2).join(' + '));
    }else{
      for(const [key] of locations){
        if(key.startsWith(base)&&key!==base)fail('mixed');
      }
    }
    const info=library.get(lower(base));
    if(info&&game.files.length&&info.id!==game.key)fail('wrong',byKey(info.id)?.title||'Steam #'+info.id);
    return {game,root:base.slice(0,-1),entries,steam:info?.id||'',build:info?.build||'',
      detectedBy:detectedBy||(game.files.length?'markers':info?'steam':'folder')};
  }
  const alternates=new Map([['skyrimselauncher.exe',known[0]],['skyrimlauncher.exe',known[1]],['gta5_enhanced_be.exe',known[2]],['gtavlauncher.exe',known[3]]]);
  const detect=(files,signal)=>identify(null,files,signal);
  function markers(profile){
    const found=[];
    for(const path of profile.game.files){
      const item=profile.entries.get(lower(path));
      const near=!item&&[...profile.entries.values()].find(e=>lower(leaf(e.path))===lower(leaf(path)));
      const state=item?(item.size?'present':'emptyFile'):near?'misplaced':'missing';
      found.push({path,state,where:near?.path||'',after:item?.size});
    }
    return found.sort((a,b)=>Number(a.state==='present')-Number(b.state==='present'));
  }
  function compatible(a,b){
    if(a.game.key!==b.game.key||(a.steam&&b.steam&&a.steam!==b.steam))fail('wrong',b.game.title);
    if(a.build&&b.build&&a.build!==b.build)fail('build',a.build+' / '+b.build);
    if(!a.game.files.length){
      const executables=[...a.entries.keys()].filter(k=>k.endsWith('.exe'));
      const keys=executables.length?executables:[...a.entries.keys()];
      if(!keys.some(k=>b.entries.has(k)))fail('overlap');
    }
  }
  const block=16*1024*1024;
  const check=signal=>{if(signal?.aborted)fail('cancel')};
  const delay=()=>new Promise(resolve=>setTimeout(resolve,0));
  const hashString=buf=>Array.from(new Uint8Array(buf),n=>n.toString(16).padStart(2,'0')).join('');
  async function fingerprint(row,signal,progress){
    if(row.hash!==undefined)return row.hash;
    if(!globalThis.crypto?.subtle)fail('unsupported');
    const parts=[];
    for(let start=0;start<row.size;start+=block){
      check(signal);
      const data=await row.file.slice(start,start+block).arrayBuffer();
      if(data.byteLength!==Math.min(block,row.size-start))fail('read',row.path);
      parts.push(hashString(await globalThis.crypto.subtle.digest('SHA-256',data)));
      progress(data.byteLength);
    }
    check(signal);
    return parts.join('');
  }
  const total=profile=>[...profile.entries.values()].reduce((s,r)=>s+r.size,0);
  async function snapshot(profile,signal,progress){
    const files=[],size=total(profile);
    let done=0;
    for(const row of profile.entries.values()){
      check(signal);
      files.push([row.path,row.size,await fingerprint(row,signal,n=>progress(done+=n,size))]);
      if(files.length%500===0)await delay();
    }
    return {format:'Rewind-local-v1',game:profile.game.key,title:profile.game.title,steam:profile.steam,build:profile.build,time:Date.now(),files};
  }
  async function restore(data,expected,signal){
    if(data?.format!=='Rewind-local-v1'||!Array.isArray(data.files)||!data.files.length||
       ![data.steam,data.build].every(k=>typeof k==='string'&&/^\d{0,24}$/.test(k))||
       !Number.isSafeInteger(data.time)||data.time<=0||data.time>8640000000000000)fail('invalid');
    const game=byKey(data.game)||custom(data.title);
    if(game.key!==data.game||game.title!==data.title||game.files.length&&(data.steam&&data.steam!==game.key))fail('invalid');
    if(expected&&game.key!==expected.key)fail('wrong',game.title);
    const entries=new Map();
    for(const values of data.files){
      if(!Array.isArray(values)||values.length!==3)fail('invalid');
      const [path,size,hash]=values;
      if(!valid(path)||!Number.isSafeInteger(size)||size<0||typeof hash!=='string'||
        hash.length!==64*Math.ceil(size/block)||!/^[a-f0-9]*$/.test(hash)||entries.has(lower(path)))fail('invalid');
      entries.set(lower(path),{path,size,hash});
      if(entries.size%6000===0){await delay();check(signal)}
    }
    const profile={game,entries,steam:data.steam,build:data.build,time:data.time};
    for(const [name,owner] of evidence)if(entries.has(name)&&game!==owner)fail('invalid');
    if(game.files.length&&targets(game).filter(k=>entries.has(k)).length<2)fail('invalid');
    return profile;
  }
  async function compare(before,after,signal,progress){
    compatible(before,after);
    const rows=[];
    let done=0,size=0;
    for(const [k,v] of before.entries){
      if(v.size===after.entries.get(k)?.size)size+=(v.hash===undefined?2:1)*v.size;
    }
    const advance=n=>progress(done+=n,size);
    let count=0;
    for(const [k,v] of before.entries){
      check(signal);
      if(++count%2000===0)await delay();
      const cur=after.entries.get(k);
      if(!cur)rows.push({path:v.path,before:v.size,state:'missing'});
      else if(v.size!==cur.size||await fingerprint(v,signal,advance)!==await fingerprint(cur,signal,advance)){
        rows.push({path:cur.path,before:v.size,after:cur.size,state:'changed'});
      }
    }
    for(const [k,v] of after.entries){
      if(!before.entries.has(k))rows.push({path:v.path,after:v.size,state:'added'});
    }
    check(signal);
    return rows;
  }
  return {known,custom,matches,exact,byKey,leaf,dir,detect,identify,markers,snapshot,restore,compare,fail,lower};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=gameEngine;
