import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {buildStatus} from '../dashboard-state.mjs';

test('descriptor identity validation rejects state replacement during open', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'teimmo-dashboard-open-'));
  const harness = path.join(root, '.harness');
  const stateFile = path.join(harness, 'state.json');
  const savedFile = path.join(harness, 'state.saved.json');
  const replacementFile = path.join(harness, 'state.replacement.json');
  fs.mkdirSync(harness);
  fs.writeFileSync(stateFile, JSON.stringify({
    title: 'original state',
    phase: 'implementation',
    status: 'RUNNING',
    history: [],
    taskRuns: [],
    checks: []
  }));
  fs.writeFileSync(replacementFile, JSON.stringify({
    title: 'replacement state',
    phase: 'implementation',
    status: 'RUNNING',
    history: [],
    taskRuns: [],
    checks: []
  }));
  fs.writeFileSync(path.join(harness, 'config.json'), JSON.stringify({routes: {}}));

  const originalOpenSync = fs.openSync;
  let replaced = false;
  fs.openSync = function(file, ...args) {
    if (!replaced && path.resolve(String(file)) === path.resolve(stateFile)) {
      replaced = true;
      fs.renameSync(stateFile, savedFile);
      fs.renameSync(replacementFile, stateFile);
    }
    return originalOpenSync.call(this, file, ...args);
  };

  try {
    assert.throws(() => buildStatus(root), /changed before reading|ordinary file/);
    assert.equal(replaced, true);
  } finally {
    fs.openSync = originalOpenSync;
    if (fs.existsSync(stateFile)) fs.renameSync(stateFile, replacementFile);
    if (fs.existsSync(savedFile)) fs.renameSync(savedFile, stateFile);
    fs.rmSync(root, {recursive: true, force: true});
  }
});
