import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {buildStatus} from '../dashboard-state.mjs';

test('harness directory replacement during state open is rejected', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'teimmo-dashboard-harness-'));
  const harness = path.join(root, '.harness');
  const movedHarness = path.join(root, '.harness-original');
  const replacementTarget = path.join(root, 'replacement-harness');
  const stateFile = path.join(harness, 'state.json');
  fs.mkdirSync(harness);
  fs.mkdirSync(replacementTarget);
  fs.writeFileSync(stateFile, JSON.stringify({
    title: 'original state',
    phase: 'implementation',
    status: 'RUNNING',
    history: [],
    taskRuns: [],
    checks: []
  }));
  fs.writeFileSync(path.join(harness, 'config.json'), JSON.stringify({routes: {}}));
  fs.writeFileSync(path.join(replacementTarget, 'state.json'), fs.readFileSync(stateFile));
  fs.writeFileSync(path.join(replacementTarget, 'config.json'), fs.readFileSync(path.join(harness, 'config.json')));

  const originalOpenSync = fs.openSync;
  let replaced = false;
  fs.openSync = function(file, ...args) {
    if (!replaced && path.resolve(String(file)) === path.resolve(stateFile)) {
      replaced = true;
      fs.renameSync(harness, movedHarness);
      fs.symlinkSync(replacementTarget, harness, 'junction');
    }
    return originalOpenSync.call(this, file, ...args);
  };

  try {
    assert.throws(() => buildStatus(root), /\.harness changed while being read|ordinary file|changed before reading/);
    assert.equal(replaced, true);
  } finally {
    fs.openSync = originalOpenSync;
    if (fs.lstatSync(harness, {throwIfNoEntry: false})?.isSymbolicLink()) fs.unlinkSync(harness);
    if (fs.existsSync(movedHarness)) fs.renameSync(movedHarness, harness);
    fs.rmSync(root, {recursive: true, force: true});
  }
});
