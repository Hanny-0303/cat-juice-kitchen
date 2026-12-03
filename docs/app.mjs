import {FRUITS, createRound, judge, fillFraction} from './core.mjs';
import {cat} from './cat.mjs';
import {makeSound} from './sound.mjs';

const $ = id => document.getElementById(id);
const fruitById = Object.fromEntries(FRUITS.map(fruit => [fruit.id, fruit]));
const svgFruit = id => `<svg viewBox="0 0 80 80" aria-hidden="true"><use href="#${id}"/></svg>`;
const shapes = [[98,79],[123,65],[94,94],[88,114],[135,59],[73,112]];
const colors = {exact:'#38945e',close:'#bd850b',miss:'#d84e56'};
const dialogue = {
  opening: ['欢迎光临喵，今天第一杯交给你。','围裙给你，配方我先藏好。','杯子给你摆好了，轮到你点单。','我负责喝，你负责榨，分工很合理喵。','今天的目标就藏在这个杯子里。','桌子擦干净啦，可以开工了。'],
  blind: ['这杯配方保密，连我的尾巴也不会告诉你。','看杯子吧，我的表情不算线索。','我把配方收起来了，今天听你的直觉。','这一杯没小抄，只有两只杯子。'],
  peek: ['嘘，我的尾巴只能挪开一点。','我数到三，就把篮子收走喵。','就这一眼，我转过头了。','看到多少算多少，我没给你开小灶哦。','有东西从篮子里探头，是你的机会。'],
  press: ['这颗还挺争气喵。','滴答，听见了吗？','这下压得漂亮。','我已经闻到果香了。','小心，我眼睛都看直了。','榨汁这活儿，你已经挺熟练了。'],
  exact: ['一滴不差？今天你当店长。','等一下，我要把这杯摆到橱窗里。','刚刚好！我连量杯都省了。','这一杯，我给两只爪子鼓掌。','完美！我现在怀疑你会读猫心。'],
  closeHigh: ['多了一小口，算我赚到。','略多一点，这杯我收下啦。','手一抖多了几滴？刚好够我偷喝。'],
  closeLow: ['差一点点，还是好喝。','少了一小口，依然过关喵。','就差几滴，我给你留个好评。'],
  high: ['太多啦，你要请整条街的猫喝吗？','这杯很大方，我的杯子没那么大方。','果汁有点过头啦，下一杯少一点。','我喝两口才能把杯子端走喵。'],
  low: ['太少啦，我还没喝怎么就见底了？','再多一点，杯子都快打哈欠了。','这杯只够我舔舔胡子。','再挑战一次？我给你留着这道题。'],
  rotten: ['恭喜你选到烂水果！奖品是洗杯子。','恭喜你选到烂水果！这杯我就不试喝啦。','恭喜你选到烂水果！先把杯子放下喵。','恭喜你选到烂水果！我的鼻子比眼睛先认出来了。','恭喜你选到烂水果！今天的隐藏惊喜就是它。'],
  retry: ['还是刚才那杯，再试一次喵。','我给你留着同一道题。','好啦，杯子洗过了，重新挑吧。','参考杯还在那里，这次换个搭配。']
};
const bags = new Map();
const lastSaid = new Map();
function say(group) {
  let bag = bags.get(group);
  if (!bag?.length) {
    bag = [...dialogue[group]];
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    if (bag.at(-1) === lastSaid.get(group)) [bag[0], bag[bag.length - 1]] = [bag.at(-1), bag[0]];
    bags.set(group, bag);
  }
  const line = bag.pop();
  lastSaid.set(group, line);
  $('speech').textContent = line;
}

