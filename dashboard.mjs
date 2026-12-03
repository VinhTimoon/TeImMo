import http from 'node:http';
import {buildStatus} from './dashboard-state.mjs';
import {renderDashboard} from './dashboard-ui.mjs';

const SECURITY_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"
};

function write(response, status, contentType, body, extraHeaders = {}) {
  response.writeHead(status, {
    ...SECURITY_HEADERS,
    'Content-Type': contentType,
    ...extraHeaders
  });
  response.end(body);
}

function json(response, status, value, extraHeaders) {
  write(response, status, 'application/json; charset=utf-8', JSON.stringify(value), extraHeaders);
}

function unavailable(response) {
  json(response, 503, {error: 'Service unavailable'});
}

function validateOptions(options) {
  if (options === null || typeof options !== 'object' || Array.isArray(options)) {
    throw new TypeError('Dashboard options must be an object');
  }
  const port = options.port ?? 0;
  const host = options.host ?? '127.0.0.1';
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new RangeError('Dashboard port must be an integer from 0 through 65535');
  }
  if (host !== '127.0.0.1') {
    throw new Error('Dashboard host must be 127.0.0.1');
  }
  return {port, host};
}

export async function startDashboard(root, options = {}) {
  const {port, host} = validateOptions(options);
  let publicUrl = null;

  const server = http.createServer((request, response) => {
    try {
      const expectedHost = publicUrl && new URL(publicUrl).host;
      if (!expectedHost || request.headers.host !== expectedHost) {
        json(response, 403, {error: 'Forbidden'});
        return;
      }

      const origin = request.headers.origin;
      if (origin !== undefined && origin !== publicUrl) {
        json(response, 403, {error: 'Forbidden'});
        return;
      }

      const target = new URL(request.url || '/', publicUrl);
      if (target.origin !== publicUrl) {
        json(response, 403, {error: 'Forbidden'});
        return;
      }

      if (request.method !== 'GET') {
        json(response, 405, {error: 'Method not allowed'}, {Allow: 'GET'});
        return;
      }

      if (target.pathname === '/api/status' && target.search === '') {
        try {
          json(response, 200, buildStatus(root));
        } catch {
          unavailable(response);
        }
        return;
      }

      if (target.pathname === '/') {
        try {
          const view = buildStatus(root);
          write(
            response,
            200,
            'text/html; charset=utf-8',
            renderDashboard(view, {filter: target.searchParams.get('filter') || 'all'})
          );
        } catch {
          unavailable(response);
        }
        return;
      }

      json(response, 404, {error: 'Not found'});
    } catch {
      unavailable(response);
    }
  });

  await new Promise((resolve, reject) => {
    const onError = error => {
      server.off('listening', onListening);
      reject(error);
    };
    const onListening = () => {
      server.off('error', onError);
      resolve();
    };
    server.once('error', onError);
    server.once('listening', onListening);
    server.listen(port, host);
  });

  const address = server.address();
  if (!address || typeof address === 'string') {
    await new Promise(resolve => server.close(resolve));
    throw new Error('Dashboard did not acquire a TCP address');
  }
  publicUrl = `http://${host}:${address.port}`;

  let closePromise = null;
  const close = () => {
    if (closePromise) return closePromise;
    closePromise = new Promise((resolve, reject) => {
      server.close(error => error ? reject(error) : resolve());
    });
    return closePromise;
  };

  return {server, url: publicUrl, close};
}
