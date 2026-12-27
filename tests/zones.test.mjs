import test from 'node:test';
import assert from 'node:assert/strict';
import { setLanguage } from '../src/lib/i18n.ts';
import {
  zoneList,
  zoneAccess,
  toggleZone,
  deconStatus,
  deadmanStatus,
} from '../src/lib/zones.ts';

const [light, heavy, entrance, surface] = zoneList;

test('Dead Man’s Switch follows the server through pauses and reinforcements', () => {
  const frame = {
    elapsed: 1150,
    warhead: 'active',
    deadman: 'paused',
    deadmanRemaining: 1200,
  };
  assert.equal(deadmanStatus(frame), '20:00');
  frame.deadman = 'countdown';
  frame.deadmanRemaining = 59.1;
  assert.equal(deadmanStatus(frame), '01:00');
  frame.deadmanRemaining = 210;
  assert.equal(deadmanStatus(frame), '03:30');
  frame.deadmanRemaining = -0.5;
  assert.equal(deadmanStatus(frame), '00:00');
  assert.equal(deadmanStatus({ deadman: 'triggered' }), 'Triggered');
  assert.equal(deadmanStatus({ deadman: 'complete' }), 'Complete');
  assert.equal(deadmanStatus({ deadman: 'disabled' }), 'Disabled');
  assert.equal(deadmanStatus({ warhead: 'active' }), 'Unknown');
  assert.equal(deadmanStatus({ deadman: 'countdown' }), 'Unknown');
});

test('Dead Man’s Switch keeps the timer when switching languages', (t) => {
  t.after(() => setLanguage('en'));
  for (const [locale, label] of [
    ['uk', 'Спрацювала'],
    ['ru', 'Сработала'],
  ]) {
    setLanguage(locale);
    assert.equal(deadmanStatus({ deadman: 'triggered' }), label);
    assert.equal(
      deadmanStatus({ deadman: 'paused', deadmanRemaining: 70 }),
      '01:10',
    );
  }
});

test('A warning alone never removes a zone', () => {
  const frame = {
    elapsed: 650,
    decontamination: 'active',
    decontaminationRemaining: 3.2,
    warhead: 'active',
  };
  assert.equal(deconStatus(frame), '00:04');
  assert.deepEqual(Object.values(zoneAccess(frame)), Array(4).fill('open'));
  assert.equal(deconStatus({ decontamination: 'disabled' }), 'Disabled');
  assert.equal(deconStatus({ decontamination: 'complete' }), 'Complete');
});

test('Decontamination keeps Light closed until a new round', () => {
  const first = { decontaminatedAt: 840 };
  const states = zoneAccess({ ...first, elapsed: 840 });
  assert.deepEqual(Object.values(states), ['closed', 'open', 'open', 'open']);
  assert.deepEqual(zoneAccess({ ...first, elapsed: 900 }), states);
  assert.deepEqual(zoneAccess({ ...first, elapsed: 3600 }), states);
  assert.deepEqual(zoneAccess({ decontamination: 'complete' }), states);
  assert.deepEqual(
    zoneAccess({ elapsed: 950, decontaminatedAt: null }, states),
    states,
  );
  assert.deepEqual(
    Object.values(zoneAccess({ elapsed: 2 })),
    Array(4).fill('open'),
  );
});

test('An early blast marks all underground zones and never affects Surface', () => {
  const frame = { decontaminatedAt: null, detonatedAt: 0 };
  const states = zoneAccess({ ...frame, elapsed: 59 });
  assert.deepEqual(Object.values(states), [
    'closed',
    'closed',
    'closed',
    'open',
  ]);
  assert.deepEqual(zoneAccess({ ...frame, elapsed: 3600 }), states);
  assert.deepEqual(zoneAccess({ warhead: 'detonated' }), states);
  assert.deepEqual(zoneAccess({ state: 'ended' }, states), states);
  assert.deepEqual(
    zoneAccess({ detonatedAt: 870 }, zoneAccess({ decontaminatedAt: 840 })),
    states,
  );
  assert.equal(states[surface], 'open');
});

test('Zone selection accepts combinations and never leaves an empty map', () => {
  const one = toggleZone(zoneList, heavy);
  const pair = toggleZone(one, light);
  assert.deepEqual(one, [heavy]);
  assert.deepEqual(pair, [light, heavy]);
  assert.deepEqual(toggleZone(pair, entrance), [light, heavy, entrance]);
  assert.deepEqual(toggleZone(pair, heavy), [light]);
  assert.deepEqual(toggleZone(pair, 'all'), zoneList);
  assert.deepEqual(toggleZone(one, heavy), zoneList);
  for (const zone of zoneList)
    assert.deepEqual(toggleZone(zoneList, zone), [zone]);
});

test('Decontamination status follows the language without changing countdowns', (t) => {
  t.after(() => setLanguage('en'));
  setLanguage('uk');
  assert.equal(deconStatus({ decontamination: 'disabled' }), 'Вимкнено');
  assert.equal(
    deconStatus({ decontamination: 'active', decontaminationRemaining: 3.2 }),
    '00:04',
  );
  setLanguage('ru');
  assert.equal(deconStatus({ decontamination: 'disabled' }), 'Отключено');
  assert.equal(
    deconStatus({ decontamination: 'active', decontaminationRemaining: 3.2 }),
    '00:04',
  );
});
