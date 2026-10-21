const f=require('fs'),cp=require('child_process'),assert=require('assert/strict');
const measured=JSON.parse(cp.execFileSync('python3',['tools/MIG-glb.py'],{encoding:'utf8',maxBuffer:8*1024*1024}));
const manifest=JSON.parse(f.readFileSync('public/meshy/MANIFEST.json'));
const budget=JSON.parse(f.readFileSync('public/meshy/BUDGET.json'));
for(const a of measured.assets){const m=manifest.entries.find(e=>e.file===a.source);assert(m,'unlisted asset');assert.equal(a.sha256,m.sha256,'asset SHA');const expected=budget.assets.find(e=>e.source===a.source);assert.deepEqual(a,expected,'measured structural budget changed: '+a.source);}
assert.equal(measured.assets.length,12);console.log(JSON.stringify({ok:true,assets:measured.assets.length,method:measured.method,runtime:'separate browser measurements; static primitive counts are NOT draw calls'},null,2));
