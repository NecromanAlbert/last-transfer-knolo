const $ = id => document.getElementById(id);
const labels = {
  subtitle:['A playable save audit','可玩的存档兼容性测试'],
  evidence:['Receipts','查看凭据'],
  kicker:['Save compatibility   /   01','游戏测试   /   存档迁移'],
  headline:['Can you still catch the ferry?','你还能赶上渡轮吗？'],
  intro:['A ticket punch moved to the other side of a one-way gate. Try the same save before the update, after it and with a fix.',
         '打票机移到了单向闸机的另一边。把同一存档载入三种模式，试试能否到达灯塔。'],
  load:['Old save','旧版存档'], original:['Original','旧版'], update:['Update','新版'], repair:['With fix','修复后'],
  journey:['Passenger ticket','乘船凭证'],reload:['Reload save','重载存档'],
  explain:['How do we know every exit is blocked?','怎样证明没有出口？'],
  prooftitle:['Inspect both rulebooks and their Knolo receipts','查看两版规则与 Knolo 查询凭据'],
  note:['Offline demonstration · Fictional game · Counts refer to states, not players.','离线演示 · 虚构游戏 · 数字统计的是状态数量，不代表玩家占比。'],
  arcade:['Arcade','拱廊'],yard:['Yard','车站'],garden:['Garden','花园'],pier:['Pier','码头'],beacon:['Beacon','灯塔'],
  gate:['Pass the gate','通过闸机'],visit:['Visit Garden','去花园'],collect:['Take postcard','拿明信片'],leave:['Return to Yard','回车站'],walk:['Walk to Pier','去码头'],back:['Return to Yard','回车站'],punch:['Punch ticket','打票'],sail:['Board ferry','上渡轮'],
  point:['PUNCH','打票机'],oneway:['ONE WAY','单向'],
  stranded:['Stranded','无法通关'],ready:['Route available','可以通关'],arrived:['Made it home','已抵达灯塔'],
  punched:['Punched','已打票'],blank:['Blank ticket','未打票'],card:['Postcard','有明信片'],noCard:['No postcard','无明信片'],
  route:['Shortest route','最短通关路线'],trapped:['Reachable from here','从当前位置可达'],
  originalSave:['Loaded','已载入'],steps:['moves','步'],oneStep:['move','步'],
  fail:['The punch is at the Arcade. The gate only goes out. You can visit the Garden or Pier, but the ferry still needs a punched ticket.',
        '打票机在拱廊，闸机却不能回头。你能去花园和码头，但渡轮只认打过孔的票。'],
  rescue:['One flag changed on load. The game honors a legal crossing made before the update. Your room and postcard stay as saved.',
          '载入时只改一个标记，承认更新前合法通过的闸机。位置和明信片与存档保持一致。'],
  fine:['The loaded save already has a route home. No repair was applied.','载入的存档本来就能到达灯塔，没有执行修复。'],
  fresh:['Punch the ticket before crossing. A new game can always reach the ferry.','在过闸前先打票。从新版开局一定可以坐船。'],
  oldwhy:['In the original service you can punch the ticket at the Pier, even after the gate closes behind you.','旧版允许乘客先过闸，抵达码头后再打票。'],
  done:['The ferry reached the Beacon. Load a different checkpoint or switch builds to replay the same save.','渡轮已到达灯塔。换个存档，或切到其他版本，重玩相同进度。'],
  finish:['Take the next step →','沿最短路线走一步 →'],switch:['Repair this position →','修复当前位置 →'],reset:['Back to this save','回到此存档'],
  onboard:['Your ticket is valid. The Pier is the only place you can board the ferry.','船票已打孔。只有在码头才能搭上渡轮。'],
  oldLoss:['old saves stranded','旧档无法通关'],freshLoss:['new-game dead ends','新开局死路'],fixed:['unique repairs','有唯一修复方案'],
  path:['Old prefix','旧版存入前操作'],exit:['Old ending','旧版通关操作'],traptitle:['The first stranded save','首个受困存档'],
  room:['Position','位置'],flags:['Saved items','存档物品'],edges:['Every possible next state','所有下一步可达状态'],
  certificate:['Start a new game in 1.0 and cross the gate. You are in Yard with a blank ticket. Every 1.1 move from any row below leads to another row in this set. None is the Beacon. Even an infinitely long walk cannot reach the ferry’s destination.',
    '在 1.0 开局后过闸，你拿着未打孔的票站在车站。进入 1.1 后，从下表任何一行出发的所有操作，结果仍然落在表内。表中没有灯塔，走再久也到不了。'],
  limits:['These are all distinct saves reachable under the old rules, including the start and the two ways to finish. The repair search can only change the free punch. It must preserve the room and collectible, and the result must be reachable in a fresh game. Ambiguous repairs require review.',
  '旧版所有可达存档都计入，包含开局和两种终点。修复只能改免费打票标记，要保留地点和收藏品，修复后的状态也必须能从新版开局抵达。有多种等价修法时程序会停下等待审核。'],
  scope:['This viewer reads a saved report. It runs the game rules locally. The four receipt checks cover what Knolo retrieved. The game solver determines whether any path wins. Run npm run replay to reproduce both steps.',
    '此页面读取随附报告，在浏览器内执行游戏规则。四份凭据记录了 Knolo 取回的内容。通关结论由状态搜索程序计算。运行 npm run replay 可以重现两步。'],
  qa:['For each release the same two queries retrieve the route and the allowed repair. The route object changes. The policy object stays the same. The receipt omits the caller and retains the public query text.',
    '对两版提出相同的两个问题，分别取回路线和允许的修复范围。路线内容已改变，修复规则保持一致。凭据移除了查询者信息，保留了公开的查询词。'],
  export:['Show raw rulebook','展开原始规则'],play:['Load the first trapped save','重玩首个受困存档'],start:['At start','开局'],
  graphdesc:['The gate goes from Arcade to Yard only. Garden and Pier connect to Yard. The ferry goes to Beacon.','拱廊只能单向过闸到车站。车站连着花园和码头。渡轮从码头到灯塔。']
};
const coords = {arcade:[96,213],yard:[292,213],garden:[412,91],pier:[493,213],beacon:[677,213]};
const first = DATA.cases.findIndex(c => c.status === 'stranded');
let lang = location.hash === '#zh' ? 1 : 0;
let active = first, mode = 'next', historyIds = [];
const t = id => labels[id][lang];
const fmt = num => String(num).padStart(2,'0');
const title = s => t(s.at) + ' · ' + t(s.has.includes('punched') ? 'punched' : 'blank') + (s.has.includes('postcard') ? ' + ' + t('card') : '');
const line = actions => actions.length ? actions.map(t).join(' → ') : t('start');
function load(i,build) {
  active = i; mode = build; historyIds = [];
  $('saves').value = i;
  draw();
}
function step(id) {
  historyIds.push(id); draw();
}
function element(tag, text, parent) {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
}
function draw() {
  const c = DATA.cases[active];
  const model = mode === 'old' ? DATA.old : DATA.next;
  const useFix = mode === 'fix' && c.repair?.status === 'proposed';
  const source = useFix ? c.repair.state : c.state;
  const now = walk(model,source,historyIds);
  const g = graph(model,[now]);
  const path = g.finish(key(now));
  const lost = path === null, won = now.at === model.goal;
  const [x,y] = coords[now.at];
  $('traveller').style.transform = 'translate(' + x + 'px,' + y + 'px)';
  $('validator').setAttribute('x',coords[model.actions.find(a=>a.id==='punch').from][0]);
  for (const b of document.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed', String(b.dataset.mode === mode));
  $('where').textContent = t(now.at);
  $('steps').textContent = historyIds.length + ' ' + t(historyIds.length === 1 ? 'oneStep' : 'steps');
  $('commands').replaceChildren();
  for (const m of moves(model,now)) {
    const b = element('button',t(m.id),$('commands'));
    b.dataset.move = m.id;
    b.onclick = () => step(m.id);
  }
  if (won) element('button',t('reset'),$('commands')).onclick = () => load(active,mode);
  $('history').textContent = t('originalSave') + ' · ' + t(source.at) + (historyIds.length ? ' → ' + (historyIds.length > 4 ? '… → ' : '') + line(historyIds.slice(-4)) : '');
  $('pass').classList.toggle('stranded',lost);
  $('num').textContent = '№ ' + fmt(active + 1) + ' / ' + DATA.cases.length;
  $('status').textContent = t(won ? 'arrived' : lost ? 'stranded' : 'ready');
  for (const [flag,id,on,off] of [['punched','punch','punched','blank'],['postcard','card','card','noCard']]) {
    const enabled = now.has.includes(flag);
    $(id).textContent = (enabled ? '✓ ' : '○ ') + t(enabled ? on : off);
    $(id).classList.toggle('on',enabled);
  }
  $('reason').textContent = t(won ? 'done' : lost ? 'fail' : useFix ? 'rescue' : mode === 'old' ? 'oldwhy' : mode === 'fix' ? 'fine' : now.has.includes('punched') ? 'onboard' : 'fresh');
  $('nextlabel').textContent = t(won ? 'journey' : lost ? 'trapped' : 'route');
  if (lost) {
    const rooms = [...new Set([...g.states.values()].map(s=>t(s.at)))];
    $('hint').textContent = rooms.join('  ·  ') + (lang ? '，共 ' + g.states.size + ' 个状态' : '  /  ' + g.states.size + ' states');
  } else $('hint').textContent = won ? t('beacon') + '  ✓' : line(path);
  $('ride').textContent = t(won ? 'reset' : lost ? 'switch' : 'finish');
  $('ride').onclick = () => {
    if (won) return load(active,mode);
    if (!lost) return step(path[0]);
    // A player may have picked up a postcard while exploring the trap.
    // Match the live checkpoint instead of silently reverting that progress.
    const here = DATA.cases.findIndex(z => key(z.state) === key(now));
    if (here >= 0 && DATA.cases[here].repair?.status === 'proposed') load(here,'fix');
  };
}

function evidence() {
  const c = DATA.cases[first], summary = DATA.summary;
  $('stats').replaceChildren();
  for (const [a,b,label] of [[summary.stranded,summary.oldStates,'oldLoss'],[summary.freshDeadEnds,summary.freshStates,'freshLoss'],[summary.uniqueRepairs,summary.stranded,'fixed']]) {
    const stat = element('div','',$('stats'));
    stat.className = 'stat';
    element('strong',a + ' / ' + b,stat);
    element('span',t(label),stat);
  }
  const pane = $('closure');
  pane.replaceChildren();
  element('h3',t('traptitle'),pane);
  element('p',t('path') + ' · ' + line(c.prefix) + '    /    ' + t('exit') + ' · ' + line(c.oldFinish),pane);
  element('p',t('certificate'),pane);
  const tab = element('table','',pane);
  const header = tab.createTHead().insertRow();
  for (const col of ['#',t('room'),t('flags'),t('edges')]) element('th',col,header);
  const rows = tab.createTBody();
  for (const [idx,s] of c.trap.entries()) {
    const row = rows.insertRow();
    const edges = moves(DATA.next,s).map(m=> t(m.id) + ' → ' + (1+c.trap.findIndex(z=>key(z)===key(m.next))));
    for (const v of [idx+1,t(s.at),s.has.length ? s.has.map(f=>t(f==='postcard'?'card':'punched')).join(', ') : '—',edges.join('  /  ')]) element('td',v,row);
  }
  element('p',t('limits'),pane);
  element('button',t('play') + ' ↑',pane).onclick = () => {load(first,'next'); $('next').focus(); $('next').scrollIntoView({block:'center'});};
  const checks = $('citations');
  checks.replaceChildren();
  element('p',t('scope'),checks);
  element('p',t('qa'),checks);
  for (const id of ['old','new']) {
    const m = id === 'old' ? DATA.old : DATA.next;
    const pin = DATA.pins[id];
    element('h3',m.version + '  /  proof/' + id + '/manual.v5',checks);
    element('code','sha256     ' + pin.sha256 + '\nstateRoot  ' + pin.stateRoot,checks);
    for (const ref of Object.values(DATA.refs[id])) {
      element('code','✓ ' + ref.query + '   ·   ' + ref.receiptId + '   ·   ' + ref.slice.end + ' B',checks);
      element('code','    object  ' + ref.slice.objectId + '\n    bundle  ' + ref.bundleSha256,checks);
    }
    const d = element('details','',checks);
    element('summary',t('export') + '  ' + m.version,d);
    element('code',JSON.stringify({route:m,contract:DATA.contract},null,2),d);
  }
}

function localize() {
  document.documentElement.lang = lang ? 'zh' : 'en';
  $('lang').textContent = lang ? 'EN' : '中文';
  document.querySelectorAll('[data-i]').forEach(x=> x.textContent=t(x.dataset.i));
  for (const id of Object.keys(coords)) $('m-'+id).textContent=t(id);
  $('gate-text').textContent = t('oneway');
  $('punch-text').textContent = t('point');
  $('route-desc').textContent = t('graphdesc');
  $('saves').replaceChildren(...DATA.cases.map((c,i) => new Option(fmt(i+1) + '  ' + title(c.state),i)));
  $('saves').value = active;
  draw();
  evidence();
}
for (const b of document.querySelectorAll('[data-mode]')) b.onclick = () => load(active,b.dataset.mode);
$('saves').onchange = e => load(Number(e.target.value), mode);
$('restart').onclick = () => load(active,mode);
$('lang').onclick = () => {lang = 1-lang; localize();};
$('evidence').onclick = () => { $('proof').open = true; $('proof').scrollIntoView({block:'start'}); $('proof').querySelector('summary').focus(); };
localize();
