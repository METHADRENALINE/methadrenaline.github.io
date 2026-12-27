import test from 'node:test';
import assert from 'node:assert/strict';
import {
  categories,
  categoryLabel,
  describe,
  matches,
  subjectPrefix,
} from '../src/lib/journal.ts';
import { setLanguage, unitName } from '../src/lib/i18n.ts';
import { equipment, shortZone } from '../src/lib/model.ts';

test.afterEach(() => setLanguage('en'));

test('a participant can be the attacker, victim or member of a wave', () => {
  const kill = { type: 'kill', actor: 7, target: 13 };
  assert.ok(matches(kill, 'Combat', 7));
  assert.ok(matches(kill, 'All', 13));
  assert.ok(!matches(kill, 'Items', 7));
  assert.ok(!matches(kill, 'All', 42));
  assert.ok(
    matches({ type: 'wave', data: { units: [3, 42] } }, 'Facility', 42),
  );
  assert.ok(
    !matches({ type: 'wave', data: { units: [3, 42] } }, 'Facility', 7),
  );
});

test('each event has one category and an English description', () => {
  const sample = {
    name: 'Gate A',
    state: 'started',
    action: 'Studying the map',
    from: 'LightContainment',
    to: 'HeavyContainment',
    item: 'GunCOM15',
    count: 3,
    stage: 'Incubating',
    remaining: 30,
  };
  for (const type of 'hit kill death trigger rage revive spawn zone elevator attempt escape pocket pocketEscape pickup modify refine perk wave generator decon warhead access chaos spot pursuit panic retreat avoid096 goal restrain release bracelet virus'.split(
    ' ',
  )) {
    const item = { type, actor: 8, data: sample };
    assert.equal(
      categories.filter((c) => c !== 'All' && matches(item, c)).length,
      1,
      type,
    );
    const { action, details } = describe(item);
    assert.doesNotMatch(
      [action, ...details].join(' '),
      /undefined|null|Activity|NaN/,
      type,
    );
  }
});

test('a plan is distinct from a completed upgrade and perk progress is separated', () => {
  assert.match(
    describe({ type: 'goal', data: { action: 'Upgrading a card in SCP 914' } })
      .action,
    /plans to upgrade/,
  );
  assert.deepEqual(
    describe({ type: 'perk', data: { name: 'Pursuit · 1/3' } }),
    { action: 'gained Pursuit', details: ['Level 1/3'] },
  );
});

test('combat reports actual hits, distance and health, preserving zero values', () => {
  const data = {
    weapon: 'GunE11SR',
    damage: 113,
    hits: 3,
    headshot: true,
    friendly: true,
    distance: 0,
    hp: 0,
    streak: 3,
  };
  assert.deepEqual(describe({ type: 'kill', data }).details, [
    'E11 SR',
    'Headshot',
    'Friendly fire',
    '113 damage',
    '3 hits',
    '0 m',
    '0 HP left',
    '3 kill streak',
  ]);
  assert.deepEqual(
    describe({
      type: 'death',
      data: { damage: 0, hits: 0, weapon: 'Tesla gate', hp: null },
    }).details,
    ['Tesla gate'],
  );
  assert.deepEqual(
    describe({ type: 'hit', data: { hp: 30, hits: 1, damage: 12 } }).details,
    ['12 damage'],
  );
});

test('operator actions, automatic events and legacy snapshots remain distinct', () => {
  assert.equal(
    describe({ type: 'warhead', role: 'active' }).action,
    'Alpha Warhead countdown started',
  );
  assert.match(
    describe({ type: 'warhead', actor: 11, data: { state: 'cancelled' } })
      .action,
    /^cancelled /,
  );
  assert.match(
    describe({ type: 'decon', data: { state: 'warning', remaining: 58 } })
      .action,
    /00:58/,
  );
  const item = {
    type: 'refine',
    actor: 3,
    data: {
      item: 'KeycardScientist',
      result: 'KeycardResearchCoordinator',
      setting: 'VeryFine',
    },
  };
  assert.deepEqual(describe(item), {
    action: 'converted Scientist keycard into Research Supervisor keycard',
    details: ['SCP 914', 'Very Fine'],
  });
  assert.equal(
    describe({
      ...item,
      actor: 0,
      data: { item: 'KeycardScientist', result: null },
    }).action,
    'SCP 914 processed Scientist keycard',
  );
});

