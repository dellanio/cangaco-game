const {chromium}=require('@playwright/test');
const assert=require('node:assert/strict'), fs=require('node:fs');
(async()=>{const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:1440,height:900}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto('http://127.0.0.1:5201/three.html?menu&pausado');
await page.locator('[data-acao="novo"]').click();await page.locator('[data-acao="escaramuca"]').click();await page.locator('[data-tela="configurar"] [data-acao="comecar"]').click();
await page.waitForFunction(()=>window.__cangaco?.pronto);
assert.equal(await page.evaluate(()=>JSON.parse(window.__cangacoPartida.estadoSerializado()).tick),0);
assert.deepEqual(errors,[]);console.log('menu real, canvas Three e estado vivo: OK');await browser.close();})().catch(e=>{console.error(e);process.exit(1)});
