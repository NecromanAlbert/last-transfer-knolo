import assert from 'node:assert/strict';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync, cpSync } from 'node:fs';
import { join } from 'node:path';
import { root, read, json, save, workspace, build, withServer, cli, questions } from './lib/knolo.mjs';
import { compare, walk, key } from './lib/audit.mjs';

const mode = process.argv[2] ?? '--replay';
assert(['--record','--check','--replay'].includes(mode), 'Choose --record, --check, or --replay');
const recorded = join(root,'proof');
const ids = ['old','new'];
const roles = Object.keys(questions);

function verifyFiles(dir, base, image, role, write) {
  const prefix = join(base,image.id,role);
  const file = prefix + '.bundle.json';
  const data = json(file);
  const verify = cli(dir,'receipt','verify',file,'--pack',image.path);
  const cite = cli(dir,'receipt','cite',file,'--pack',image.path);
  const v = JSON.parse(verify), c = JSON.parse(cite);
  assert.equal(v.ok,true);
  assert.equal(v.decision,'allow');
  assert.equal(v.integrity,'record-and-replay');
  assert.equal(v.redactedCaller,true);
  assert.equal(v.byteSha256,image.sha256);
  assert.equal(v.stateRoot,image.stateRoot);
  assert.equal(c.version,'knolo-verified-answer-v1');
  assert.deepEqual(c.pack,{byteSha256:image.sha256,stateRoot:image.stateRoot});
  const r = data.receipt;
  assert.equal(r.imageId,image.id);
  assert.equal(r.receiptId,v.receiptId);
  assert.equal(r.query,questions[role]);
  assert.equal('caller' in r,false);
  assert.equal('recordDigest' in r,false);
  assert.equal(r.hitCount,1);
  assert.equal(r.returned.length,1);
  assert.deepEqual(r.queryResult.hits,[{objectId:r.returned[0].objectId,kind:'chunk'}]);
  if (write) {
    writeFileSync(prefix + '.verify.json',verify + '\n');
    writeFileSync(prefix + '.cite.json',cite + '\n');
  } else {
    assert.deepEqual(v,json(prefix + '.verify.json'));
    assert.deepEqual(c,json(prefix + '.cite.json'));
  }
  return {slice:r.returned[0], query:r.query, receiptId:r.receiptId, bundleSha256:c.bundleSha256};
}

function checkSaved(dir) {
  const pins = json(join(recorded,'pins.json'));
  const refs = {};
  for (const id of ids) {
    const image = {id,...pins[id],path:join(recorded,id,'manual.v5')};
    refs[id] = {};
    for (const role of roles) refs[id][role] = verifyFiles(dir,recorded,image,role,false);
    console.log(id + ' published receipts OK  ' + image.sha256);
  }
  return refs;
}

async function retrieve(call, image, role) {
  const result = await call('knolo_search',{query:questions[role], imageIds:[image.id], limit:2});
  assert.equal(result.hits.length,1,'The lookup must have a single unambiguous hit');
  const hit = result.hits[0];
  const {imageId, objectId, stateRoot, receiptId} = hit;
  assert.equal(imageId,image.id);
  assert.equal(stateRoot,image.stateRoot);
  assert.equal(receiptId,result.receipts[0].receiptId);
  const chunk = await call('knolo_get',{imageId,objectId,stateRoot});
  assert.equal(chunk.objectId,objectId);
  assert.equal(chunk.stateRoot,stateRoot);
  assert.equal(chunk.content,hit.excerpt);
  assert.ok(chunk.content.startsWith('source: manual/' + role + '.md\n'));
  const text = chunk.content.slice(chunk.content.indexOf('\n\n') + 2);
  const sourceFile = (role === 'route' ? image.id : 'contract') + '.md';
  assert.equal(text,read(join(root,'rules',sourceFile)).replaceAll('\r\n','\n').trim(),
    'Stop on truncation or source drift');
  const fences = [...text.matchAll(/^\x60{3}json\n([\s\S]*?)\n\x60{3}$/gm)];
  assert.equal(fences.length,1,'Expected one JSON block in the retrieved text');
  return {input:JSON.parse(fences[0][1]), receiptId, slice:{objectId,start:0,end:Buffer.byteLength(chunk.content)}};
}