test('switching languages preserves event keys and participant filters', () => {
  const perk = { type: 'perk', actor: 2, data: { name: 'Pursuit · 1/3' } };
  const goal = { type: 'goal', actor: 2, data: { action: 'Studying the map' } };
  assert.equal(categoryLabel('Items', 'uk'), 'Предмети');
  assert.equal(categoryLabel('Items'), 'Items');
  for (const [locale, label, action, level, activity] of [
    ['uk', 'Предмети', 'отримав перк «Погоня»', 'Рівень 1/3', 'вивчає мапу'],
    ['ru', 'Предметы', 'получил перк «Погоня»', 'Уровень 1/3', 'изучает карту'],
    ['en', 'Items', 'gained Pursuit', 'Level 1/3', 'is studying the map'],
  ]) {
    setLanguage(locale);
    assert.equal(categoryLabel('Items'), label);
    assert.ok(matches(perk, 'Items', 2));
    assert.deepEqual(describe(perk), { action, details: [level] });
    assert.equal(describe(goal).action, activity);
  }
});

test('combat and reinforcement counts use the correct forms in each language', () => {
  const item = {
    type: 'kill',
    data: { hits: 22, streak: 11, hp: 0, distance: 0 },
  };
  const wave = (count) =>
    describe({ type: 'wave', data: { team: 'Chaos', count } }).details[0];
  setLanguage('uk');
  assert.deepEqual(describe(item).details, [
    '22 влучання',
    '0 м',
    'Залишилося 0 ОЗ',
    '11 вбивств поспіль',
  ]);
  assert.deepEqual([1, 3, 5, 11, 21].map(wave), [
    '1 бот',
    '3 боти',
    '5 ботів',
    '11 ботів',
    '21 бот',
  ]);
  setLanguage('ru');
  assert.deepEqual(describe(item).details, [
    '22 попадания',
    '0 м',
    'Осталось 0 ОЗ',
    '11 убийств подряд',
  ]);
  assert.deepEqual([1, 3, 5, 11, 21].map(wave), [
    '1 бот',
    '3 бота',
    '5 ботов',
    '11 ботов',
    '21 бот',
  ]);
});

test('translated incidents preserve the names of actors and targets', () => {
  const active = { type: 'virus', data: { stage: 'Active' } };
  const subject = (item) =>
    subjectPrefix(item) + unitName(3) + ' ' + describe(item).action;
  setLanguage('uk');
  assert.equal(
    subject(active),
    'У [NPC] Unit 03 з’явилися симптоми вірусу Шелі',
  );
  assert.equal(
    subject({ type: 'hit' }) + ' ' + unitName(6),
    '[NPC] Unit 03 влучив у [NPC] Unit 06',
  );
  setLanguage('ru');
  assert.equal(subject({ type: 'release' }), 'С [NPC] Unit 03 сняли наручники');
  assert.equal(
    subject({ type: 'pursuit' }) + ' ' + unitName(6),
    '[NPC] Unit 03 начал преследовать [NPC] Unit 06',
  );
  setLanguage('en');
  assert.equal(
    subject(active),
    '[NPC] Unit 03 developed Shelley virus symptoms',
  );
});

test('facility messages translate wire values and distinguish manual and automatic actions', () => {
  const action = (type, data, actor = 0) =>
    describe({ type, data, actor }).action;
  setLanguage('uk');
  assert.equal(
    action('access', { name: 'the SCP 330 chamber' }),
    'відчинив камеру SCP 330',
  );
  assert.equal(
    action('access', { name: 'the LCZ armory' }),
    'відчинив арсенал ' + shortZone.LightContainment,
  );
  assert.equal(
    action('elevator', { action: 'called', name: 'Gate A' }),
    'викликав ліфт біля воріт A',
  );
  assert.equal(
    action('warhead', { state: 'active' }, 2),
    'запустив відлік до вибуху боєголовки «Альфа»',
  );
  assert.equal(
    action('warhead', { state: 'active' }),
    'Почався відлік до вибуху боєголовки «Альфа»',
  );
  setLanguage('ru');
  assert.equal(
    action('generator', { state: 'online' }, 7),
    'подключил генератор к сети',
  );
  assert.equal(action('generator', { state: 'online' }), 'Генератор в сети');
  assert.equal(
    action('zone', { from: 'HeavyContainment', to: 'Entrance' }),
    'сменил зону · Тяжёлая → Входная',
  );
  const refine = describe({
    type: 'refine',
    actor: 7,
    data: {
      item: 'KeycardScientist',
      result: 'KeycardResearchCoordinator',
      setting: 'VeryFine',
    },
  });
  assert.equal(
    refine.action,
    'превратил «' +
      equipment('KeycardScientist') +
      '» в «' +
      equipment('KeycardResearchCoordinator') +
      '»',
  );
  assert.deepEqual(refine.details, ['SCP 914', 'Очень тонко']);
});