const storage = {
  get(key) { try { return localStorage.getItem('juice-v2-' + key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem('juice-v2-' + key, value); } catch {} }
};
const sound = makeSound(storage.get, storage.set);
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

let round;
let selected = [];
let phase = 'picking';
let volume = 0;
let peekUsed = false;
let isPeeking = false;
let busy = false;
let result = null;
let outcomeTimer;
let roundTag = 0;
let started = false;
const mapPageSize = 12;
let mapPage = 0;
let pickTipSeen = storage.get('picked') === 'yes';
let pressTipSeen = storage.get('pressed') === 'yes';
const savedLevel = Number.parseInt(storage.get('level'), 10);
const firstLevel = savedLevel > 0 ? savedLevel : 1;

const selectionCount = () => selected.filter(item => item.pressed).length;
function prepareRound(level, retry = false) {
  roundTag++;
  if (!retry) round = createRound(level);
  selected = [];
  phase = 'picking';
  volume = 0;
  peekUsed = false;
  isPeeking = false;
  busy = false;
  result = null;
  clearTimeout(outcomeTimer);
  $('outcomePop').hidden = true;
  $('juicePop').className = 'juice-pop';
  $('live').textContent = '';
  storage.set('level', round.level);
  say(retry ? 'retry' : round.level >= 7 ? 'blind' : 'opening');
  buildScene();
  render();
}

const bottom = 290, top = 161, glassHeight = bottom - top;
const leftCup = 161, rightCup = 427;
function glass(x, id) {
  const [tw,bw] = shapes[round.shape];
  const l = x-tw/2, r = x+tw/2, bl = x-bw/2, br = x+bw/2;
  const path = `M${l} ${top}L${bl} ${bottom-5}Q${x} ${bottom+5} ${br} ${bottom-5}L${r} ${top}Z`;
  const ticks = [.25,.5,.75].map(fraction => {
    const y = bottom-glassHeight*fraction;
    const edge = br+(r-br)*fraction;
    return `M${edge-13} ${y}h8`;
  }).join('');
  return `<g><ellipse cx="${x}" cy="295" rx="${tw*.63}" ry="9" fill="#285c4a" opacity=".12"/>
    <clipPath id="glass-${id}"><path d="${path}"/></clipPath>
    <path d="${path}" fill="#fdfdf1" fill-opacity=".76"/>
    <g clip-path="url(#glass-${id})">
      <g class="liquid ${id}" id="liquid-${id}">
        <rect x="${x-90}" y="0" width="180" height="150" fill="currentColor"/>
        <path d="M${x-85} 2q48 -9 87 0t82 0" stroke="#fff6bc" stroke-width="4" fill="none" opacity=".8"/>
        <circle cx="${x+15}" cy="21" r="4" fill="#fff7c8" opacity=".5"/>
        <circle cx="${x-13}" cy="34" r="3" fill="#fff7c8" opacity=".45"/>
      </g>
    </g>
    <path d="${path}" fill="none" stroke="#548276" stroke-width="2.5"/>
    <path d="M${l+10} ${top+15}L${bl+11} ${bottom-19}" stroke="#fffef5" opacity=".72" stroke-width="4" stroke-linecap="round"/>
    <path d="${ticks}" stroke="#4c7c71" opacity=".68" stroke-width="1.7"/>
    <path d="M${l-2} ${top}Q${x} ${top-7} ${r+2} ${top}" fill="none" stroke="#548276" stroke-width="3" stroke-linecap="round"/>
  </g>`;
}
function levelY(amount) {
  const [tw,bw] = shapes[round.shape];
  return bottom - glassHeight * fillFraction(amount / round.capacity, bw, tw);
}
function paintVolume(id, amount) {
  const liquid = $('liquid-' + id);
  liquid.style.transform = `translateY(${amount > 0 ? levelY(amount) : bottom + 10}px)`;
  liquid.style.opacity = amount > 0 ? '1' : '0';
}
function buildScene() {
  $('scene').innerHTML = `<svg viewBox="0 0 580 310" role="img" aria-label="左边是猫咪的参考杯，右边是夹钳下方的玩家杯，两只杯底对齐。">
  <defs>
    <pattern id="tiles" width="41.4" height="42" patternUnits="userSpaceOnUse"><path d="M41.4 0H0V42" fill="none" stroke="#b2d8c9" stroke-width="1.25"/></pattern>
    <linearGradient id="wall" x2="0" y2="1"><stop stop-color="#e4f4e8"/><stop offset="1" stop-color="#cce9db"/></linearGradient>
  </defs>
  <rect width="580" height="310" fill="url(#wall)"/><rect width="580" height="294" fill="url(#tiles)"/>
  <path d="M21 44h78M21 49h78" stroke="#87b2a0" stroke-width="4" stroke-linecap="round"/>
  <path d="M38 43V25h21v18" fill="#f1c785"/><path d="M47 25q-15-9-4-21q13 7 5 20M48 23Q59 5 68 13q-1 10-20 10" fill="#73a78b"/>
  <circle cx="337" cy="76" r="4" fill="#8abbaa"/><path d="M327 101h12m-6 -6v12" stroke="#8abbaa" stroke-width="2" stroke-linecap="round"/>
  <g class="cat" transform="translate(-31 -70) scale(1.13)">${cat}</g>
  <g id="clue"></g>
  <rect y="289" width="580" height="21" fill="#dfb77f"/><rect y="289" width="580" height="4" fill="#9e7553" opacity=".45"/>
  ${glass(leftCup,'reference')}${glass(rightCup,'player')}
  <g id="pressMachine">
    <g id="lowerJaw">
      <path d="M395 117q31 13 62 0l-8 17q-8 12-23 13q-15-1-23-13z" fill="#548a82" stroke="#2d665f" stroke-width="3"/>
      <ellipse cx="426" cy="117" rx="30" ry="8" fill="#c3e1d8" stroke="#326d62" stroke-width="3"/>
      <path d="M457 118l102 12q8 3 5 11q-2 6-10 5l-102-18" fill="#6aa096" stroke="#2d665f" stroke-width="3"/>
      <path d="M409 134q8 7 18 7" fill="none" stroke="#94c0b3" stroke-width="2" stroke-linecap="round"/>
    </g>
    <g id="fruitSeat"></g>
    <g id="upperJaw">
      <path d="M393 116q2-17 13-22q20-8 48 4l10 16q-31 12-71 2z" fill="#a0c5bb" stroke="#2d665f" stroke-width="3"/>
      <ellipse cx="426" cy="116" rx="33" ry="9" fill="#76a99d" stroke="#2d665f" stroke-width="3"/>
      <path d="M453 101l67-10q9 0 10 8q0 7-8 9l-64 7" fill="#83b0a4" stroke="#2d665f" stroke-width="3"/>
      <path d="M410 102q18-5 34 1" fill="none" stroke="#daeee4" stroke-width="3" stroke-linecap="round"/>
    </g>
    <circle cx="393" cy="119" r="7" fill="#d0e6df" stroke="#326d62" stroke-width="3"/>
    <g id="paw">
      <path d="M640 51Q581 59 562 69L536 80Q523 79 514 84Q505 88 505 96Q505 102 512 103Q509 111 517 113Q523 114 527 110Q530 117 537 114Q545 112 548 102Q568 98 587 96L640 92Z" fill="#f1d0a9" stroke="#ba906a" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M513 102q1-7 7-9m7 17q0-8 6-12m26-25 7 10m5-14 7 10" fill="none" stroke="#c79870" stroke-width="2.5" stroke-linecap="round"/>
      <ellipse cx="516" cy="101" rx="2.6" ry="3.7" transform="rotate(30 516 101)" fill="#d5918b"/><ellipse cx="527" cy="106" rx="2.5" ry="3.6" transform="rotate(25 527 106)" fill="#d5918b"/>
      <path d="M506 97q1-8 8-10" fill="none" stroke="#ffead0" stroke-width="2.2" stroke-linecap="round"/>
    </g>
    <path id="drips" d="M426 145q8 10 0 18q-7-8 0-18m5 16q5 7 0 13q-5-6 0-13" fill="#e7a72d"/>
    <circle id="fruitLanding" cx="426" cy="106" r="1" fill="transparent"/>
  </g>
  <g id="comparison"></g></svg>`;
  paintVolume('reference', round.target);
  paintVolume('player', 0);
}

function paintMood() {
  $('scene').dataset.mood = result ? (result.passed ? 'win' : result.kind) : busy ? 'press' : isPeeking ? 'peek' : 'calm';
}
function paintLevelMap() {
  const endPage = Math.floor((round.level + 2) / mapPageSize);
  const first = mapPage * mapPageSize + 1;
  const lock = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="4.5" y="9" width="11" height="8" rx="2"/><path d="M7 9V6a3 3 0 1 1 6 0v3"/></svg>';
  $('mapProgress').textContent = `当前在第 ${round.level} 关`;
  $('mapTiles').innerHTML = Array.from({length:mapPageSize}, (_, i) => {
    const level = first + i;
    const current = level === round.level;
    const cleared = level < round.level || (current && result?.passed);
    const state = current ? 'current' : cleared ? 'cleared' : 'locked';
    const label = current ? (cleared ? '当前关 · 已通关' : '当前关') : cleared ? '已通关' : '未解锁';
    const icon = cleared ? '✓' : current ? '◆' : lock;
    return `<li class="map-tile" data-state="${state}"${current ? ' aria-current="step"' : ''}>
      <span class="map-icon" aria-hidden="true">${icon}</span><strong>第 ${level} 关</strong><span class="map-state">${label}</span>
    </li>`;
  }).join('');
  $('mapPager').hidden = endPage === 0;
  $('mapRange').textContent = `第 ${first}–${first + mapPageSize - 1} 关`;
  $('mapBack').disabled = mapPage === 0;
  $('mapNext').disabled = mapPage === endPage;
}

function render() {
  paintMood();
  const canPick = phase === 'picking';
  const canPress = phase === 'pressing';
  $('levelNumber').textContent = `第 ${round.level} 关`;
  $('level').setAttribute('aria-label', `打开关卡图，当前第 ${round.level} 关`);
  for (const fruit of $('fruitGrid').children) fruit.disabled = !canPick;
  if ($('levelMap').open) paintLevelMap();
  $('peek').hidden = !started || !canPick || round.level >= 7 || peekUsed;
  $('trayTitle').textContent = canPick ? '待榨水果' : canPress ? '逐颗榨汁' : '本杯搭配';
  $('counter').textContent = canPick ? `${selected.length} / ${round.limit}` : `已榨 ${selectionCount()} / ${selected.length}`;
  const action = $('action');
  action.hidden = canPress;
  action.disabled = canPick && !selected.length;
  action.textContent = canPick
    ? selected.length ? `开始榨这 ${selected.length} 颗` : '开始榨汁'
    : result?.passed ? '下一关' : '重试本关';
  $('tip').hidden = !(round.level === 1 && ((canPick && !pickTipSeen) || (canPress && !pressTipSeen)));
  $('tip').textContent = canPick ? `最多选 ${round.limit} 颗，可以留空，选中不能换。` : '点一颗槽里的水果开始榨汁。';
  $('slots').innerHTML = Array.from({length:round.limit},(_, i) => {
    const f = selected[i];
    const status = !f ? 'empty' : f.rottenPressed ? 'bad' : f.pressed ? 'done' : f.flying ? 'flying' : 'filled';
    const shake = canPress && !busy && i === selected.findIndex(item => !item.pressed) ? ' prompt' : '';
    const label = f ? fruitById[f.id].name : '';
    const name = f ? f.rottenPressed ? '已榨坏果：' + label : f.pressed ? '已榨：' + label : canPress ? '榨第 ' + (i+1) + ' 颗：' + label : '已选：' + label : '空槽位 ' + (i+1);
    return `<button class="slot ${status}${shake}" data-slot="${i}" aria-label="${name}" ${canPress && f && !f.pressed && !busy ? '' : 'disabled'}>
      ${f ? svgFruit(f.id) : '<span aria-hidden="true">＋</span>'}
      ${f?.rottenPressed ? '<b>坏果</b>' : f?.pressed ? '<b>已榨</b>' : ''}
    </button>`;
  }).join('');
  document.querySelector('.stage').dataset.result = result?.kind || '';
}

function pick(id, button) {
  if (phase !== 'picking' || !started) return;
  if (selected.length >= round.limit) {
    const tray = $('slots');
    tray.classList.remove('shake');
    void tray.offsetWidth;
    tray.classList.add('shake');
    $('live').textContent = '槽位已满';
    return;
  }
  selected.push({id, rotten:Math.random() < (round.level === 1 ? .025 : .045), pressed:false});
  render();
  if (!reduceMotion.matches) button.animate([{transform:'scale(.94)'},{transform:'scale(1)'}], 190);
  sound.play('pick');
}

async function peek() {
  if (phase !== 'picking' || peekUsed || round.level >= 7) return;
  const tag = roundTag;
  peekUsed = isPeeking = true;
  const count = round.level <= 3 ? 2 : 1;
  $('clue').innerHTML = `<g transform="translate(101 0)"><g class="peek-basket"><clipPath id="peekOpening"><rect x="103" y="82" width="114" height="33" rx="6"/></clipPath>
    <g clip-path="url(#peekOpening)">${round.recipe.slice(0,count).map((fruit,i) => `<use href="#${fruit.id}" x="${117+i*48}" y="78" width="48" height="48"/>`).join('')}</g>
    <path d="M101 107q60-12 119 0l-12 41h-94z" fill="#e6b477" stroke="#a9754d" stroke-width="3"/>
    <path d="M109 119h105M114 132h95m-88-25 6 39m15-44 5 44m18-45v46m18-43-4 43m22-42-7 39" stroke="#b98152" stroke-width="2" fill="none"/></g></g>`;
  sound.play('peek');
  say('peek');
  render();
  $('live').textContent = '偷看到部分配方：' + round.recipe.slice(0,count).map(f => fruitById[f.id].name).join('、');
  await pause(2350);
  if (tag === roundTag && isPeeking) {
    $('clue').innerHTML = '';
    isPeeking = false;
    paintMood();
  }
}

async function flyFruit(id, from) {
  const box = $('fruitLanding').getBoundingClientRect();
  const x = from.left + from.width / 2;
  const y = from.top + from.height / 2;
  const dx = box.left + box.width / 2 - x;
  const dy = box.top + box.height / 2 - y;
  const scale = Math.min(.63, box.width * 22 / from.width);
  const flying = document.createElement('div');
  flying.className = 'fruit-flight';
  flying.innerHTML = svgFruit(id);
  Object.assign(flying.style, {width:from.width+'px',height:from.height+'px',left:from.left+'px',top:from.top+'px'});
  document.body.append(flying);
  try {
    if (!reduceMotion.matches) await flying.animate([
      {transform:'translate(0,0) scale(1)'},
      {transform:`translate(${dx*.48}px,${dy*.60-28}px) rotate(-13deg) scale(.78)`,offset:.5},
      {transform:`translate(${dx}px,${dy}px) scale(${scale})`}
    ],{duration:490,easing:'ease-in-out',fill:'forwards'}).finished;
    $('fruitSeat').innerHTML = `<use href="#${id}" x="413" y="93" width="26" height="26"/>`;
  } finally { flying.remove(); }
}

function announceYield(fruit) {
  const pop = $('juicePop');
  pop.textContent = `＋${fruit.yield} mL`;
  pop.className = 'juice-pop';
  void pop.offsetWidth;
  pop.classList.add('show');
  $('live').textContent = `${fruit.name}出汁 ${fruit.yield} 毫升，已榨 ${selectionCount()} 颗。`;
}
function showOutcome(outcome) {
  const cards = {
    rotten: ['🤢','恭喜你选到烂水果！','这杯不能喝 · 本关失败'],
    exact: ['✦','刚刚好！','一滴不差 · 过关'],
    close: ['✓','差一点，也过关！',outcome.delta > 0 ? '略多一点' : '略少一点'],
    miss: ['×',outcome.delta > 0 ? '太多了' : '太少了','本关失败']
  };
  const [icon, title, note] = cards[outcome.kind];
  const pop = $('outcomePop');
  pop.dataset.kind = outcome.kind;
  $('outcomeIcon').textContent = icon;
  $('outcomeTitle').textContent = title;
  $('outcomeNote').textContent = note;
  $('live').textContent = `${title} ${note}`;
  pop.hidden = false;
  sound.play(outcome.kind);
  outcomeTimer = setTimeout(() => { pop.hidden = true; }, 1950);
}
function finish(outcome) {
  result = outcome;
  phase = 'result';
  busy = false;
  if (outcome.kind === 'rotten') {
    $('liquid-player').classList.add('spoiled');
    say('rotten');
  } else {
    const y = levelY(round.target);
    const color = colors[outcome.kind];
    const label = outcome.kind === 'exact' ? '刚刚好！' : outcome.kind === 'close'
      ? outcome.delta > 0 ? '略多 · 过关' : '略少 · 过关' : outcome.delta > 0 ? '太多了' : '太少了';
    $('comparison').innerHTML = `<path d="M88 ${y}H499" fill="none" stroke="${color}" stroke-width="3" stroke-dasharray="7 5"/>
      <rect x="239" y="${y-15}" width="110" height="30" rx="15" fill="#fffdf4" stroke="${color}" stroke-width="1.5"/>
      <text x="294" y="${y+5}" fill="${color}" font-size="15" text-anchor="middle" font-weight="700">${label}</text>`;
    const group = outcome.kind === 'exact' ? 'exact' : outcome.kind === 'close'
      ? outcome.delta > 0 ? 'closeHigh' : 'closeLow' : outcome.delta > 0 ? 'high' : 'low';
    say(group);
  }
  render();
  showOutcome(outcome);
  $('action').focus({preventScroll:true});
}

async function press(index, button) {
  const item = selected[index];
  if (phase !== 'pressing' || busy || !item || item.pressed) return;
  const origin = button.querySelector('svg').getBoundingClientRect();
  const machine = $('pressMachine');
  const keyboard = button.matches(':focus-visible');
  busy = item.flying = true;
  pressTipSeen = true;
  storage.set('pressed','yes');
  render();
  sound.play('fly');
  await flyFruit(item.id, origin);
  await pause(reduceMotion.matches ? 55 : 125);
  machine.classList.add('closing');
  sound.play('press');
  await pause(reduceMotion.matches ? 100 : 205);
  $('fruitSeat').innerHTML = '';
  item.pressed = true;
  item.flying = false;
  if (item.rotten) {
    item.rottenPressed = true;
    machine.classList.add('bad-press','pouring');
    volume += fruitById[item.id].yield;
    $('liquid-player').classList.add('spoiled');
    paintVolume('player', volume);
    await pause(320);
    machine.classList.remove('closing','pouring','bad-press');
    finish(judge(round,selected.filter(f => f.pressed)));
    return;
  }
  const fruit = fruitById[item.id];
  machine.classList.add('pouring');
  sound.play('drip');
  volume += fruit.yield;
  paintVolume('player', volume);
  announceYield(fruit);
  render();
  await pause(reduceMotion.matches ? 350 : 610);
  if (reduceMotion.matches) $('juicePop').classList.remove('show');
  machine.classList.remove('closing','pouring');
  busy = false;
  if (selectionCount() === selected.length) {
    finish(judge(round, selected));
  } else {
    if (selectionCount() % 2 === 1) say('press');
    render();
    if (keyboard) {
      $('slots').querySelector('button:not(:disabled)')?.focus({preventScroll:true});
    }
  }
}

$('fruitGrid').innerHTML = FRUITS.map(fruit => `<button class="fruit" data-fruit="${fruit.id}" aria-label="选择${fruit.name}">
  ${svgFruit(fruit.id)}<span>${fruit.name}</span></button>`).join('');
$('fruitGrid').addEventListener('click', event => {
  const button = event.target.closest('[data-fruit]');
  if (button) pick(button.dataset.fruit, button);
});
$('slots').addEventListener('click', event => {
  const button = event.target.closest('[data-slot]');
  if (button) void press(Number(button.dataset.slot), button);
});
$('action').addEventListener('click', () => {
  if (phase === 'result') {
    prepareRound(result.passed ? round.level + 1 : round.level, !result.passed);
    $('fruitGrid').querySelector('button').focus({preventScroll:true});
  } else if (phase === 'picking' && selected.length) {
    pickTipSeen = true;
    storage.set('picked','yes');
    if (isPeeking) { $('clue').innerHTML = ''; isPeeking = false; }
    phase = 'pressing';
    render();
    $('slots').querySelector('button:not(:disabled)')?.focus({preventScroll:true});
  }
});
$('level').addEventListener('click', () => {
  if (!started || $('levelMap').open) return;
  mapPage = Math.floor((round.level - 1) / mapPageSize);
  paintLevelMap();
  $('levelMap').showModal();
});
for (const [id, step] of [['mapBack', -1], ['mapNext', 1]]) {
  $(id).addEventListener('click', () => {
    mapPage += step;
    paintLevelMap();
    if ($(id).disabled) $(step > 0 ? 'mapBack' : 'mapNext').focus();
  });
}
$('peek').addEventListener('click', peek);
for (const key of ['music','effects']) {
  const button = $(key);
  const paint = () => button.setAttribute('aria-pressed', String(sound.settings[key]));
  paint();
  button.addEventListener('click', () => { sound.toggle(key); paint(); if (started) void sound.start(); });
}
$('start').addEventListener('click', () => {
  started = true;
  void sound.start();
  $('welcome').hidden = true;
  render();
  $('peek').hidden ? $('fruitGrid').querySelector('button').focus() : $('peek').focus();
});
prepareRound(firstLevel);
