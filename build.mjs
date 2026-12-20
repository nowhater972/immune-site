/** Build the Vercel directory and a single, self-contained offline edition. */
import { readFile, writeFile, mkdir, cp } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const read = path => readFile(path, 'utf8');
const inline = async (path, type) => 'data:' + type + ';base64,' + (await readFile(path)).toString('base64');
const hash = text => "'sha256-" + createHash('sha256').update(text).digest('base64') + "'";
await mkdir('dist',{recursive:true});
for (const path of ['index.html','styles.css','app.js','diagnostic.js','assets']) {
  await cp(path,'dist/' + path,{ recursive:true });
}
const closing = '</body>';
let html = await read('index.html');
let css = await read('styles.css');
const js = (await read('diagnostic.js')) + '\n' + (await read('app.js'));
if (/<\/script/i.test(js)) throw Error('Unexpected closing tag in inline code');
for (const weight of ['Regular','Bold']) {
  const name = 'assets/inter-' + weight + '.woff';
  css = css.replace(name, await inline(name, 'font/woff'));
}
const ofl = await read('assets/OFL.txt');
css = '/*\n' + ofl.replaceAll('*/','* /') + '\n*/\n' + css;
const policy = "default-src 'none'; img-src data:; font-src data:; script-src " + hash(js) +
  "; style-src " + hash(css) + "; base-uri 'none'; form-action 'none'; connect-src 'none'";
html = html
  .replace('<head>', '<head>\n  <meta http-equiv="Content-Security-Policy" content="' + policy + '">')
  .replace('<link rel="stylesheet" href="styles.css">', () => '<style>' + css + '</style>')
  .replace(/<script defer src="(?:diagnostic|app)\.js"><\/script>/g,'')
  .replace(/<a class="link offline"[^>]+>.*?<\/a>/g,'')
  .replace(/<p data-en="Yes\. No account.*?<\/p>/, '<p data-en="You are using the free offline edition. Only external guides require a connection.">Tu utilises la version gratuite hors ligne. Seuls les guides externes demandent une connexion.</p>')
  .replaceAll('assets/rewind.svg', await inline('assets/rewind.svg','image/svg+xml'))
  .replace('assets/night.webp', await inline('assets/night.webp','image/webp'))
  .replace(closing, () => '<script>' + js + '</script>\n' + closing);
if (/src="assets\/|href="Rewind.html"|<script defer|url\('assets\//.test(html)) throw Error('Incomplete offline bundle');
await writeFile('dist/Rewind.html',html);
