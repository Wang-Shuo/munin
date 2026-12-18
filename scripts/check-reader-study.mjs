// Optional offline regression. All synthetic observations live in an isolated, disposable browser context.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

export async function checkReaderStudy(browser) {
  const context = await browser.newContext({ offline: true, acceptDownloads: true, viewport: {width:1340,height:920} });
  const page = await context.newPage();
  const errors = [], requests = [];
  context.on('request', req => { if (/^https?:/.test(req.url())) requests.push(req.url()); });
  context.on('weberror', event => errors.push(event.error().message));
  const url = new URL('../docs/reader-study/index.html', import.meta.url).href;
  const get = sel => page.locator(sel);
  const click = selector => get(selector).click();
  const choose = (id,value) => get('#'+id).selectOption(value);
  const fill = (id,value) => get('#'+id).fill(value);
  const stats = id => get('#'+id+' tbody tr').evaluateAll(rows=>rows.map(row=>[...row.cells].map(cell=>cell.textContent)));
  const upload = obj=>get('#file').setInputFiles({name:'study.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(obj))});
  const fit = async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const screenshot = async name=>{
    if (process.env.STUDY_CAPTURE_DIR) await page.screenshot({path:process.env.STUDY_CAPTURE_DIR+'/'+name+'.png'});
  };
  page.setDefaultTimeout(5000);
  try {
    await page.clock.setFixedTime(new Date(2026,11,18,12,0,0));
    await page.goto(url);
    assert.equal(await get('#people button').count(),8);
    await fit();
    await screenshot('study-d');
    await click('[data-stage=summary]');
    assert.equal(await get('#summary h2').innerText(),'未实测');
    assert.ok((await stats('verification')).every(row=>row.at(-1)==='未实测'));
    await click('[data-id=E01]');
    for(let i=0;i<6;i++){
      await choose('task',String(i));
      assert.equal(await get('#prompt').getAttribute('lang'),'en');
      assert.ok((await get('#prompt').innerText()).length>36);
    }
    await click('[data-id=A01]');
    await fill('day','2026-11-01');
    await click('#run');
    await page.waitForFunction(()=>parseFloat(document.getElementById('clock').textContent)>0);
    await click('#first');
    await click('#stop');
    assert.ok(Number(await get('#firstTime').inputValue())>0);
    await choose('route','search');await choose('hit','yes');await choose('result','done');await choose('source','official');
    await fill('duration','30');
    await click('#save');
    assert.match(await get('#message').innerText(),/已记录/);
    await click('#next');
    await choose('route','stories');await choose('hit','yes');await choose('result','done');await fill('duration','45');
    await click('#save');
    await click('[data-stage=d2]');await choose('outcome','full');await fill('when','2026-11-03');await click('#saveFollow');
    await click('[data-stage=d28]');await choose('outcome','evidence');await fill('when','2026-11-29');await click('#saveFollow');
    await page.reload();
    await click('[data-stage=summary]');
    assert.deepEqual((await stats('verification')).map(row=>row.at(-1)),['1 / 1','1 / 1','1 / 1']);
    const [download] = await Promise.all([page.waitForEvent('download'),click('#export')]);
    const original = JSON.parse(await readFile(await download.path(),'utf8'));
    assert.deepEqual(Object.keys(original.records),['A01']);
    const fixture=structuredClone(original), records=fixture.records;
    records.A02=structuredClone(records.A01);
    records.A02.tasks.verify.duration=30.1;
    records.A02.d2.result='partial'; records.A02.d28.result='lost';
    records.A03={day:'2026-12-15',lang:'zh',device:'desktop',tasks:{story:records.A01.tasks.story}};
    records.A04={day:'2026-12-18',lang:'zh',device:'mobile',tasks:{story:records.A01.tasks.story}};
    records.P01={day:'2026-11-01',lang:'zh',device:'desktop',tasks:{verify:{...records.A01.tasks.verify,result:'blocked'}}};
    await upload(fixture);await click('#accept');
    assert.deepEqual((await stats('verification')).map(r=>r.at(-1)),['2 / 2','1 / 2','2 / 2']);
    assert.deepEqual((await stats('followups')).map(r=>r.slice(1)),[['1','1','0','2','1 / 2'],['2','0','1','1','1 / 1']]);
    await click('[data-id=A04]');await click('[data-stage=d2]');
    assert.ok(await get('#saveFollow').isDisabled());
    await click('[data-stage=summary]');
    await upload({...fixture,contact:'not allowed'});
    await page.waitForFunction(()=>document.getElementById('message').textContent.includes('导入失败'));
    assert.deepEqual((await stats('verification'))[1].at(-1),'1 / 2');
    await page.setViewportSize({width:360,height:820});await fit();
    await choose('slot','E02');await fit();await screenshot('study-m');
    await click('#clear');await click('#cancel');await click('[data-stage=summary]');
    assert.equal((await stats('verification'))[1].at(-1),'1 / 2');
    await click('#clear');await click('#accept');await page.reload();await click('[data-stage=summary]');
    assert.equal(await get('#summary h2').innerText(),'未实测');
    await upload(original);await click('#accept');
    assert.equal((await stats('verification'))[1].at(-1),'1 / 1');
    await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Disabled','SecurityError')}}));
    await page.reload();await upload(original);await click('#accept');
    assert.match(await get('#storage').innerText(),/仅在当前页面/);
    assert.equal((await stats('verification'))[1].at(-1),'1 / 1');
    assert.deepEqual(requests,[]);
    assert.deepEqual(errors,[]);
  } finally {await context.close();}
}

if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const { chromium }=await import(process.env.PLAYWRIGHT_MODULE??'playwright');
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try{
    await checkReaderStudy(browser);
    console.log('Offline moderator tool passed with disposable fixtures. No participant results collected.');
  }finally{await browser.close();}
}
