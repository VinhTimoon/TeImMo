import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { assert, write } from './artifacts.mjs';
import {prepareWorkspace,collectWorkspace} from './native-workspace.mjs';
import {callGroup} from './workspace-layout.mjs';

export function agentCommand(agent, model, prompt, custom = {}) {
  if (Object.hasOwn(custom, agent)) {
    const adapter = custom[agent];
    assert(typeof adapter.command === 'string' && Array.isArray(adapter.args), 'Invalid custom adapter');
    return [adapter.command, ...adapter.args.map(arg => arg.replaceAll('{model}', model || '').replaceAll('{prompt}', prompt))];
  }
  const modelArgs = model ? ['--model', model] : [];
  const commands = {
    codex: ['codex', 'exec', '--ephemeral', '--sandbox', 'read-only', ...modelArgs, prompt],
    claude: ['claude', '-p', prompt, '--output-format', 'json', ...modelArgs],
    gemini: ['gemini', '-p', prompt, '--output-format', 'json', ...modelArgs],
    antigravity: ['agy', '-p', prompt, '--output-format', 'json', ...modelArgs],
    opencode: ['opencode', 'run', '--format', 'json', ...modelArgs, prompt]
  };
  assert(Object.hasOwn(commands, agent), 'Unknown agent. Configure an argv adapter.');
  return commands[agent];
}
export class ResponseProtocolError extends Error {}
export function parseResponse(text) {
  const trimmed = text.trim().replace(/^\x60\x60\x60(?:json)?\s*/, '').replace(/\s*\x60\x60\x60$/, '');
  let object;
  try { object = JSON.parse(trimmed); } catch (syntax) {
    // OpenCode and similar CLIs emit one JSON event per line.
    let events;
    try { events = trimmed.split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line)); }
    catch { throw new ResponseProtocolError('Invalid response JSON: ' + syntax.message); }
    if (events.some(event => event.event)) {
      const results = events.filter(event => event.event === 'result');
      assert(results.length === 1, 'Expected exactly one completed Antigravity result');
      return parseResponse(JSON.stringify(results[0]));
    }
    const parts = events.filter(event => event.type === 'text').map(event => event.part?.text || event.text || '');
    if (parts.length) return parseResponse(parts.join(''));
    throw new Error('Expected one JSON response or supported JSONL text events');
  }
  assert(object && typeof object === 'object' && !Array.isArray(object), 'Expected response object');
  if (object.event === 'result') return parseResponse(JSON.stringify(object.result));
  assert(!(object.denied_actions?.length&&typeof object.response==='string'&&!object.response.trim()),'Provider returned no answer after tool permission denial: '+JSON.stringify(object.denied_actions));
  if (object.status !== undefined) assert(object.status === 'SUCCESS', 'Provider did not complete successfully: ' + object.status + ' ' + (object.error || ''));
  assert(!object.is_error && !object.error, 'Provider reported an error: ' + (object.error || object.result || 'unknown'));
  if (object?.type === 'text') return parseResponse(object.part?.text || object.text || '');
  if (object?.structured_output) object = object.structured_output;
  if (typeof object.result === 'string') return parseResponse(object.result);
  if (typeof object.response === 'string') return parseResponse(object.response);
  assert(object && typeof object.summary === 'string' && Array.isArray(object.files), 'Response requires summary and files');
  return object;
}
export function invocation(route, prompt, config, promptFile, answerFile) {
  const adapters = config.adapters || {};
  let argv, input = null;
  if (Object.hasOwn(adapters, route.agent)) {
    const adapter = adapters[route.agent];
    assert(typeof adapter.command === 'string' && adapter.command.length && Array.isArray(adapter.args) && adapter.args.every(arg => typeof arg === 'string'), 'Invalid custom adapter');
    argv = [adapter.command, ...adapter.args.map(arg => arg.replace(/\{(model|promptFile|prompt)\}/g, (_, key) => ({model: route.model || '', promptFile, prompt})[key]))];
  } else if (route.agent === 'codex') {
    argv = agentCommand('codex', route.model, '-');
    argv.splice(argv.length - 1, 0, '--ignore-user-config', '-o', answerFile);
    if(config.codexReasoningEffort)argv.splice(argv.length-1,0,'-c','model_reasoning_effort='+JSON.stringify(config.codexReasoningEffort));
    if(config.codexJsonEvents)argv.splice(argv.length-1,0,'--json');
    if(config.codexDisableSubagents)argv.splice(argv.length-1,0,'--disable','multi_agent');
    if(config.codexOutputSchema)argv.splice(argv.length-1,0,'--output-schema',config.codexOutputSchema);
    input = prompt;
  } else if (route.agent === 'antigravity') {
    argv = ['agy', '--input-format', 'stream-json', '--output-format', 'stream-json', '--disable-slash-commands',
      '--settings', JSON.stringify({permissions:{deny:['write_file(*)','command(*)','mcp(*)','read_url(*)','execute_url(*)']}}),
      ...(route.model ? ['--model', route.model] : [])];
    input = JSON.stringify({event:'user',message:{content:prompt}}) + '\n';
  } else {
    argv = agentCommand(route.agent, route.model, 'Read the full task in ' + promptFile + '. Return only the requested JSON object as your final response. Do not directly write files or run mutating tools.');
  }
  if (!Object.hasOwn(adapters, route.agent) && config.executables?.[route.agent]) {
    assert(typeof config.executables[route.agent] === 'string', 'Executable must be a path or command');
    argv[0] = config.executables[route.agent];
  }
  assert(argv.join(' ').length < 28000, 'Adapter command exceeds command-line limit. Use {promptFile} in adapter args.');
  return {argv,input};
}
export async function execute(argv, timeoutMs, log, cwd = process.cwd(), input = null) {
  assert(Array.isArray(argv) && argv.length && argv.every(arg => typeof arg === 'string'), 'Invalid command argv');
  fs.mkdirSync(path.dirname(log), { recursive: true });
  const stdoutFile = log + '.stdout';
  const output = fs.createWriteStream(log), stdout = fs.createWriteStream(stdoutFile);
  return new Promise(resolve => {
    let error = null, timedOut = false, bytes = 0, terminating = false;
    const started = Date.now();
    const childEnv={...process.env};
    // A harness invoked by node:test must still launch a real independent test runner.
    delete childEnv.NODE_TEST_CONTEXT;
    const child = spawn(argv[0], argv.slice(1), {
      cwd, env:childEnv, shell: false, windowsHide: true, detached: process.platform !== 'win32',
      stdio: ['pipe', 'pipe', 'pipe']
    });
    function terminate() {
      if (terminating || !child.pid) return;
      terminating = true;
      if (process.platform === 'win32') {
        const killed=spawnSync('taskkill', ['/pid', String(child.pid), '/t', '/f'], { windowsHide: true, stdio: 'ignore',timeout:5000 });
        if(killed.status!==0){error ||= 'Process-tree termination unavailable; direct child termination attempted';child.kill('SIGKILL');}
      } else {
        try { process.kill(-child.pid, 'SIGKILL'); } catch { child.kill('SIGKILL'); }
      }
    }
    const timer = setTimeout(() => { timedOut = true; terminate(); }, timeoutMs);
    const onInterrupt = () => { error = 'Interrupted'; terminate(); };
    process.once('SIGINT', onInterrupt);
    process.once('SIGTERM', onInterrupt);
    const emit = (chunk, isStdout) => {
      bytes += chunk.length;
      if (bytes > 16 * 1024 * 1024) { error = 'Output limit exceeded'; terminate(); return; }
      output.write(chunk);
      if (isStdout) stdout.write(chunk);
    };
    output.on('error', e => { error = e.message; terminate(); });
    stdout.on('error', e => { error = e.message; terminate(); });
    child.stdout.on('data', chunk => emit(chunk, true));
    child.stderr.on('data', chunk => emit(chunk, false));
    child.stdin.on('error', e => { if (e.code !== 'EPIPE') error = e.message; });
    child.stdin.end(input);
    child.on('error', e => { error = e.message; });
    child.on('close', (code, signal) => {
      clearTimeout(timer);
      process.removeListener('SIGINT', onInterrupt);
      process.removeListener('SIGTERM', onInterrupt);
      output.end(() => stdout.end(() => resolve({
        code, signal, error, timedOut, durationMs: Date.now() - started,
        log: path.relative(cwd, log).replaceAll('\\', '/'),
        stdout: path.relative(cwd, stdoutFile).replaceAll('\\', '/')
      })));
    });
  });
}
export async function invoke(root, route, prompt, config, id, native = null) {
  const directory = path.join(root, '.harness', 'calls',...(config.stageFolders?[callGroup(id)]:[]));
  const promptFile = path.join(directory, id + '.prompt.txt');
  const answerFile = path.join(directory, id + '.answer.json');
  write(promptFile, prompt);
  const {argv,input} = invocation(route, prompt, config, promptFile, answerFile);
  let workspace;
  if(native){
    assert(route.agent==='codex'&&!Object.hasOwn(config.adapters||{},'codex'),'Native workspace requires built-in Codex adapter');
    if(process.platform==='win32'){
      assert(['elevated','unelevated','mxc'].includes(config.codexWindowsSandbox),'Native Codex requires an explicitly configured codexWindowsSandbox backend on Windows; qualify it with your installed CLI first. Proposal mode remains available.');
      argv.splice(argv.length-1,0,'-c','windows.sandbox='+JSON.stringify(config.codexWindowsSandbox));
    }
    workspace=prepareWorkspace(root,path.join(root,'.harness','native',id,'workspace'),native.frozen);
    argv[argv.indexOf('--sandbox')+1]='workspace-write';
    if(!argv.includes('--json'))argv.splice(argv.length-1,0,'--json');
    write(path.join(directory,id+'.workspace.json'),JSON.stringify({...workspace,baseline:undefined,inputFiles:Object.keys(workspace.baseline)},null,2));
  }
  const result = await execute(argv, config.agentTimeoutMs, path.join(directory, id + '.log'), workspace?.directory||root, input);
  // execute reports paths relative to its cwd; callers always resolve relative to the project.
  if(workspace)for(const key of ['log','stdout'])result[key]=path.relative(root,path.resolve(workspace.directory,result[key])).replaceAll('\\','/');
  if(result.code!==0||result.error||result.timedOut){
    const diagnostic=fs.existsSync(path.join(root,result.log))?fs.readFileSync(path.join(root,result.log),'utf8').slice(-20000):'';
    result.failureCategory=classifyFailure(result,diagnostic);
    throw new Error('Agent execution failed ['+result.failureCategory+']: '+JSON.stringify(result));
  }
  const text = fs.existsSync(answerFile) ? fs.readFileSync(answerFile, 'utf8') : fs.readFileSync(path.join(root, result.stdout), 'utf8');
  const response = parseResponse(text);
  assert(!response.blocked,'Agent reported blocked execution: '+JSON.stringify(response.blocked));
  if(workspace){
    assert(!response.contextRequests?.length,'Native Codex must read missing context in its workspace');
    const extra=(response.regressionTests||[]).map(test=>test.file);
    response.files=collectWorkspace(workspace,{allowed:[...native.allowed,...extra],frozen:native.frozen});
    result.native={workspace:path.relative(root,workspace.directory).replaceAll('\\','/'),changedFiles:response.files.map(f=>f.path),excluded:workspace.excluded};
    write(path.join(directory,id+'.workspace.json'),JSON.stringify({...result.native,inputFiles:Object.keys(workspace.baseline),validated:true},null,2));
  }
  write(answerFile, JSON.stringify(response, null, 2));
  return { response, result, answer: path.relative(root, answerFile).replaceAll('\\', '/') };
}

export function classifyFailure(result,diagnostic='') {
  if(result.timedOut)return 'timeout';
  if(/not logged|authentication|unauthorized|invalid.*token|401\b/i.test(diagnostic))return 'authentication';
  if(/quota|rate.?limit|429\b/i.test(diagnostic))return 'quota';
  if(/Could not find home|ENOENT|not found|permission denied|access denied|CreateProcessWithLogonW|native MXC is unavailable|read-only sandbox/i.test(diagnostic+' '+(result.error||'')))return 'environment';
  if(/ECONN|ENOTFOUND|connection|network|TLS/i.test(diagnostic))return 'network';
  return 'provider-or-protocol';
}
