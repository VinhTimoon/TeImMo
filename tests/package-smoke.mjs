import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const cli=path.resolve(process.argv[2]||path.join(root,'.cache/package-smoke-v07/node_modules/teimmo/cli.mjs'));
const cwd=fs.mkdtempSync(path.join(root,'.cache/packaged-e2e-'));
try {
assert.equal(spawnSync('git',['init','-q'],{cwd}).status,0);
const run=(...args)=>{
 const result=spawnSync(process.execPath,[cli,...args],{cwd,encoding:'utf8',timeout:30000});
 assert.equal(result.status,0,result.stderr+'\n'+result.stdout);return result.stdout;
};
run('new','Packaged task delivery smoke test');
const config=JSON.parse(fs.readFileSync(path.join(cwd,'.harness/config.json')));
config.adapters.fixture={command:process.execPath,args:[path.join(root,'tests/fixture-agent.mjs'),'{promptFile}']};
config.agentTimeoutMs=10000;
fs.writeFileSync(path.join(cwd,'.harness/config.json'),JSON.stringify(config));
run('switch','fixture');run('run');run('discuss','Reject negative amounts');run('approve');run('run');
const state=JSON.parse(run('status'));
assert.equal(state.status,'PASS');assert.equal(state.taskRuns.length,2);assert.ok(state.taskRuns.every(t=>t.status==='accepted'));
assert.ok(state.checks.every(c=>c.evidence.valid));
assert.ok(fs.existsSync(path.join(path.dirname(cli),'runners/unittest_evidence.py')));
assert.ok(fs.existsSync(path.join(path.dirname(cli),'native-workspace.mjs')));
const {startDashboard}=await import(pathToFileURL(path.join(path.dirname(cli),'dashboard.mjs')));
const dashboard=await startDashboard(cwd);let dashboardStatus;
try{const response=await fetch(dashboard.url+'/api/status');assert.equal(response.status,200);dashboardStatus=await response.json();assert.equal(dashboardStatus.status,'PASS');assert.equal(dashboardStatus.tasks.length,2);const html=await (await fetch(dashboard.url+'/?filter=accepted')).text();assert.match(html,/Task checkpoints/);}finally{await dashboard.close();}
console.log(JSON.stringify({packageCli:cli,workspace:cwd,verdict:state.status,tasks:state.taskRuns.map(t=>({id:t.id,status:t.status})),checks:state.checks.map(c=>({id:c.id,level:c.evidence.level,tests:c.evidence.tests.length})),dashboard:{status:dashboardStatus.status,tasks:dashboardStatus.tasks.length},provider:'deterministic fixture; not a live provider test'},null,2));
} finally {
 if(path.dirname(cwd)!==path.join(root,'.cache')||!path.basename(cwd).startsWith('packaged-e2e-'))throw new Error('Unexpected cleanup path');
 fs.rmSync(cwd,{recursive:true,force:true});
}
