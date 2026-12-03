import {test} from 'node:test';
import assert from 'node:assert/strict';
import {supersedeRegression,validateRegressionSupersessions,activeRegressionChecks,carryableChecks} from '../regression-supersession.mjs';
import {deriveRegressionCommand} from '../regression-supersession.mjs';
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

test('unittest discovery regression runs the new pattern rather than the frozen old file',t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'teimmo-pattern-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 fs.mkdirSync(path.join(root,'acceptance'));fs.mkdirSync(path.join(root,'tests'));
 fs.writeFileSync(path.join(root,'acceptance/test_old.py'),"raise RuntimeError('old must not run')");
 fs.writeFileSync(path.join(root,'tests/test_new.py'),"import unittest\nclass Cases(unittest.TestCase):\n def test_real(self): self.assertEqual(2+3,5)\n");
 const runner=path.resolve(import.meta.dirname,'../runners/unittest_evidence.py');
 const base={argv:['python','-B',runner,'acceptance','--pattern','test_old.py'],files:['acceptance/test_old.py']};
 const derived=deriveRegressionCommand(base,'tests/test_new.py');
 const r=spawnSync(derived.argv[0],derived.argv.slice(1),{cwd:root,encoding:'utf8'});
 assert.equal(r.status,0,r.stderr);assert.equal(JSON.parse(r.stdout).tests[0].id,'test_new.Cases.test_real');assert.equal(derived.entry,'acceptance/test_old.py');
 assert.throws(()=>deriveRegressionCommand({...base,argv:['python',runner,'acceptance','--pattern','test*.py']},'tests/test_new.py'),/one frozen/);
});

const check=(id,criteria=['AC-03'])=>({id,criteria,files:['tests/'+id+'.mjs'],argv:['node','--test','tests/'+id+'.mjs'],evidence:{format:'node-tap',tests:[{id,name:id,criteria}]}});
const state=()=>({regressionChecks:[check('regression-3'),check('regression-4'),check('regression-5',['AC-04'])],verifiedHash:'source-sha',checks:[{id:'regression-4',code:0,evidence:{valid:true,tests:[{id:'replacement',status:'passed'}]}},{id:'regression-5',code:0,evidence:{valid:true,tests:[{id:'unrelated',status:'passed'}]}}]});

test('vacuous frozen regression can be formally superseded by passing same-criterion evidence',()=>{
 const s=state(),old=JSON.stringify(s.regressionChecks[0]);
 const entry=supersedeRegression(s,'regression-3','regression-4','Old test patched an unused API; replacement exercises the actual descriptor open.','source-sha');
 assert.equal(entry.identityVerified,false);assert.equal(entry.mechanism,'explicit-cli-action');
 assert.equal(JSON.stringify(s.regressionChecks[0]),old);
 assert.deepEqual(activeRegressionChecks(s).map(x=>x.id),['regression-4','regression-5']);
 assert.deepEqual(carryableChecks(s,[check('original'),...s.regressionChecks]).map(x=>x.id),['original','regression-4','regression-5']);
 assert.deepEqual(validateRegressionSupersessions(s),[entry]);
});
test('supersession rejects weak or stale replacements and tampered metadata',()=>{
 const a=state();assert.throws(()=>supersedeRegression(a,'regression-3','regression-5','An unrelated case cannot cover the original AC-03.','source-sha'),/criterion/);
 const b=state();assert.throws(()=>supersedeRegression(b,'regression-3','regression-4','This is a detailed and valid reason.','different-sha'),/unchanged source/);
 const c=state();c.checks[0].evidence.valid=false;assert.throws(()=>supersedeRegression(c,'regression-3','regression-4','The old check was an irrelevant mock.','source-sha'),/passing named evidence/);
 const d=state();supersedeRegression(d,'regression-3','regression-4','The old test patched an unused read function.','source-sha');
 assert.throws(()=>supersedeRegression(d,'regression-3','regression-4','The old test patched an unused read function.','source-sha'),/already superseded/);
 d.regressionChecks[1].criteria=['AC-04'];assert.throws(()=>validateRegressionSupersessions(d),/criterion/);
});
