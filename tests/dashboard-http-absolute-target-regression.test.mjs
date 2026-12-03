import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {startDashboard} from '../dashboard.mjs';
import {fixture} from './dashboard-fixture.mjs';

function absoluteTargetRequest(localUrl, target) {
  const local = new URL(localUrl);
  return new Promise((resolve, reject) => {
    const request = http.request({
      hostname: local.hostname,
      port: local.port,
      method: 'GET',
      path: target,
      headers: {Host: local.host}
    }, response => {
      let body = '';
      response.setEncoding('utf8');
      response.on('data', chunk => {
        body += chunk;
      });
      response.on('end', () => resolve({status: response.statusCode, body}));
    });
    request.on('error', reject);
    request.end();
  });
}

test('HTTP rejects an absolute request target with a foreign authority', async t => {
  const {root} = fixture(t);
  const dashboard = await startDashboard(root);
  t.after(() => dashboard.close());

  const response = await absoluteTargetRequest(
    dashboard.url,
    'http://evil.invalid/api/status'
  );

  assert.equal(response.status, 403);
  assert.deepEqual(JSON.parse(response.body), {error: 'Forbidden'});
});
