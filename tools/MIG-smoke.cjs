(async()=>{
const {chromium}=await import('@playwright/test');
const {default:assert}=await import('node:assert/strict');
const {default:console}=await import('node:console');
const {default:process}=await import('node:process');
try {
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader']});
try {
const page=await browser.newPage({viewport:{width:1440,height:900}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
page.on('requestfailed',r=>errors.push(`${r.url()}: ${r.failure()?.errorText}`));
await page.goto('http://127.0.0.1:5201/three.html?menu&pausado');
await page.locator('[data-acao="novo"]').click();await page.locator('[data-acao="escaramuca"]').click();await page.locator('[data-tela="configurar"] [data-acao="comecar"]').click();
await page.waitForFunction(()=>globalThis.window.__cangaco?.pronto);
assert.equal(await page.evaluate(()=>JSON.parse(globalThis.window.__cangacoPartida.estadoSerializado()).tick),0);
assert.deepEqual(await page.evaluate(()=>globalThis.window.__migRender.erros),[]);
assert.equal(await page.evaluate(()=>globalThis.window.__migRender.modelos),6);
assert.deepEqual(errors,[]);console.log('menu real, canvas Three, seis modelos, console e estado vivo: OK');
} finally {await browser.close();}
} catch(e){console.error(e);process.exitCode=1;}
})();
