import { buildBox, exportBox } from '@knolo/box';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { mkdtempSync, mkdirSync, realpathSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const read = path => readFileSync(path, 'utf8');
export const json = path => JSON.parse(read(path));
export const save = (path, data) => writeFileSync(path, JSON.stringify(data, null, 2) + '\n');
const bin = (name, entry) => join(root, 'node_modules', '@knolo', name, 'bin', entry + '.mjs');
export const questions = { route: 'turnstile punch ferry', policy: 'checkpoint migration contract' };

export async function workspace(run) {
  const parent = realpathSync(tmpdir());
  const dir = mkdtempSync(join(parent, 'last-transfer-'));
  try {
    return await run(dir);
  } finally {
    // Only this invocation's fresh temporary directory is disposable.
    const actual = realpathSync(dir);
    if (dirname(actual) === parent && actual === dir && basename(actual).startsWith('last-transfer-')) {
      rmSync(actual, { recursive: true, force: true, maxRetries: 3 });
    }
  }
}

function childOptions(dir) {
  const env = { HOME: dir, USERPROFILE: dir, NO_COLOR: '1', LANG: 'C.UTF-8' };
  for (const key of ['PATH', 'SYSTEMROOT', 'WINDIR', 'TEMP', 'TMP', 'TMPDIR']) {
    if (process.env[key]) env[key] = process.env[key];
  }
  return { cwd: dir, windowsHide: true, env };
}

export function cli(dir, ...args) {
  return execFileSync(process.execPath, [bin('cli', 'knolo'), ...args],
    { ...childOptions(dir), encoding: 'utf8', timeout: 30000, stdio: ['ignore','pipe','pipe'] }).trim();
}

export async function build(dir, id) {
  assert(['old','new'].includes(id));
  const home = join(dir, id);
  const source = join(home, 'manual');
  mkdirSync(source, {recursive: true});
  for (const [name,file] of [['route',id],['policy','contract']]) {
    writeFileSync(join(source, name + '.md'), read(join(root, 'rules', file + '.md')).replaceAll('\r\n','\n'));
  }
  const config = {
    grokHome: home, output: join(home,'build'), agents: ['inspector'],
    scopes: {files:{roots:[source]}, skills:{roots:[]}, memory:{roots:[]}, transcripts:{roots:[]}}
  };
  const pins = await buildBox(config);
  assert.deepEqual(Object.keys(pins.scopes), ['files']);
  assert.deepEqual(pins.skipped, []);
  const out = join(home,'export');
  mkdirSync(out);
  const report = await exportBox({config,out,license:'Apache-2.0',scopes:['files']});
  assert.ok(report.ok && report.findings.length === 0);
  assert.equal(report.images[0].chunks, 2);
  const {sha256,stateRoot} = pins.scopes.files;
  const path = join(out,'files.v5');
  assert.deepEqual(readFileSync(path), readFileSync(join(config.output,'files.v5')));
  return {id, path, sha256, stateRoot, policyPath:join(config.output,'policy.json')};
}

// A single client keeps both rulebooks mounted. Every search names exactly one.
export async function withServer(dir, images, run) {
  const config = join(dir,'mounts.json');
  const auditDir = join(dir,'audit');
  mkdirSync(auditDir);
  save(config, {agentId:'inspector', auditDir, mounts: images.map(image => ({
    ...image, agents:['inspector'], principal:'box:reader'
  }))});
  const child = spawn(process.execPath, [bin('mcp','knolo-mcp'),'--config',config], childOptions(dir));
  const replies = createInterface({input:child.stdout})[Symbol.asyncIterator]();
  let diagnostic = '', serial = 0;
  child.stderr.setEncoding('utf8').on('data', str => { diagnostic = (diagnostic + str).slice(-1500); });
  const closed = new Promise((resolve,reject) => {
    child.once('close', resolve);
    child.once('error', reject);
  });
  const send = msg => child.stdin.write(JSON.stringify({jsonrpc:'2.0', ...msg}) + '\n');
  async function request(method,params) {
    const id = ++serial;
    const timeout = setTimeout(() => child.kill(), 30000);
    try {
      send({id, method, params});
      while (true) {
        const line = await replies.next();
        if (line.done) throw new Error('MCP closed before ' + method + '. ' + diagnostic);
        const packet = JSON.parse(line.value);
        if (packet.id === undefined) continue;
        assert.equal(packet.id, id);
        if (packet.error) throw new Error(JSON.stringify(packet.error));
        return packet.result;
      }
    } finally { clearTimeout(timeout); }
  }
  try {
    await request('initialize', {protocolVersion:'2025-06-18', capabilities:{},
      clientInfo:{name:'last-transfer',version:'1.0.0'}});
    send({method:'notifications/initialized'});
    return await run(async (name,args) => {
      const result = await request('tools/call',{name,arguments:args});
      if (result.isError) throw new Error(result.content[0].text);
      return result.structuredContent ?? JSON.parse(result.content[0].text);
    }, config);
  } finally {
    child.stdin.end();
    const timeout = setTimeout(() => child.kill(), 3000);
    try { await closed; } finally {clearTimeout(timeout);}
  }
}
