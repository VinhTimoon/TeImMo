import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const cli=fileURLToPath(new URL('../cli.mjs',import.meta.url));
test('CLI entry through a directory alias executes help instead of silently exiting',t=>{
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'teimmo-entry-alias-'));
 t.after(()=>fs.rmSync(temp,{recursive:true,force:true}));
 const alias=path.join(temp,'linked-tool');fs.symlinkSync(path.dirname(cli),alias,process.platform==='win32'?'junction':'dir');
 const result=spawnSync(process.execPath,[path.join(alias,'cli.mjs'),'--help'],{encoding:'utf8',timeout:10000});
 assert.equal(result.status,0,result.error?.message||result.stderr);assert.match(result.stdout,/TeImMo/);assert.match(result.stdout,/skills install/);
});
test('importing CLI helpers does not start command handling',()=>{
 const result=spawnSync(process.execPath,['--input-type=module','-e',`await import(${JSON.stringify(new URL('../cli.mjs',import.meta.url).href)});console.log('imported');`],{encoding:'utf8',timeout:10000});
 assert.equal(result.status,0,result.stderr);assert.equal(result.stdout.trim(),'imported');
});
