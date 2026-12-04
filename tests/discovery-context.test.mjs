import{test}from'node:test';import assert from'node:assert/strict';import fs from'node:fs';import os from'node:os';import path from'node:path';import{spawnSync}from'node:child_process';import{fileURLToPath}from'node:url';
test('context distinguishes a stale setup marker and a pending business draft without rewriting either',t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'teimmo-discovery-context-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));const cli=fileURLToPath(new URL('../cli.mjs',import.meta.url));
 const run=(...args)=>{const r=spawnSync(process.execPath,[cli,...args],{cwd:root,encoding:'utf8',env:{...process.env,GIT_CEILING_DIRECTORIES:path.dirname(root)}});assert.equal(r.status,0,r.stderr);return JSON.parse(r.stdout);};run('setup');
 const file=path.join(root,'harness-spec/domain.json'),conversation=path.join(root,'harness-spec/conversation.md'),marker=fs.readFileSync(conversation,'utf8'),domain=JSON.parse(fs.readFileSync(file));
 assert.equal(run('context').discovery.ideaRecorded,false);domain.purpose='Real requester idea saved by a chat';fs.writeFileSync(file,JSON.stringify(domain));
 const draft=path.join(root,'.harness/domain-candidate.json');fs.writeFileSync(draft,JSON.stringify(domain));let context=run('context');assert.equal(context.discovery.ideaRecorded,true);assert.equal(context.discovery.conversationIsSetupPlaceholder,true);assert.equal(context.discovery.pendingBusinessDraft,null);
 domain.scope.in.push('New user answer not yet validated');fs.writeFileSync(draft,JSON.stringify(domain));context=run('context');assert.equal(context.discovery.pendingBusinessDraft.validated,false);assert.equal(context.discovery.pendingBusinessDraft.path,'.harness/domain-candidate.json');
 assert.equal(fs.readFileSync(conversation,'utf8'),marker);assert.deepEqual(JSON.parse(fs.readFileSync(file)).scope.in,[]);
});
