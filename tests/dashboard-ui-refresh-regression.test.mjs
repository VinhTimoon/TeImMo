import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderDashboard} from '../dashboard-ui.mjs';

const view = {
  title: 'Dashboard',
  phase: 'repair',
  status: 'PASS',
  busy: false,
  routing: {default: {}, overrides: {}},
  metrics: {calls: 0, agentMs: 0},
  tasks: [{id: 'T-01', status: 'accepted', criteria: ['AC-04']}],
  checks: [],
  events: []
};

test('manual refresh is script-free and preserves the active task filter', () => {
  const html = renderDashboard(view, {filter: 'accepted'});
  assert.match(html, /<a class="button" href="\/\?filter=accepted">Refresh now<\/a>/);
  assert.doesNotMatch(html, /\bonclick\s*=/i);
  assert.doesNotMatch(html, /<script\b/i);
});
