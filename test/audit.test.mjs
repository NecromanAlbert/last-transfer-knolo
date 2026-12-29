import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkTrap, compare, key, walk } from '../lib/audit.mjs';

const fixture = JSON.parse(readFileSync(new URL('../proof/report.json', import.meta.url)));
const { old, next, contract } = fixture;

test('a playable fresh build strands six historic saves, including copies with the postcard', () => {
  const {summary,cases} = compare(old,next,contract);
  assert.deepEqual(summary, {oldStates:15,oldDeadEnds:0,freshStates:10,freshDeadEnds:0,stranded:6,uniqueRepairs:6});
  const affected = cases.filter(c => c.status === 'stranded');
  assert.deepEqual(affected[0].prefix, ['gate']);
  assert.deepEqual(affected[0].oldFinish, ['walk','punch','sail']);
  assert.equal(affected.filter(c => c.state.has.includes('postcard')).length,3);
  for (const row of cases) {
    const s = walk(old,old.start,row.prefix);
    assert.equal(key(s), key(row.state));
    assert.equal(walk(old,s,row.oldFinish).at,old.goal);
    if (row.status === 'ok') {
      assert.equal(walk(next,s,row.newFinish).at,next.goal);
      assert.equal(row.repair,undefined);
    } else {
      const fix = row.repair;
      assert.deepEqual(fix.changed,['punched']);
      assert.equal(key(fix.state),key(walk(next,next.start,fix.natural)));
      assert.equal(walk(next,fix.state,fix.finish).at,next.goal);
      // The same request on a migrated save must be a no-op.
      assert.equal(cases.find(c => key(c.state) === key(fix.state)).status,'ok');
      assert.equal(fix.state.has.includes('postcard'),s.has.includes('postcard'));
    }
  }
});

test('a closed trap, a missing side path and an actual escape hatch', () => {
  const {state,trap} = fixture.cases.find(c => c.status === 'stranded');
  assert.equal(checkTrap(next,state,trap),true);
  assert.throws(() => checkTrap(next,state,trap.slice(0,-1)), /open edge/);
  const escape = structuredClone(next);
  escape.actions.push({id:'return',from:'yard',to:'arcade'});
  assert.throws(() => checkTrap(escape,state,trap), /open edge/);
  assert.equal(compare(old,escape,contract).summary.stranded,0);
});

test('a separate workflow can refuse changes or abstain between two equally small repairs', () => {
  const v1 = {
    version:'A', rooms:['desk','queue','done'], flags:['east','west'], start:{at:'desk',has:[]}, goal:'done',
    actions:[{id:'join',from:'desk',to:'queue'},{id:'resolve',from:'queue',to:'done'}]
  };
  const v2 = {...v1, version:'B', actions:v1.flags.flatMap(f => [
    {id:'choose-'+f,from:'desk',to:'queue',add:[f]},
    {id:'process-'+f,from:'queue',to:'done',need:[f]}
  ])};
  const proposal = mutable => compare(v1,v2,{mutable}).cases[1].repair;
  assert.deepEqual(proposal([]),{status:'none'});
  assert.deepEqual(proposal(v1.flags),{status:'tie',count:2});
  assert.deepEqual(proposal(['west']).changed,['west']);
  assert.equal(compare(v1,{...v2,goal:'done'}, {mutable:[]}).summary.uniqueRepairs,0);
});

test('pre-existing losses stay separate and a mismatched schema stops comparison', () => {
  const broken = {...old,actions:old.actions.filter(a => a.id !== 'sail')};
  const result = compare(broken,next,contract);
  assert.ok(result.summary.oldDeadEnds > 0);
  assert.equal(result.summary.stranded,0);
  assert.throws(() => compare(old,{...next,flags:[...next.flags,'stamp']},contract), /Incompatible flags/);
  const invalid = structuredClone(next);
  invalid.actions[0].requires = ['postcard'];
  assert.throws(() => compare(old,invalid,contract), /Unknown field/);
});
