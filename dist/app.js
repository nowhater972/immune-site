'use strict';
(()=>{
const G=gameEngine,$=s=>document.querySelector(s),root=$('#app'),one=location.protocol==='file:'||document.body.hasAttribute('data-single');
const pages={index:'Accueil',diagnostic:'Diagnostic',espace:'Tableau de bord',jeux:'Mes jeux',historique:'Historique',rapport:'Rapport',reglages:'Réglages',aide:'Centre d’aide'};
const esc=s=>String(s??'').replace(/[<>"'&]/g,k=>({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','&':'&amp;'}[k]));
const ic=(k,n=18)=>`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[k]||icons.file}</svg>`;
const href=(page,arg='')=>(one?'#/':'')+page+(one?'':'.html')+(arg?'?v='+encodeURIComponent(arg):'');
const go=(page,text,cls='',arg='')=>`<a href="${href(page,arg)}" class="${cls}" data-page="${page}" data-val="${esc(arg)}">${text}</a>`;
const btn=(a,t,c='ghost',v='')=>`<button type="button" class="${c}" data-action="${a}" data-val="${esc(v)}">${t}</button>`;
const folder='<img class="folder" src="assets/folder.webp" alt="">';
const logo=()=>go('index','<i class="brandmark"></i>Rewind','logo');
const num=n=>n.toLocaleString('fr-FR'),date=t=>new Date(t).toLocaleString('fr-FR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',year:'numeric'});
const fmt=n=>n==null?'—':n<1000?n+' o':n<1e6?num(Math.round(n/100)/10)+' Ko':n<1e9?num(Math.round(n/1e5)/10)+' Mo':num(Math.round(n/1e8)/10)+' Go';
const key='rewind.studio.1',blank=()=>({name:'',save:true,games:[],reports:[],light:false});
let db=blank(),limited=false;
try{Object.assign(db,JSON.parse(localStorage.getItem(key)));localStorage.setItem(key,JSON.stringify(db))}catch{limited=true}
let page,arg,choice=null,active=null,reference=null,running=null,visibleReport,filter='all',count=30,search='',toastTimer;
const reports=new Map(),session=()=>{try{return JSON.parse(sessionStorage.getItem(key+'.latest'))}catch{return null}};
const states={added:['Ajouté','plus-circle'],missing:['Manquant','minus-circle'],changed:['Modifié','circle-dot'],present:['Présent','check-circle'],misplaced:['À vérifier','move-right'],emptyFile:['Vide','alert-circle']};
const example={id:'exemple',title:'Dossier de démonstration',demo:true,total:1824,kind:'Comparaison',rows:[
{path:'audio/menu.bank',state:'missing',before:4470000},{path:'mods/weather.pak',state:'added',after:12500000},{path:'config/graphics.ini',state:'changed',before:2300,after:3800},{path:'data/patch.pak',state:'changed',before:86500000,after:86500000}]};
const gameBy=k=>G.byKey(k)||db.games.find(g=>g.key===k)||(choice?.key===k?choice:null);
const names=r=>r.diff??r.rows.filter(f=>f.state!=='present').length;
const result=r=>r.kind==='Inventaire'?'Référence nécessaire':names(r)===0?(r.kind==='Comparaison'?'Aucune différence':'Repères présents'):names(r)===1?'1 écart':num(names(r))+' écarts';
const notify=msg=>{clearTimeout(toastTimer);$('#toast').textContent=msg;$('#toast').hidden=false;toastTimer=setTimeout(()=>$('#toast').hidden=true,4200)};
function save(){
 try{localStorage.setItem(key,JSON.stringify(db));limited=false;return true}catch{limited=true;notify('Stockage local indisponible ou plein. Exporte tes résultats avant de quitter.');return false}
}
function remember(g){
 if(!db.games.some(a=>a.key===g.key))db.games.unshift({key:g.key,title:g.title,files:[],aliases:[g.title]});
 save();
}
function navigate(p,a='',replace=false){
 const path=href(p,a);
 if(one){if(location.hash===path)render();else if(replace)location.replace(path);else location.hash=path}
 else{history[replace?'replaceState':'pushState']({},'',path);render()}
}
function header(){
 const link=(p,t)=>go(p,t,page===p?'selected':'');
 return `<header><div class="wrap bar">${logo()}<nav id="nav">${link('index','Accueil')}${link('diagnostic','Diagnostic')}${link('jeux','Mes jeux')}${link('aide','Aide')}</nav><div class="right">${go('espace',ic('panels-top-left',16)+' Mon espace','account')}<button id="burger" data-action="menu" aria-label="Menu" aria-expanded="false">${ic('menu',22)}</button></div></div></header>`;
}
const footer=()=>`<footer><div class="wrap foot">${logo()}<div>${go('aide','Mode d’emploi')}${go('aide','Confidentialité','','prive')}${go('reglages','Réglages')}</div><small>${ic('lock-keyhole',14)} Analyse locale</small></div></footer>`;
const start=(t='Choisir le dossier du jeu')=>btn('detect',ic('folder-open',21)+t+ic('arrow-right',17),'primary');
const sample=(t='Voir un exemple')=>go('rapport',t+ic('arrow-up-right',16),'subtle','exemple');
function home(){
 return `<div class="wrap home"><section class="hero"><div class="lead">
 <div class="eyebrow"><span class="pulse"></span> Diagnostic de jeux PC</div>
 <h1>Vérifie les fichiers<br>de tous tes jeux PC<span>.</span></h1>
 <p>Choisis le dossier de ton jeu. Rewind cherche à le reconnaître grâce aux fichiers qu’il contient, même si tu as renommé le dossier.</p>
 <div class="actions">${start()}${sample()}</div>
 <small>${ic('shield-check',16)} Lecture seule <b></b> Aucun fichier envoyé</small></div>
 <div class="art"><div class="gridlines"></div>${folder}</div></section>
 <section class="split"><div><div class="eyebrow">Le rapport</div><h2>Qu’est-ce qui a changé ?</h2>
 <p>Ouvre une ligne pour voir le chemin exact du fichier, une cause possible et la prochaine vérification à faire.</p>${sample('Ouvrir le rapport')}</div>
 <div class="box preview"><div class="row cap"><strong>${ic('files')} Fichiers du jeu</strong><small>Exemple</small></div>${example.rows.slice(0,3).map(fileRow).join('')}</div></section>
 <section class="how"><h2>Comment ça marche ?</h2><div class="steps">${[['Choisis le dossier','Ouvre le dossier d’installation du jeu sur ton PC. Aucun nom à saisir.'],['Détection automatique','Rewind cherche des fichiers caractéristiques pour identifier le jeu et son édition.'],['Compare les versions','Utilise une copie saine ou un relevé fait avant tes modifications pour comparer le contenu.']].map(([t,d],i)=>`<article><em>0${i+1}</em><h3>${t}</h3><p>${d}</p></article>`).join('')}</div>${go('aide','Consulter le guide '+ic('arrow-right'),'subtle')}</section></div>`;
}
function workspace(content){
 return `<div class="wrap frame"><aside><div class="person"><span>${esc(Array.from(db.name||'J')[0].toUpperCase())}</span><div><strong>${esc(db.name||'Joueur')}</strong><small>Profil local</small></div></div>
 <nav>${[['espace','layout-dashboard'],['jeux','gamepad-2'],['historique','history'],['reglages','settings-2']].map(([p,i])=>go(p,ic(i)+pages[p],page===p?'current':'')).join('')}</nav></aside>
 <section class="work">${limited?'<p class="warn">Ton navigateur ne conserve pas les données. Exporte ton rapport avant de quitter.</p>':''}${content}</section></div>`;
}
const title=(t,action='')=>`<div class="row heading"><h1>${t}</h1>${action}</div>`;
const empty=(icon,t,d,a='')=>`<div class="box empty">${ic(icon,32)}<h3>${t}</h3><p>${d}</p>${a}</div>`;
const itemGame=g=>`<div class="box game"><div class="row"><i>${ic('gamepad-2',26)}</i>${btn('forget',ic('x',17)+'<span class="sr">Retirer ce jeu</span>','quiet',g.key)}</div><h3>${esc(g.title)}</h3><small>${G.byKey(g.key)?'Édition reconnue':'Comparaison locale'}</small><div class="actions">${go('diagnostic','Analyser '+ic('arrow-right',16),'ghost',g.key)}${go('historique','Historique','subtle',g.key)}</div></div>`;
function listReports(rows){
 return rows.length?`<div class="box">${rows.map(r=>`<div class="history">${go('rapport',`<i>${ic('file-text',20)}</i><div><strong>${esc(r.title)}</strong><small>${date(r.time)} · ${r.kind}</small></div><span>${result(r)}</span>${ic('chevron-right',17)}`,'',r.id)}${page==='historique'?btn('delete',ic('trash-2',16)+'<span class="sr">Supprimer ce rapport</span>','quiet',r.id):''}</div>`).join('')}</div>`:
 empty('history','Aucun rapport ici',db.save?'Tes prochains diagnostics apparaîtront ici.':'La sauvegarde automatique est désactivée.',sample('Explorer le rapport d’exemple'));
}
function dashboard(){
 return workspace(`${title('Tableau de bord')}<div class="banner box"><div><h2>${db.name?'Bonjour '+esc(db.name)+'.':'Prêt à vérifier un jeu ?'}</h2><p>Retrouve tes jeux et tes derniers contrôles sur cet appareil.</p>${start('Nouveau diagnostic')}</div>${folder}</div>
 <div class="metrics">${go('jeux',ic('gamepad-2')+' Mes jeux <strong>'+db.games.length+'</strong>','box')}${go('historique',ic('history')+' Rapports enregistrés <strong>'+db.reports.length+'</strong>','box')}</div>
 <div class="row block"><h2>Activité récente</h2>${go('historique','Tout voir '+ic('arrow-right',15),'subtle')}</div>${listReports(db.reports.slice(0,4))}
 <div class="row block"><h2>Accès rapide</h2></div><div class="metrics">${go('diagnostic',ic('file-input')+' Ouvrir un relevé','box','import')}${go('aide',ic('book-open')+' Guide de vérification','box')}</div>`);
}
function library(){
 return workspace(`${title('Mes jeux',btn('add',ic('folder-plus')+' Ajouter un dossier','primary'))}
 ${db.games.length?`<div class="cards">${db.games.map(itemGame).join('')}</div>`:
 empty('folder-search','Ta bibliothèque est vide','Sélectionne le dossier d’un jeu pour l’analyser et le retrouver ici.',btn('add','Choisir le dossier du jeu'))}`);
}
function historyPage(){
 return workspace(`${title('Historique')}<div class="field">${ic('search')}<input type="search" id="historyQuery" aria-label="Filtrer par jeu" placeholder="Rechercher un rapport…" value="${esc(db.reports.find(r=>r.key===arg)?.title||gameBy(arg)?.title||'')}"></div><div id="historyList"></div>`);
}
function showHistory(){const q=$('#historyQuery').value.toLowerCase().trim();$('#historyList').innerHTML=listReports(db.reports.filter(r=>r.title.toLowerCase().includes(q)))}
function settings(){
 return workspace(title('Réglages')+`<div class="box pad settings"><h2>Mon profil</h2><label for="pseudo">Pseudo sur cet appareil</label><div class="actions"><input id="pseudo" maxlength="24" placeholder="Joueur" value="${esc(db.name)}">${btn('name','Enregistrer','primary')}</div>
 <div class="break"></div><h2>Préférences</h2>
 <label class="row"><div>Historique automatique<small>Jusqu’à 20 rapports, avec les chemins relatifs et les tailles. Les fichiers restent sur ton PC.</small></div><input id="autosave" type="checkbox" ${db.save?'checked':''}></label>
 <label class="row">Thème clair<input type="checkbox" id="theme" ${db.light?'checked':''}></label>
 <div class="break"></div><h2>Données locales</h2><p>Ce profil appartient à ce navigateur. Les relevés téléchargés restent dans tes dossiers même après une réinitialisation.</p>
 <div class="actions">${btn('clear','Effacer l’historique')}${btn('reset','Réinitialiser mon espace','danger')}</div></div>`);
}
function wizard(){
 const expected=reference?.game||choice;
 return `<div class="wrap narrow"><div class="tracker"><span class="lit"><b>1</b>Dossier</span><i></i><span><b>2</b>Détection</span><i></i><span><b>3</b>Rapport</span></div>
 <div class="box pad wizard">
 ${expected?btn('change',ic('arrow-left',16)+' Nouvelle détection','subtle'):''}
 <h1>${expected?esc(expected.title):'Où est installé ton jeu ?'}</h1>
 <p>${reference?'Relevé du '+date(reference.time)+'. Choisis le dossier actuel pour le comparer.':expected?'Rewind vérifiera que ce dossier correspond bien à ce jeu.':'Sélectionne le dossier d’installation. Rewind cherche le jeu et son édition à partir des fichiers présents.'}</p>
 <div class="pickzone">${ic('folder-search',38)}<h3>Dossier d’installation</h3><p>Le dossier qui contient le fichier de lancement du jeu.</p>${btn('folder',ic('folder-open')+(reference?' Comparer mon dossier':' Choisir le dossier du jeu'),'primary')}</div>
 <div class="actions">${btn('import',ic('file-input')+(reference?' Changer de relevé':' J’ai déjà un relevé'),'subtle')}</div>
 </div><div class="row block"><small>${ic('lock-keyhole',15)} Analyse locale et en lecture seule</small>${sample()}</div></div>`;
}
function fileRow(f){
 const [status,icon]=states[f.state],detail={
 added:'Absent de la copie de référence. Un mod peut l’avoir ajouté. Désactive le mod dans son gestionnaire pour vérifier.',
 changed:'Les deux contenus diffèrent. Vérifie la version du jeu, ses extensions et les mods installés récemment.',
 missing:'Le chemin attendu est vide. Le fichier a pu être déplacé ou supprimé. Lance la vérification des fichiers depuis ton lanceur.',
 present:'Le chemin existe et le fichier contient des données. Une comparaison complète reste nécessaire pour contrôler son contenu.',
 misplaced:'Un fichier du même nom se trouve ailleurs. Vérifie son emplacement avant de le déplacer.',
 emptyFile:'Ce fichier est vide. Vérifie si une mise à jour ou une installation a été interrompue.'
 }[f.state];
 return `<details class="file"><summary>${ic(f.path.endsWith('.ini')?'settings-2':f.path.endsWith('.pak')?'package':'file',19)}
 <span>${esc(G.leaf(f.path))}<small>${esc(G.dir(f.path)||'Dossier principal')}</small></span><em class="${f.state}">${ic(icon,15)}${status}</em>${ic('chevron-down',16)}</summary>
 <div><code>${esc(f.path)}</code>${f.where?'<p>Autre emplacement · '+esc(f.where)+'</p>':''}<p>${detail}</p><small>${f.before!=null?'Référence · '+fmt(f.before)+'　':''}Actuel · ${fmt(f.after)}</small></div></details>`;
}
function reportPage(){
 const sync=session(),r=visibleReport=arg==='exemple'?example:reports.get(arg)||db.reports.find(r=>r.id===arg)||(sync?.id===arg?sync:null);
 if(!r)return workspace(title('Rapport')+empty('files','Aucun rapport sélectionné','Lance un diagnostic ou ouvre un rapport de ton historique.',start()));
 const live=active&&active.id===r.id;
 const notes=r.demo?'Exemple interactif avec des fichiers fictifs.':r.kind==='Inventaire'?'Choisis une copie saine de la même version ou importe un relevé pour détecter les écarts.':r.kind==='Repères'?'Contrôle partiel des chemins connus. Compare avec une copie saine pour vérifier le contenu des fichiers.':'Comparaison des chemins et des contenus. Une différence ne prouve pas la cause du crash.';
 const game=gameBy(r.key);
 return `<div class="wrap report"><div class="row heading">${go(r.demo?'index':'historique',ic('arrow-left',16)+(r.demo?' Accueil':' Historique'),'subtle')}${btn('export',ic('download',16)+' Exporter le rapport')}</div>
 <div class="eyebrow">${r.demo?'Rapport d’exemple':r.kind+' · '+date(r.time)}</div><h1>${esc(r.title)}</h1>
 ${r.source?`<div class="detection">${ic(r.source==='folder'?'folder':'circle-check',20)}<div><strong>${r.source==='folder'?'Jeu non identifié · nom du dossier affiché':r.source==='steam'?'Jeu détecté via Steam':'Jeu et édition détectés'}</strong><small>${esc(r.folder)}${r.proof?' · '+esc(r.proof):''}</small></div></div>`:''}
 <p>${notes}</p>
 <div class="box summary"><div><small>Fichiers recensés</small><h2>${num(r.total)}</h2></div><div><small>Résultat</small><h2>${result(r)}</h2></div></div>
 ${live?`<div class="actions">${btn('compare',ic('folder-sync')+' Comparer à une copie saine','primary')}${btn('use',ic('file-input')+' Importer un relevé')}${btn('snapshot',ic('download')+' Créer un relevé')}</div>
 <small>Crée ton relevé de référence quand le jeu fonctionne. Il contient les chemins et les empreintes des fichiers.</small>`:
 go('diagnostic',ic('scan')+(r.demo?' Vérifier mon jeu':' Relancer le diagnostic'),'primary',game?.key||'')}
 ${r.rows.length?`<div class="row block"><h2>${r.kind==='Repères'?'Chemins vérifiés':'Fichiers concernés'}</h2><select aria-label="Filtrer par état" id="filter"><option value="all">Tous les états</option>${[...new Set(r.rows.map(f=>f.state))].map(s=>`<option value="${s}">${states[s][0]}</option>`).join('')}</select></div>
 <div class="field">${ic('search',17)}<input id="paths" placeholder="Rechercher un fichier…" aria-label="Rechercher un fichier" type="search"></div><div id="rows" class="box"></div>`:''}
 ${r.partial?'<p class="warn">Seuls les 300 premiers résultats ont été conservés dans l’historique.</p>':''}
 <div class="row block">${go('aide','Comprendre le diagnostic '+ic('arrow-right',16),'subtle')}${!r.demo&&!db.reports.some(x=>x.id===r.id)?btn('record','Garder dans l’historique'):''}</div></div>`;
}
function rows(){
 const items=visibleReport.rows.filter(f=>(filter==='all'||filter===f.state)&&f.path.toLowerCase().includes(search));
 $('#rows').innerHTML=items.slice(0,count).map(fileRow).join('')+(items.length>count?btn('more','Afficher la suite','more'):'')||'<p class="pad">Aucun fichier ne correspond.</p>';
}
function help(){
 const qa=[
 ['Comment démarrer sans copie saine ?','Sélectionne le dossier du jeu. Pour Skyrim (2011 et Special Edition) et GTA V (Legacy et Enhanced), Rewind vérifie quelques chemins connus. Si le jeu est inconnu, Rewind indique le nom du dossier et propose une comparaison locale. Tu peux créer un relevé maintenant pour voir les changements à venir.'],
 ['Comment obtenir une référence fiable ?','Avant d’installer des mods, vérifie le jeu dans son lanceur. Sur Steam, ouvre Propriétés → Fichiers installés → Vérifier l’intégrité des fichiers du jeu. Contrôle les mods restants. Lance ensuite un diagnostic et clique sur « Créer un relevé ». Conserve le fichier JSON hors du jeu.'],
 ['Comment comparer mes fichiers ?','Dans Diagnostic, ouvre le relevé et sélectionne ton installation actuelle. Tu peux aussi analyser ton jeu puis choisir une autre installation saine de la même édition, version, langue et extensions. La lecture peut prendre plusieurs minutes.'],
 ['Pourquoi la comparaison est-elle bloquée ?','Le dossier peut appartenir à un autre jeu ou contenir plusieurs éditions. Choisis directement le dossier d’installation. Quand deux versions Steam sont indiquées et diffèrent, utilise la même version.'],
 ['Rewind peut-il réparer un crash ?','Le rapport donne des pistes. Un changement peut aussi venir d’une mise à jour normale. Rewind ne modifie aucun fichier et ne remplace ni les sauvegardes ni la vérification officielle du lanceur.'],
 ['Qui voit mes fichiers ?','Les analyses restent sur ton appareil. Le profil, la bibliothèque et les derniers rapports sont enregistrés dans ce navigateur selon tes réglages. Les données ne sont pas synchronisées. Les rapports et relevés exportés contiennent des noms de fichiers, garde-les privés.']];
 return `<div class="wrap narrow help"><div class="eyebrow">Assistance</div><h1>Centre d’aide</h1><p>Utilise un navigateur de bureau sur ton PC pour sélectionner des dossiers.</p>
 <div class="box">${qa.map(([q,a],i)=>`<details ${(arg==='prive'?i===5:i===0)?'open':''}><summary>${q}${ic('chevron-down')}</summary><p>${a}</p></details>`).join('')}</div>
 <div class="actions">${start()}${sample()}</div></div>`;
}
function render(){
 const u=one?new URL(location.hash.slice(1)||(document.body.hasAttribute('data-single')?'/index':location.pathname+location.search),'https://rewind.invalid/'):new URL(location.href);
 page=u.pathname.split('/').pop().replace(/\.html$/,'')||'index';if(!Object.hasOwn(pages,page))page='index';
 arg=u.searchParams.get('v')||'';
 document.documentElement.dataset.theme=db.light?'light':'dark';
 document.title=pages[page]+' · Rewind';
 if(page==='diagnostic'){choice=gameBy(arg)||null;if(choice&&reference?.game.key!==choice.key||!choice)reference=null}
 if(page!=='diagnostic')reference=null;
 count=30;filter='all';search='';
 const views={index:home,espace:dashboard,jeux:library,historique:historyPage,diagnostic:wizard,reglages:settings,rapport:reportPage,aide:help};
 root.innerHTML=header()+'<main>'+views[page]()+'</main>'+footer();

 if($('#historyQuery'))showHistory();
 if($('#rows'))rows();
 window.scrollTo(0,0);
 if(page==='diagnostic'&&arg==='import'&&navigator.userActivation?.isActive)openImport(false);
}
function download(name,data,type='text/plain;charset=utf-8'){
 const blob=new Blob([data],{type}),a=document.createElement('a');
 a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
function record(r){
 const short={...r,rows:r.rows.slice(0,300),partial:r.partial||r.rows.length>300,diff:names(r)};
 db.reports=[short,...db.reports.filter(x=>x.id!==r.id)].slice(0,20);
 if(save())return true;db.reports.shift();return false;
}
function publishReport(profile,kind,changes,pin=false){
 const id=Date.now().toString(36),g=profile.game;
 const proof=g.files.filter(f=>profile.entries.has(G.lower(f))).slice(0,2).join(' + ')||(profile.steam?'Steam '+profile.steam:'');
 const r={id,source:profile.detectedBy,folder:profile.root,proof,title:g.title,time:Date.now(),key:g.key,total:profile.entries.size,kind,rows:changes};
 active={id,profile};reports.clear();reports.set(id,r);
 try{sessionStorage.removeItem(key+'.latest');if(db.save)sessionStorage.setItem(key+'.latest',JSON.stringify({...r,rows:r.rows.slice(0,300),partial:r.rows.length>300,diff:names(r)}))}catch{}
 if(db.save||pin)remember(g);if(db.save)record(r);
 navigate('rapport',id);
}
function feedback(err){
 const d=err.detail||'';
 return ({wrong:'Comparaison bloquée. Rewind a détecté '+d+' au lieu de '+(choice?.title||active?.profile.game.title||'ce jeu')+'.',
 multiple:'Plusieurs installations possibles. Choisis le dossier exact du jeu.',mixed:'Plusieurs jeux ou éditions sont mélangés. Sélectionne un seul dossier.',unconfirmed:'Jeu non confirmé. Cherche le dossier contenant '+d+'.',unknown:'Ce dossier ne correspond pas au relevé. Sélectionne le dossier d’installation du même jeu.',empty:'Dossier vide ou inaccessible.',build:'Versions Steam différentes. '+d,overlap:'Ces dossiers ont trop peu de fichiers en commun.',invalid:'Relevé Rewind invalide ou incomplet.',collision:'Deux chemins diffèrent seulement par des majuscules.',unsupported:'Ouvre Rewind dans Chrome ou Edge sur PC pour comparer les contenus.',paths:'Chemin non reconnu. Ouvre le dossier sur PC.',badTitle:'Nom de jeu invalide.'})[err.code]||'Lecture impossible. Ferme le jeu puis sélectionne à nouveau le dossier.';
}
function openDialog(content){$('#dialog').innerHTML=content;if(!$('#dialog').open)$('#dialog').showModal()}
function ask(title,body,ok,action){
 openDialog(`<h2>${esc(title)}</h2><p>${esc(body)}</p><div class="actions">${btn('close','Annuler')}<button id="yes" class="primary">${ok}</button></div>`);
 $('#yes').onclick=()=>{$('#dialog').close();action()};
}
async function run(fn){
 if(running)return;
 const job=running=new AbortController();
 openDialog(`<h2>Vérification en cours</h2><p id="status">Lecture sur ton appareil…</p><progress max="1"></progress>${btn('cancel','Annuler')}`);
 let last=0;
 try{
  const finish=await fn(job.signal,(n,m)=>{if(!job.signal.aborted&&Date.now()-last>100){last=Date.now();$('progress').value=n/(m||1);$('#status').textContent=fmt(n)+' sur '+fmt(m)}});
  if(!job.signal.aborted){$('#dialog').close();finish()}
 }catch(e){if(!job.signal.aborted)openDialog(`<h2>Vérification interrompue</h2><p>${esc(feedback(e))}</p>${btn('close','Retour','primary')}`)}
 finally{if(job===running)running=null}
}
function selectFile(directory,callback){
 const input=directory?$('#folder'):$('#json');
 if(directory&&!('webkitdirectory' in input)){notify('Sélection de dossier indisponible. Utilise Chrome ou Edge sur PC.');return}
 input.value='';
 input.onchange=()=>{const files=Array.from(input.files);input.value='';if(files.length)callback(files)};input.click();
}
async function readRef(f,game,s){
 if(f.size>134217728)G.fail('invalid');let data;try{data=JSON.parse(await f.text())}catch{G.fail('invalid')}
 return G.restore(data,game,s);
}
function compareNow(files,other,automatic=false,pin=false){
 const current=other?active.profile:null;
 run(async(s,progress)=>{
  const expected=automatic?null:current?.game||reference?.game||choice;
  const p=expected?await G.identify(expected,files,s):await G.detect(files,s);
  const a=other?p:automatic?null:reference,b=current||p;
  const changes=a?await G.compare(a,b,s,progress):G.markers(p);
  return ()=>{choice=b.game;publishReport(b,a?'Comparaison':changes.length?'Repères':'Inventaire',changes,pin)};
 });
}
function openImport(compare){
 selectFile(false,([f])=>run(async(s,progress)=>{
  const g=compare?active.profile.game:page==='diagnostic'?choice:null;
  const ref=await readRef(f,g,s);
  if(compare){const p=active.profile,changes=await G.compare(ref,p,s,progress);return ()=>publishReport(p,'Comparaison',changes)}
  return ()=>{choice=ref.game;reference=ref;navigate('diagnostic',choice.key)};
 }));
}
function erase(id){
 db.reports=db.reports.filter(r=>id&&r.id!==id);
 if(!id||session()?.id===id)try{sessionStorage.removeItem(key+'.latest')}catch{}
 if(!id||active?.id===id){reports.clear();active=null}
 save();render();
}
function action(a,v){
 switch(a){
 case 'menu':{const open=$('#nav').classList.toggle('open');$('#burger').setAttribute('aria-expanded',String(open));break}
 case 'detect':case 'add':selectFile(true,f=>compareNow(f,false,true,a==='add'));break;
 case 'change':reference=null;choice=null;navigate('diagnostic');break;
 case 'folder':selectFile(true,f=>compareNow(f,false));break;
 case 'compare':selectFile(true,f=>compareNow(f,true));break;
 case 'import':openImport(false);break;
 case 'use':openImport(true);break;
 case 'snapshot':{
   const p=active.profile;ask('Créer un relevé ?','Rewind va lire les fichiers du jeu. Cela peut prendre plusieurs minutes. Enregistre le relevé hors du dossier du jeu.','Créer le relevé',()=>run(async(s,progress)=>{
     const data=await G.snapshot(p,s,progress);
     return ()=>download('Rewind-'+p.game.key.slice(0,60)+'-'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify(data),'application/json');
   }));break}
 case 'cancel':running?.abort();running=null;$('#dialog').close();break;
 case 'close':$('#dialog').close();break;
 case 'export':{
 const r=visibleReport;
 download('Rewind-'+r.id+'.txt',['Rewind · '+r.title,r.demo?'EXEMPLE FICTIF':date(r.time),r.kind,result(r),r.partial?'Extrait des 300 premiers résultats':'',...r.rows.map(f=>[states[f.state][0],f.path,fmt(f.before)+' → '+fmt(f.after),f.where||''].join('  '))].join('\r\n'));break}
 case 'record':remember(gameBy(visibleReport.key)||G.custom(visibleReport.title));record(visibleReport);render();break;
 case 'more':count+=30;rows();break;
 case 'name':db.name=$('#pseudo').value.trim();save();render();if(!limited)notify('Profil enregistré.');break;
 case 'forget':ask('Retirer ce jeu ?','Tes rapports et tes fichiers ne seront pas supprimés.','Retirer',()=>{db.games=db.games.filter(g=>g.key!==v);save();render()});break;
 case 'delete':ask('Supprimer ce rapport ?','Cette action est définitive. Les fichiers du jeu restent intacts.','Supprimer',()=>erase(v));break;
 case 'clear':case 'reset':ask(a==='reset'?'Réinitialiser ton espace ?':'Supprimer tous les rapports ?',a==='reset'?'Ton profil, tes jeux suivis et tes rapports locaux seront effacés.':'Les fichiers du jeu et tes exports ne changent pas.','Confirmer',()=>{if(a==='reset'){db=blank();choice=reference=null}erase()});break;
 }
}
document.addEventListener('click',e=>{
 const a=e.target.closest('a[data-page],button[data-action]');if(!a)return;
 if(a.dataset.page&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){e.preventDefault();navigate(a.dataset.page,a.dataset.val)}
 if(a.dataset.action)action(a.dataset.action,a.dataset.val);
});
document.addEventListener('input',e=>{switch(e.target.id){

 case 'historyQuery':showHistory();break;
 case 'paths':search=e.target.value.toLowerCase().trim();count=30;rows();break;
}});
document.addEventListener('change',e=>{switch(e.target.id){
 case 'filter':filter=e.target.value;count=30;rows();break;
 case 'theme':db.light=e.target.checked;save();render();break;
 case 'autosave':db.save=e.target.checked;save();if(!db.save)try{sessionStorage.removeItem(key+'.latest')}catch{}break;
}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='pseudo')action('name')});
$('#dialog').addEventListener('cancel',()=>{running?.abort();running=null});
window.addEventListener(one?'hashchange':'popstate',render);
render();
})();
