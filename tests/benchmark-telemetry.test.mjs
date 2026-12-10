import {test} from 'node:test';import assert from 'node:assert/strict';import {invocation} from '../runtime.mjs';
test('benchmark telemetry pins Codex reasoning and JSON usage without changing sandbox or final-answer transport',()=>{
 const r=invocation({agent:'codex',model:'gpt-5.6-sol'},'same task',{codexReasoningEffort:'low',codexJsonEvents:true,codexDisableSubagents:true},'prompt.txt','answer.json');
 assert.equal(r.argv[r.argv.indexOf('--disable')+1],'multi_agent');
 assert.ok(r.argv.includes('model_reasoning_effort="low"'));assert.equal(r.argv.filter(x=>x==='--json').length,1);assert.equal(r.argv[r.argv.indexOf('--sandbox')+1],'read-only');assert.equal(r.argv[r.argv.indexOf('-o')+1],'answer.json');assert.equal(r.input,'same task');
 const normal=invocation({agent:'codex'},'task',{},'prompt.txt','answer.json');assert.equal(normal.argv.includes('--json'),false);assert.equal(normal.argv.some(x=>x.startsWith('model_reasoning_effort=')),false);
 const structured=invocation({agent:'codex'},'task',{codexOutputSchema:'planning-schema.json'},'prompt.txt','answer.json');assert.equal(structured.argv[structured.argv.indexOf('--output-schema')+1],'planning-schema.json');assert.equal(normal.argv.includes('--output-schema'),false);
});
