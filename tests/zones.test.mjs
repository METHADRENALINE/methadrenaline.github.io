import test from 'node:test';
import assert from 'node:assert/strict';
import { clock } from '../src/lib/model.ts';
import { ui } from '../src/lib/interface.ts';
import { setLanguage } from '../src/lib/i18n.ts';
import {
  zoneList,
  zoneAccess,
  toggleZone,
  deconStatus,
  autoWarheadRemaining,
} from '../src/lib/zones.ts';

const [light, heavy, entrance, surface] = zoneList;

test('Auto Warhead counts from round start regardless of decontamination', () => {
  const frame = {
    autoWarheadAt: 1200,
    elapsed: 0,
    decontamination: 'active',
    warhead: 'idle',
  };
  assert.equal(clock(autoWarheadRemaining(frame)), '20:00');
  frame.elapsed = 70.7;
  assert.equal(clock(autoWarheadRemaining(frame)), '18:50');
  frame.decontamination = 'complete';
  frame.elapsed = 1140;
  assert.equal(autoWarheadRemaining(frame), 60);
  frame.elapsed = 1199.9;
  assert.equal(autoWarheadRemaining(frame), 1);
  frame.elapsed = 1200;
  assert.equal(autoWarheadRemaining(frame), 0);
  frame.elapsed = 1250;
  assert.equal(autoWarheadRemaining(frame), 0);
});

test('A manual start or cancellation keeps the server deadline until detonation', () => {
  const frame = { autoWarheadAt: 900, elapsed: 150, warhead: 'active' };
  assert.equal(autoWarheadRemaining(frame), 750);
  frame.warhead = 'armed';
  frame.elapsed = 170;
  assert.equal(autoWarheadRemaining(frame), 730);
  assert.equal(autoWarheadRemaining({ ...frame, detonatedAt: 170 }), null);
  frame.warhead = 'detonated';
  assert.equal(autoWarheadRemaining(frame), null);
});

test('Missing or disabled timers never show a made up countdown', () => {
  assert.equal(autoWarheadRemaining({ autoWarheadAt: 1200 }), null);
  for (const autoWarheadAt of [undefined, null, 0, -1])
    assert.equal(autoWarheadRemaining({ autoWarheadAt, elapsed: 5 }), null);
});

test('Switching languages preserves the Auto Warhead countdown', (t) => {
  t.after(() => setLanguage('en'));
  const frame = { autoWarheadAt: 1200, elapsed: 1130 };
  for (const locale of ['en', 'uk', 'ru']) {
    setLanguage(locale);
    assert.equal(
      ui('autoWarhead'),
      locale === 'en' ? 'Auto Warhead' : 'Автозапуск',
    );
    assert.equal(clock(autoWarheadRemaining(frame)), '01:10');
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
