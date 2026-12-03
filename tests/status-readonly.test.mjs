import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';

test('status works without filesystem mutations, with and without an active lock',t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'teimmo-status-readonly-'));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const cli=fileURLToPath(new URL('../cli.mjs',import.meta.url));
 assert.equal(spawnSync('git',['init','-q'],{cwd:root}).status,0);
 const init=spawnSync(process.execPath,[cli,'new','read-only status regression'],{cwd:root,encoding:'utf8'});
 assert.equal(init.status,0,init.stderr);
 const guard=path.join(root,'deny-writes.mjs');
 fs.writeFileSync(guard,`import fs from 'node:fs';
for(const name of ['writeFileSync','mkdirSync','renameSync','unlinkSync','rmSync','appendFileSync','truncateSync'])fs[name]=()=>{throw Error('Unexpected write: '+name)};
const open=fs.openSync;fs.openSync=(p,flags,...args)=>{if(flags!=='r'&&flags!==0)throw Error('Unexpected open for write: '+flags);return open(p,flags,...args)};
`);
 const report=path.join(root,'.harness/report.json'),original=fs.readFileSync(report);
 for(const locked of [false,true]){
  if(locked)fs.writeFileSync(path.join(root,'.harness/lock'),String(process.pid));
  const r=spawnSync(process.execPath,['--import',pathToFileURL(guard).href,cli,'status'],{cwd:root,encoding:'utf8'});
  assert.equal(r.status,0,r.stderr);const status=JSON.parse(r.stdout);
  assert.equal(status.phase,'discussion');assert.equal(status.lockOwner,locked?String(process.pid):undefined);
  assert.deepEqual(fs.readFileSync(report),original);
  assert.equal(fs.existsSync(path.join(root,'.harness/lock')),locked);
 }
});
