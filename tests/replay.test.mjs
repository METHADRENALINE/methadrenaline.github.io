import test from 'node:test';
import assert from 'node:assert/strict';
import { before, Cursor, localDate, matchCards } from '../src/lib/replay.ts';
import { describe, matches } from '../src/lib/journal.ts';
import { roleColor } from '../src/lib/model.ts';

test('Replays combine local dates, teams and duration boundaries without reordering the archive', () => {
  const start = new Date(2027, 0, 1, 23, 59).getTime();
  const cards = [899, 900, 1200].map((duration, id) => ({
    id,
    duration,
    started: new Date(start + id * 60000).toISOString(),
    winner: id === 2 ? 'scp' : 'chaos',
    kills: [3, 7, 5][id],
  }));
  const ids = (...filters) => matchCards(cards, ...filters).map((c) => c.id);
  assert.equal(localDate(cards[0].started), '2027-01-01');
  assert.deepEqual(ids('chaos', '2027-01-02', 'medium', 'new'), [1]);
  assert.deepEqual(ids('scp', '', '', 'old'), [2]);
  assert.deepEqual(ids('scp', '2027-01-01', '', 'old'), []);
  assert.deepEqual(ids('', '', 'short', 'new'), [0]);
  assert.deepEqual(ids('', '', 'long', 'new'), [2]);
  assert.deepEqual(ids('', '', '', 'kills'), [1, 2, 0]);
  assert.deepEqual(ids('', '', '', 'new'), [2, 1, 0]);
  assert.deepEqual(
    cards.map((c) => c.id),
    [0, 1, 2],
  );
});

test('Seeking includes simultaneous events at the requested instant', () => {
  const times = [1, 3, 3, 6];
  assert.deepEqual(
    [0, 2, 3, 9].map((t) => before(times, t, (x) => x)),
    [0, 1, 3, 4],
  );
});

const actors = { 7: { npc: true, traits: { intelligence: 83 } } };
const door = { kind: 'door', id: 1, state: 'closed' };
function replay(changes) {
  const cursor = new Cursor(
    {
      base: {
        units: [
          {
            id: 7,
            role: 'ClassD',
            room: 4,
            x: 0,
            y: 100,
            z: 0,
            angle: 350,
            hp: 100,
            details: {
              effects: [],
              ai: { intent: 'Explore', memory: { rooms: 3 } },
            },
          },
        ],
        world: [door],
        systems: { warhead: 'idle' },
      },
      changes,
    },
    15,
  );
  return (t) => cursor.sample(t, actors);
}

test('Movement takes the short turn and never interpolates through a lift shaft or across missing samples', () => {
  const frame = replay([
    [15.25, 7, [2, 100, 4, 10, 4]],
    [15.5, 7, [2, -100, 4, 10, 6]],
    [18, 7, [3, -100, 4, 0, 6]],
  ]);
  const { x, z, angle } = frame(15.125).units[0];
  assert.deepEqual([x, z, angle % 360], [1, 2, 0]);
  assert.equal(frame(15.375).units[0].y, 100);
  assert.equal(frame(15.5).units[0].room, 6);
  assert.equal(frame(17).units[0].x, 2);
  assert.equal(frame(18).units[0].x, 3);
  assert.equal(frame(15.125).units[0].x, 1);
});

test('AI patches retain memory and traits while effects follow the playback clock in either direction', () => {
  const frame = replay([
    [
      16,
      7,
      { details: { effects: [{ name: 'Flashed', at: 16, seconds: 4 }] } },
    ],
    [17, 7, { hp: 65, details: { ai: { intent: 'Flee' } } }],
  ]);
  const at18 = frame(18.5).details.get(7);
  assert.deepEqual(at18.ai, {
    intent: 'Flee',
    memory: { rooms: 3 },
    traits: actors[7].traits,
  });
  assert.equal(at18.effects[0].seconds, 2);
  assert.equal(frame(22).details.get(7).effects[0].seconds, 0);
  const earlier = frame(16);
  assert.equal(earlier.details.get(7).ai.intent, 'Explore');
  assert.equal(earlier.details.get(7).effects[0].seconds, 4);
  assert.equal(earlier.units[0].hp, 100);
  assert.deepEqual(frame(15).details.get(7).effects, []);
});

test('Rewinding a death and respawn restores the previous role, door and warhead states', () => {
  const frame = replay([
    [16, 7, null],
    [16, -1, { ...door, state: 'open' }],
    [16, -1, { kind: 'lift', id: 1, state: 'moving' }],
    [16, 0, { warhead: 'active' }],
    [17, 7, { role: 'Scp0492', hp: 600, details: { ai: null, effects: [] } }],
  ]);
  const initial = frame(15);
  const dead = frame(16);
  assert.equal(dead.units.length, 0);
  assert.equal(dead.details.has(7), false);
  assert.deepEqual(
    dead.world.map((w) => w.state),
    ['open', 'moving'],
  );
  assert.equal(dead.systems.warhead, 'active');
  const revived = frame(17);
  assert.equal(revived.units[0].color, roleColor('Scp0492'));
  assert.equal(revived.details.get(7).ai, null);
  assert.deepEqual(frame(15), initial);
  assert.deepEqual(frame(17), revived);
});

test('Round outcome is localized by the journal and remains a facility event', () => {
  for (const [team, label] of Object.entries({
    chaos: 'Chaos Insurgency victory',
    foundation: 'Foundation victory',
    scp: 'SCP victory',
    draw: 'Stalemate',
  })) {
    const row = { type: 'result', data: { team } };
    assert.equal(describe(row).action, label);
    assert.ok(matches(row, 'Facility'));
    assert.equal(matches(row, 'Combat'), false);
  }
});
