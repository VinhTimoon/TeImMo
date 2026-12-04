import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {spawnSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
const cli=fileURLToPath(new URL('../cli.mjs',import.meta.url));
function fixture(t){const root=fs.mkdtempSync(path.join(os.tmpdir(),'teimmo-setup-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));const run=(...args)=>spawnSync(process.execPath,[cli,...args],{cwd:root,encoding:'utf8',env:{...process.env,GIT_CEILING_DIRECTORIES:path.dirname(root)}});const ok=(...args)=>{const r=run(...args);assert.equal(r.status,0,r.stderr+r.stdout);return JSON.parse(r.stdout);};const read=p=>fs.readFileSync(path.join(root,p),'utf8');return{root,run,ok,read};}
test('one setup creates Git, discovery, business gate and eight skills without inventing an idea or calling a model',t=>{
 const f=fixture(t),r=f.ok('setup');assert.equal(r.created,true);assert.equal(r.skills.installed.length,8);assert.ok(fs.existsSync(path.join(f.root,'.git')));
 const s=JSON.parse(f.read('.harness/state.json'));assert.equal(s.phase,'discussion');assert.equal(s.domainRequired,true);assert.equal(s.metrics.calls,0);assert.match(f.read('harness-spec/conversation.md'),/No product idea/);
 assert.equal(JSON.parse(f.read('harness-spec/domain.json')).purpose,'');
 const before=['.harness/state.json','.harness/config.json','harness-spec/domain.json','harness-spec/conversation.md'].map(f.read);
 const again=f.ok('setup','Do not replace the idea');assert.equal(again.created,false);assert.equal(again.ideaApplied,false);assert.equal(again.skills.changedFiles,0);
 assert.deepEqual(['.harness/state.json','.harness/config.json','harness-spec/domain.json','harness-spec/conversation.md'].map(f.read),before);
});
test('setup keeps an explicit idea and relinks skills without resetting an existing frozen contract',t=>{
 const f=fixture(t);f.ok('setup','Actual requester idea');assert.match(f.read('harness-spec/conversation.md'),/Actual requester idea/);
 const state=JSON.parse(f.read('.harness/state.json'));state.phase='approval';state.contractHash='frozen-contract';fs.writeFileSync(path.join(f.root,'.harness/state.json'),JSON.stringify(state));
 const before=f.read('.harness/state.json');f.ok('setup');assert.equal(f.read('.harness/state.json'),before);
 const skill=path.join(f.root,'.agents/skills/teimmo-brainstorm/SKILL.md');fs.appendFileSync(skill,'\nUser customization\n');
 const failed=f.run('setup');assert.notEqual(failed.status,0);assert.match(failed.stderr,/Customized skill/);assert.equal(f.read('.harness/state.json'),before);assert.match(fs.readFileSync(skill,'utf8'),/User customization/);
});
test('setup preserves specification files without a checkpoint instead of resetting them',t=>{
 const f=fixture(t);fs.mkdirSync(path.join(f.root,'harness-spec'));fs.writeFileSync(path.join(f.root,'harness-spec/requirements.md'),'Preserve contract');
 const r=f.run('setup');assert.notEqual(r.status,0);assert.match(r.stderr,/Existing harness-spec/);assert.equal(f.read('harness-spec/requirements.md'),'Preserve contract');assert.equal(fs.existsSync(path.join(f.root,'.harness/state.json')),false);
});
