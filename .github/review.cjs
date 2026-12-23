const {chromium} = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {createHash} = require('node:crypto');
async function review() {
  const br=await chromium.launch({executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
  const base='http://127.0.0.1:4181';
  const errors=[];
  fs.mkdirSync('review',{recursive:true});
  for (const [name,width,height] of [['desktop',1440,900],['phone',390,844],['narrow',320,640],['tablet',800,768]]) {
    const ctx=await br.newContext({viewport:{width,height},acceptDownloads:true});
    const page=await ctx.newPage();
    page.on('pageerror', e=>errors.push(e.message));
    page.on('response', r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
    await page.goto(base);
    await page.evaluate(()=>document.fonts.ready);
    await page.waitForTimeout(1000);
    assert(await page.locator('.cassette').evaluate(i=>i.naturalWidth===1250));
    assert(await page.evaluate(()=>document.fonts.check('700 50px "Barlow Condensed"')));
    const out=await page.evaluate(()=>Array.from(document.querySelectorAll('body *')).filter(e=>e.getBoundingClientRect().right>innerWidth+1&&getComputedStyle(e).position!=='absolute').map(e=>[e.tagName,e.className,Math.round(e.getBoundingClientRect().right)]).slice(0,12));
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'home overflow '+name+' '+JSON.stringify(out));
    await page.screenshot({path:'review/'+name+'.jpg',quality:81});
    if (name==='desktop'||name==='phone') {
      const fileReady=page.waitForEvent('download');
      await page.locator('.hero .button-main').click();
      const f=await fileReady;
      assert(await page.locator('.hero .download-receipt a').isVisible());
      assert.equal(f.suggestedFilename(),'Rewind-Setup.exe');
      assert.equal(createHash('sha256').update(fs.readFileSync(await f.path())).digest('hex'),'880855ce7b48b5b3468b60068bd59cfcc01f79c1fbae90ec0df8ebfa3dc93449');
    }
    await page.locator('.chapter-rail a[href="#fonctionnement"]').click();
    await page.locator('.story-card.shown').first().waitFor();
    if(name==='desktop'){
      await page.waitForTimeout(1000);
      await page.screenshot({path:'review/story.jpg',quality:80});
    }
    await page.locator('.report-tabs').scrollIntoViewIfNeeded();
    await page.getByRole('tab',{name:'Référence',exact:true}).click();
    assert(await page.locator('#sample-before').isVisible());
    await page.keyboard.press('ArrowRight');
    assert(await page.locator('#sample-after').isVisible());
    await page.keyboard.press('End');
    assert(await page.locator('#sample-diff').isVisible());
    await page.locator('.report-row summary').filter({hasText:'menu.bank'}).click();
    assert(await page.locator('details[open] code').filter({hasText:'audio/menu.bank'}).isVisible());
    if(name==='desktop'){
      await page.locator('.report-section').scrollIntoViewIfNeeded();
      await page.waitForTimeout(650);
      await page.screenshot({path:'review/report.jpg',quality:80});
    }
    if(width<731){
      await page.locator('.mobile-menu summary').click();
      await page.getByRole('navigation',{name:'Navigation mobile'}).getByRole('link',{name:'Guide',exact:true}).click();
    } else await page.locator('.primary-nav a[href="/guide.html"]').click();
    await page.locator('[data-guide="installation"]').check();
    await page.reload();assert(await page.locator('[data-guide="installation"]').isChecked());assert.equal(await page.locator('progress').getAttribute('value'),'1');
    await page.locator('#reset-guide').click();assert(!(await page.locator('[data-guide="installation"]').isChecked()));
    await page.goto(base+'/aide.html');
    await page.locator('#search-help').fill('editeur');
    assert.equal(await page.locator('.faq-group details:visible').count(),1);
    await page.locator('#search-help').fill('unknown012345');
    assert(await page.locator('#no-results').isVisible());await page.locator('#clear-search').click();
    await page.goto(base+'/aide.html#confidentialite');
    assert(await page.locator('details#confidentialite').evaluate(e=>e.open));
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'help overflow '+name);
    await page.goto(base+'/telecharger.html'); await page.locator('#copy-link').click();
    await page.waitForFunction(()=>document.querySelector('#copy-status').textContent.length>0);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'download overflow '+name);
    await ctx.close();
    console.log(name+' passed');
  }
  for(const opts of [{javaScriptEnabled:false},{reducedMotion:'reduce'}]){
    const ctx=await br.newContext(opts), p=await ctx.newPage();
    await p.goto(base+'/#rapport');
    assert(await p.locator('#sample-diff').isVisible());
    assert(await p.locator('.hero .button-main').isVisible());
    await ctx.close();
  }
  await br.close();assert.deepEqual(errors,[]);
}
review().catch(e=>{console.error(e);process.exit(1);});