function checkWitnesses(report, old, next) {
  assert.equal(report.summary.oldDeadEnds,0);
  assert.equal(report.summary.freshDeadEnds,0);
  assert.ok(report.summary.stranded > 0);
  for (const c of report.cases) {
    assert.equal(key(walk(old,old.start,c.prefix)),key(c.state));
    assert.equal(walk(old,c.state,c.oldFinish).at,old.goal);
    if (c.status === 'ok') {
      assert.equal(walk(next,c.state,c.newFinish).at,next.goal);
      assert.ok(!c.repair);
      continue;
    }
    assert.equal(c.status,'stranded');
    assert.equal(c.repair.status,'proposed');
    const fix = c.repair;
    assert.equal(fix.state.at,c.state.at);
    assert.equal(fix.state.has.includes('postcard'),c.state.has.includes('postcard'));
    assert.deepEqual(fix.changed,['punched']);
    assert.equal(key(walk(next,next.start,fix.natural)),key(fix.state));
    assert.equal(walk(next,fix.state,fix.finish).at,next.goal);
  }
}

await workspace(async dir => {
  const record = mode === '--record';
  if (record) assert.ok(!existsSync(recorded),'Record in a clean folder. Existing evidence is preserved.');
  const reference = record ? null : checkSaved(dir);
  if (mode === '--check') return;
  const out = join(dir,'capture');
  mkdirSync(out);
  const images = [], pins = {}, inputs = {}, refs = {};
  for (const id of ids) {
    const image = await build(dir,id);
    images.push(image);
    pins[id] = {sha256:image.sha256,stateRoot:image.stateRoot};
    mkdirSync(join(out,id));
    copyFileSync(image.path,join(out,id,'manual.v5'));
    if (!record) {
      assert.ok(readFileSync(image.path).equals(readFileSync(join(recorded,id,'manual.v5'))),
        'Rebuilt image differs from the archived bytes for ' + id);
    }
  }
  assert.notEqual(pins.old.stateRoot,pins.new.stateRoot);
  save(join(out,'pins.json'),pins);
  if (!record) assert.deepEqual(pins,json(join(recorded,'pins.json')));

  await withServer(dir,images,async (call,config) => {
    for (const image of images) {
      const id = image.id;
      const status = await call('knolo_verify',{imageId:id});
      assert.equal(status.results[0].valid,true);
      assert.equal(status.results[0].stateRoot,image.stateRoot);
      assert.equal(status.results[0].byteSha256,image.sha256);
      inputs[id] = {}; refs[id] = {};
      for (const role of roles) {
        const {input,receiptId,slice} = await retrieve(call,image,role);
        const saved = join(out,id,role + '.bundle.json');
        cli(dir,'receipt','export',receiptId,'--config',config,'--redact','--out',saved);
        const ref = verifyFiles(dir,out,image,role,true);
        assert.deepEqual(ref.slice,slice);
        if (reference) assert.deepEqual(reference[id][role].slice,slice);
        inputs[id][role] = input;
        refs[id][role] = ref;
        console.log(id + ' · ' + role + ' · ' + slice.end + ' bytes · ' + receiptId + ' OK');
      }
    }
  });
  assert.deepEqual(inputs.old.policy,inputs.new.policy,'Repair policies differ');
  assert.deepEqual(refs.old.policy.slice, refs.new.policy.slice);
  assert.notEqual(refs.old.route.slice.objectId, refs.new.route.slice.objectId);
  const old = inputs.old.route, next = inputs.new.route, contract = inputs.old.policy;
  const report = compare(old,next,contract);
  checkWitnesses(report,old,next);
  const result = {old,next,contract,pins,refs:reference ?? refs, ...report};
  save(join(out,'report.json'),result);
  if (record) {
    cpSync(out,recorded,{recursive:true,force:false,errorOnExist:true});
    checkSaved(dir);
  } else {
    assert.deepEqual(result,json(join(recorded,'report.json')),'Published analysis differs from replay');
  }
  console.log('Reproduced',JSON.stringify(report.summary));
});
