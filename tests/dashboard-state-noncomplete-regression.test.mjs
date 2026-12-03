import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {test} from 'node:test';
import {buildStatus} from '../dashboard-state.mjs';

test('non-complete status remains readable when freshness inputs fail', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'teimmo-dashboard-active-'));
  t.after(() => fs.rmSync(root, {recursive: true, force: true}));

  const harness = path.join(root, '.harness');
  fs.mkdirSync(harness);
  fs.writeFileSync(path.join(harness, 'config.json'), JSON.stringify({routes: {}}));
  fs.writeFileSync(path.join(harness, 'state.json'), JSON.stringify({
    title: 'Active run',
    phase: 'implementation',
    status: 'RUNNING',
    evidenceVersion: 1,
    sourceHash: 'unusable-without-a-git-worktree',
    environmentHash: 'unusable-without-a-git-worktree',
    history: [],
    taskRuns: [],
    checks: []
  }));

  const view = buildStatus(root);

  assert.equal(view.phase, 'implementation');
  assert.equal(view.status, 'RUNNING');
});
