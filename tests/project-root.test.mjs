import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const cli=fileURLToPath(new URL('../cli.mjs',import.meta.url));
function fixture(t){
 const base=fs.mkdtempSync(path.join(os.tmpdir(),'teimmo-root-identity-'));
 t.after(()=>fs.rmSync(base,{recursive:true,force:true}));
 const root=path.join(base,'project');fs.mkdirSync(root);
 const git=spawnSync('git',['init','-q'],{cwd:root,encoding:'utf8'});assert.equal(git.status,0,git.stderr);
 return {base,root,run:cwd=>spawnSync(process.execPath,[cli,'new','Root identity check'],{cwd,encoding:'utf8'})};
}
test('new accepts an aliased Git root without depending on its path spelling',t=>{
 const f=fixture(t),alias=path.join(f.base,'alias');
 fs.symlinkSync(f.root,alias,process.platform==='win32'?'junction':'dir');
 const result=f.run(alias);assert.equal(result.status,0,result.stdout+result.stderr);
 assert.equal(JSON.parse(fs.readFileSync(path.join(f.root,'.harness/state.json'))).title,'Root identity check');
});
test('new rejects a nested directory even when it belongs to the same Git repository',t=>{
 const f=fixture(t),nested=path.join(f.root,'nested');fs.mkdirSync(nested);
 const result=f.run(nested);assert.notEqual(result.status,0);assert.match(result.stderr,/Run at Git root/);
 assert.equal(fs.existsSync(path.join(nested,'.harness/state.json')),false);
});
