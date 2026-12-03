function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[character]));
}

function list(values) {
  return Array.isArray(values) ? values : [];
}

function taskMatches(task, filter) {
  return filter === 'all' || task.status === filter;
}

function normalizedFilter(filter) {
  return ['all', 'pending', 'running', 'accepted'].includes(filter) ? filter : 'all';
}

function renderTasks(tasks, filter) {
  const visible = list(tasks).filter(task => taskMatches(task, filter));
  if (!visible.length) return '<p class="empty">No task checkpoints match this filter.</p>';

  return '<div class="task-list">' + visible.map(task => {
    const criteria = list(task.criteria).map(item => '<code>' + escapeHtml(item) + '</code>').join(' ');
    return '<article class="task">' +
      '<div class="task-heading"><strong>' + escapeHtml(task.id) + '</strong>' +
      '<span class="status">' + escapeHtml(task.status) + '</span></div>' +
      '<div class="criteria">Criteria: ' + (criteria || 'none') + '</div>' +
      '</article>';
  }).join('') + '</div>';
}

function renderChecks(checks) {
  if (!checks.length) return '<p class="empty">No named evidence checks recorded.</p>';
  return '<div class="checks">' + checks.map(check => {
    const tests = list(check.tests);
    return '<article class="check">' +
      '<h3>' + escapeHtml(check.id) + '</h3>' +
      '<p>Exit code: ' + escapeHtml(check.code) + ' · Evidence: ' +
      '<strong>' + (check.evidenceValid ? 'valid' : 'invalid') + '</strong></p>' +
      (tests.length ? '<ul>' + tests.map(test => '<li><code>' + escapeHtml(test.id) + '</code> ' +
        escapeHtml(test.name) + ' <span class="status">' + escapeHtml(test.status) + '</span></li>').join('') +
        '</ul>' : '<p class="empty">No named tests.</p>') +
      '</article>';
  }).join('') + '</div>';
}

function renderRoutes(routing) {
  const value = routing && typeof routing === 'object' ? routing : {};
  const defaultRoute = value.default && typeof value.default === 'object' ? value.default : {};
  const overrides = value.overrides && typeof value.overrides === 'object' ? value.overrides : {};
  const rows = [['default', defaultRoute], ...Object.entries(overrides)];
  return '<table><thead><tr><th>Route</th><th>Agent</th><th>Model</th></tr></thead><tbody>' +
    rows.map(([name, route]) => '<tr><td>' + escapeHtml(name) + '</td><td>' +
      escapeHtml(route?.agent) + '</td><td>' + escapeHtml(route?.model) + '</td></tr>').join('') +
    '</tbody></table>';
}

function renderEvents(events) {
  if (!events.length) return '<p class="empty">No events recorded.</p>';
  return '<table><thead><tr><th>At</th><th>Stage</th><th>Status</th><th>Agent</th><th>Model</th></tr></thead><tbody>' +
    events.map(event => '<tr><td>' + escapeHtml(event.at) + '</td><td>' +
      escapeHtml(event.stage) + '</td><td>' + escapeHtml(event.status) + '</td><td>' +
      escapeHtml(event.agent) + '</td><td>' + escapeHtml(event.model) + '</td></tr>').join('') +
    '</tbody></table>';
}

export function renderDashboard(view, {filter = 'all'} = {}) {
  const currentFilter = normalizedFilter(filter);
  const status = typeof view?.status === 'string' ? view.status : 'UNKNOWN';
  const stale = status === 'STALE';
  const metrics = view?.metrics && typeof view.metrics === 'object' ? view.metrics : {};
  const tasks = list(view?.tasks);
  const checks = list(view?.checks);
  const events = list(view?.events);
  const title = escapeHtml(view?.title || 'TeImMo dashboard');
  const phase = escapeHtml(view?.phase);
  const busy = view?.busy ? 'busy' : 'idle';

  return '<!doctype html>\n' +
    '<html lang="en"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<meta http-equiv="refresh" content="5">' +
    '<title>' + title + ' · dashboard</title>' +
    '<style>' +
    ':root{font-family:system-ui,sans-serif;color:#18202b;background:#f6f8fb}' +
    'body{margin:0;padding:1rem;line-height:1.45}' +
    'main{max-width:1100px;margin:0 auto}' +
    'section{background:#fff;border:1px solid #dce2ea;border-radius:.6rem;padding:1rem;margin:1rem 0;overflow:auto}' +
    'h1{margin:.25rem 0}h2{margin-top:0}h3{margin:.25rem 0}' +
    '.summary{display:flex;flex-wrap:wrap;gap:.6rem 1rem;align-items:center}' +
    '.badge,.status{display:inline-block;border-radius:999px;padding:.15rem .55rem;background:#e8edf5;font-size:.9em}' +
    '.stale{color:#8a3b00;background:#fff0d6;font-weight:700}' +
    '.busy{color:#8a3b00}.idle{color:#24613b}' +
    '.task-list,.checks{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:.75rem}' +
    '.task,.check{border:1px solid #dce2ea;border-radius:.45rem;padding:.75rem}' +
    '.task-heading{display:flex;justify-content:space-between;gap:1rem}' +
    '.criteria{margin-top:.5rem;color:#526070}code{background:#eef2f7;padding:.1rem .3rem;border-radius:.25rem}' +
    'table{border-collapse:collapse;width:100%;min-width:30rem}th,td{border:1px solid #dce2ea;padding:.5rem;text-align:left;vertical-align:top;overflow-wrap:anywhere}' +
    'th{background:#f0f3f7}.empty{color:#526070}' +
    'form{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center}select,button,.button{font:inherit;padding:.4rem .6rem}' +
    '.button{color:inherit;text-decoration:none;border:1px solid #767676;border-radius:2px;background:#efefef}' +
    '@media(max-width:600px){body{padding:.5rem}section{padding:.75rem}table{min-width:0;font-size:.9rem}}' +
    '</style></head><body><main>' +
    '<header><h1>' + title + '</h1>' +
    '<div class="summary"><span class="badge ' + (stale ? 'stale' : '') + '">Verdict: ' +
    escapeHtml(status) + (stale ? ' — stale evidence' : '') + '</span>' +
    '<span>Phase: ' + phase + '</span><span class="' + busy + '">Run: ' +
    escapeHtml(busy) + '</span></div></header>' +
    '<section><h2>Refresh and task filter</h2><form method="get" action="/">' +
    '<label for="filter">Tasks</label><select id="filter" name="filter">' +
    ['all', 'pending', 'running', 'accepted'].map(option => '<option value="' + option + '"' +
      (option === currentFilter ? ' selected' : '') + '>' + option + '</option>').join('') +
    '</select><button type="submit">Apply filter</button>' +
    '<a class="button" href="/?filter=' + currentFilter + '">Refresh now</a>' +
    '</form></section>' +
    '<section><h2>Run metrics</h2><p>Agent calls: ' + escapeHtml(metrics.calls) +
    ' · Agent time: ' + escapeHtml(metrics.agentMs) + ' ms</p></section>' +
    '<section><h2>Task checkpoints</h2>' + renderTasks(tasks, currentFilter) + '</section>' +
    '<section><h2>Agent routes</h2>' + renderRoutes(view?.routing) + '</section>' +
    '<section><h2>Named evidence</h2>' + renderChecks(checks) + '</section>' +
    '<section><h2>Events</h2>' + renderEvents(events) + '</section>' +
    '</main></body></html>';
}
