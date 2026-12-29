/** A small, deterministic, single-player transition system. No Knolo dependency. */
const ensure = (condition, message) => { if (!condition) throw new Error(message); };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sorted = list => [...list].sort();
const difference = (a,b) => a.filter(x => !b.includes(x));
const toggles = (a,b) => sorted([...difference(a,b), ...difference(b,a)]);
export const key = state => state.at + '|' + sorted(state.has).join('+');

function fields(obj, names, where) {
  ensure(obj !== null && typeof obj === 'object' && !Array.isArray(obj), 'Expected object in ' + where);
  for (const k of Object.keys(obj)) ensure(names.includes(k), 'Unknown field ' + k + ' in ' + where);
}

function names(items, allowed, where) {
  ensure(Array.isArray(items) && new Set(items).size === items.length, 'Expected a unique list in ' + where);
  for (const x of items) {
    ensure(typeof x === 'string' && /^[a-z][a-z0-9_-]{0,47}$/.test(x), 'Invalid ID in ' + where);
    if (allowed) ensure(allowed.includes(x), 'Unknown ID ' + x + ' in ' + where);
  }
}

export function validate(model) {
  fields(model,['version','rooms','flags','start','goal','actions'],'rulebook');
  ensure(typeof model.version === 'string' && model.version.length > 0, 'Missing version');
  names(model.rooms, null, 'rooms');
  names(model.flags, null, 'flags');
  ensure(model.rooms.length * 2 ** model.flags.length <= 4096, 'State space exceeds 4096');
  fields(model.start,['at','has'],'start');
  names(model.start.has, model.flags, 'start.has');
  ensure(model.rooms.includes(model.start.at) && model.rooms.includes(model.goal), 'Unknown endpoint');
  ensure(Array.isArray(model.actions) && model.actions.length <= 128, 'Expected up to 128 actions');
  names(model.actions.map(x => x.id), null, 'actions');
  for (const a of model.actions) {
    fields(a,['id','from','to','need','block','add','drop'], a.id);
    ensure(model.rooms.includes(a.from) && model.rooms.includes(a.to), 'Unknown room in ' + a.id);
    ensure(a.from !== model.goal, 'Goal must be terminal');
    for (const field of ['need','block','add','drop']) {
      if (field in a) names(a[field],model.flags,a.id + '.' + field);
    }
    ensure(!(a.need || []).some(x => a.block?.includes(x)), 'Contradictory guard in ' + a.id);
    ensure(!(a.add || []).some(x => a.drop?.includes(x)), 'Contradictory effect in ' + a.id);
  }
  return model;
}

export function moves(model, state) {
  return model.actions
    .filter(a => a.from === state.at && (a.need || []).every(f => state.has.includes(f))
      && !(a.block || []).some(f => state.has.includes(f)))
    .map(a => ({
      id: a.id,
      next: {at:a.to, has:sorted(new Set([...difference(state.has,a.drop || []), ...(a.add || [])]))}
    }));
}

export function walk(model, start, ids) {
  return ids.reduce((state,id) => {
    const action = moves(model, state).find(m => m.id === id);
    ensure(action, 'Unavailable action ' + id + ' at ' + key(state));
    return action.next;
  }, start);
}

// Forward BFS records a shortest way in. Reverse BFS from every terminal state
// records a shortest way out. A cycle with an exit is never called a trap.
function graph(model, seeds) {
  const states = new Map(), parents = new Map(), incoming = new Map(), exits = new Map();
  function enqueue(s, via) {
    const k = key(s);
    if (!states.has(k)) {
      states.set(k, s);
      parents.set(k, via);
      incoming.set(k, []);
    }
    return k;
  }
  for (const seed of seeds) enqueue(seed, null);
  const queue = [];
  // Map visits newly inserted states in insertion order.
  for (const [k,s] of states) {
    if (s.at === model.goal) { exits.set(k, null); queue.push(k); }
    for (const {id,next} of moves(model,s)) {
      incoming.get(enqueue(next, {k,id})).push({k,id});
    }
  }
  for (let i = 0; i < queue.length; i++) {
    const k = queue[i];
    for (const prev of incoming.get(k)) {
      if (exits.has(prev.k)) continue;
      exits.set(prev.k, {k, id:prev.id});
      queue.push(prev.k);
    }
  }
  function path(k, links) {
    if (!links.has(k)) return null;
    const result = [];
    for (let edge = links.get(k); edge; edge = links.get(edge.k)) result.push(edge.id);
    return result;
  }
  return {states, exits, prefix:k => path(k,parents).reverse(), finish:k => path(k,exits)};
}

// A trap certificate is independently checkable by inspecting one step per
// member. No shortest-path solver or search timeout is involved.
export function checkTrap(model, checkpoint, members) {
  const keys = new Set(members.map(key));
  ensure(keys.has(key(checkpoint)), 'Missing checkpoint');
  ensure(keys.size === members.length, 'Repeated trap state');
  for (const s of members) {
    names(s.has,model.flags,'trap');
    ensure(model.rooms.includes(s.at) && s.at !== model.goal, 'Invalid or winning trap member');
    for (const m of moves(model,s)) ensure(keys.has(key(m.next)), 'Trap has an open edge: ' + m.id);
  }
  return true;
}

function propose(state, fresh, mutable) {
  let best = Infinity;
  const candidates = [];
  for (const [k,s] of fresh.states) {
    if (s.at !== state.at || !fresh.exits.has(k)) continue;
    const changed = toggles(state.has,s.has);
    if (changed.length > best || changed.some(f => !mutable.includes(f))) continue;
    if (changed.length < best) { candidates.length = 0; best = changed.length; }
    candidates.push({state:s, changed, natural:fresh.prefix(k), finish:fresh.finish(k)});
  }
  if (!candidates.length) return {status:'none'};
  if (candidates.length > 1) return {status:'tie', count:candidates.length};
  return {status:'proposed', ...candidates[0]};
}

export function compare(old, next, contract) {
  validate(old); validate(next);
  fields(contract,['mutable'],'contract');
  names(contract.mutable,old.flags,'contract.mutable');
  for (const field of ['rooms','flags']) {
    ensure(same(sorted(old[field]),sorted(next[field])), 'Incompatible ' + field);
  }
  ensure(old.goal === next.goal, 'Changed goal');
  const before = graph(old,[old.start]);
  const fresh = graph(next,[next.start]);
  // Old saves can be legal checkpoint values but unreachable on a fresh run.
  const loaded = graph(next, [...before.states.values()]);
  const cases = [];
  for (const [k,s] of before.states) {
    const oldFinish = before.finish(k), newFinish = loaded.finish(k);
    const row = {state:s, prefix:before.prefix(k), oldFinish, newFinish,
      status:oldFinish === null ? 'preexisting' : newFinish === null ? 'stranded' : 'ok'};
    if (row.status === 'stranded') {
      row.trap = [...graph(next,[s]).states.values()];
      checkTrap(next,s,row.trap);
      row.repair = propose(s,fresh,contract.mutable);
    }
    cases.push(row);
  }
  const failures = cases.filter(x => x.status === 'stranded');
  const summary = {
    oldStates:before.states.size, oldDeadEnds:before.states.size - before.exits.size,
    freshStates:fresh.states.size, freshDeadEnds:fresh.states.size - fresh.exits.size,
    stranded:failures.length, uniqueRepairs:failures.filter(x => x.repair.status === 'proposed').length
  };
  return {summary,cases};
}
