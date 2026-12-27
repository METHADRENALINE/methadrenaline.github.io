import test from 'node:test';
import assert from 'node:assert/strict';
import { setLanguage } from '../src/lib/i18n.ts';
import {
  zoneList,
  zoneAccess,
  toggleZone,
  deconStatus,
} from '../src/lib/zones.ts';

const [light, heavy, entrance, surface] = zoneList;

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
