import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { setLanguage } from '../src/lib/i18n.ts';
import {
  compactName,
  displayName,
  layout,
  project,
  position,
  cluster,
  zoneTitle,
} from '../src/lib/plan.ts';
import {
  zones,
  zoneName,
  shortZone,
  groups,
  warheads,
  roomName,
  group,
  number,
  clock,
  portrait,
  roleName,
  roleColor,
  modeName,
  equipment,
  nearestLandmark,
  waypoint,
} from '../src/lib/model.ts';

test('Personnel use local portraits, including seasonal and shared roles', () => {
  const files = readdirSync(new URL('../public/portraits/', import.meta.url));
  const roles = [
    'ClassD',
    'Scientist',
    'FacilityGuard',
    'Scp049',
    'Scp0492',
    'Scp079',
    'Scp096',
    'Scp106',
    'Scp173',
    'Scp939',
    'Scp3114',
    'Scp1507',
  ];
  for (const role of roles) assert.equal(portrait(role), role);
  for (const role of [
    'NtfPrivate',
    'NtfSergeant',
    'NtfCaptain',
    'NtfSpecialist',
  ])
    assert.equal(portrait(role), 'Ntf');
  for (const role of [
    'ChaosConscript',
    'ChaosMarauder',
    'ChaosRepressor',
    'ChaosRifleman',
  ])
    assert.equal(portrait(role), 'Chaos');
  for (const role of [
    'NtfFlamingo',
    'ChaosFlamingo',
    'AlphaFlamingo',
    'ZombieFlamingo',
    'Scp1507Alpha',
    'Scp1507Zombie',
  ])
    assert.equal(portrait(role), 'Scp1507');
  for (const name of [...roles, 'Ntf', 'Chaos'])
    assert.ok(files.includes(name + '.webp'), name);
  assert.equal(portrait('ScpUnknown'), undefined);
});

test('Elevators do not report artificial distances between levels', () => {
  const lab = { id: 2, name: 'Lcz330', zone: 'LightContainment' };
  const checkpoint = {
    id: 3,
    name: 'LczCheckpointA',
    zone: 'LightContainment',
  };
  const landing = { id: 4, name: 'HczCheckpointA', zone: 'HeavyContainment' };
  assert.equal(waypoint(lab, lab, 3, false), '3 m');
  assert.equal(
    waypoint(lab, checkpoint, 6.2, false),
    'LCZ · Checkpoint A · 6.2 m',
  );
  assert.equal(waypoint(checkpoint, landing, 229, false), 'HCZ · Elevators A');
  assert.equal(waypoint(landing, landing, 180, true), 'HCZ · Elevators A');
  assert.equal(waypoint(landing, undefined, 100, false), '');
});

test('Inventory labels keep caliber, clearance and special items readable', () => {
  assert.equal(equipment('KeycardMTFOperative'), 'MTF Operative keycard');
  assert.equal(equipment('KeycardO5'), 'O5 keycard');
  assert.equal(equipment('GunSCP127'), 'SCP 127');
  assert.equal(equipment('Ammo556x45'), '5.56 × 45 mm');
  assert.equal(equipment('Site 02 Map'), 'Site 02 Map');
  assert.equal(equipment(''), 'Empty hands');
});

test('Switching languages retains stable map keys and translates live labels', (t) => {
  t.after(() => setLanguage('en'));
  const keys = Object.keys(zones);
  const checkpoint = { name: 'HczCheckpointToEntranceZone', zone: 'Entrance' };
  const cells = { name: 'LczClassDSpawn' };
  const hallway = { name: 'Unnamed', shape: 'Endroom' };
  const gate = { name: 'Gate A', x: 3, z: 4 };
  const point = { x: 0, z: 0 };
  assert.equal(zoneName('HeavyContainment', 'uk'), 'Важка');
  assert.equal(zones.HeavyContainment, 'Heavy');
  setLanguage('uk');
  assert.deepEqual(Object.keys(zones), keys);
  assert.equal(zones.HeavyContainment, 'Важка');
  assert.equal(shortZone.HeavyContainment, 'ВЗУ');
  assert.equal(zoneTitle.Entrance, 'Вхідна зона');
  assert.equal(displayName(checkpoint), 'КПП до ВЗУ');
  assert.equal(roomName(cells), 'Камери класу D');
  assert.equal(compactName(cells), 'Камери');
  assert.equal(roomName(hallway), 'Глухий кут');
  assert.equal(nearestLandmark(point, [gate]), 'Ворота A · 5 м');
  assert.equal(groups[group('ChaosRifleman')], 'Повстанці Хаосу');
  assert.equal(roleName('NtfCaptain'), 'Капітан МОГ');
  assert.equal(warheads.active, 'Відлік');
  assert.equal(modeName('hideandseek', true), 'Хованки + перки');
  setLanguage('ru');
  assert.deepEqual(Object.keys(zones), keys);
  assert.equal(zones.HeavyContainment, 'Тяжёлая');
  assert.equal(shortZone.HeavyContainment, 'ТЗС');
  assert.equal(displayName(checkpoint), 'КПП в ТЗС');
  assert.equal(roomName(hallway), 'Тупик');
  assert.equal(waypoint(checkpoint, checkpoint, 3.8, false), '3,8 м');
  assert.equal(groups[group('NtfCaptain')], 'МОГ');
  assert.equal(roleName('ChaosFlamingo'), 'Фламинго ПХ');
  assert.equal(warheads.active, 'Отсчёт');
  setLanguage('en');
  assert.equal(displayName(checkpoint), 'HCZ checkpoint');
  assert.equal(warheads.active, 'In progress');
  assert.equal(groups[group('NtfCaptain')], 'MTF');
});

test('Equipment names cover inventory, combat causes, attachments and candy', (t) => {
  t.after(() => setLanguage('en'));
  for (const [locale, card, caliber, attachment, candy, attack] of [
    [
      'uk',
      'Картка охоронця',
      '5,56 × 45 мм',
      'Барабанний магазин AP',
      'Рожева цукерка',
      'Атака зомбі',
    ],
    [
      'ru',
      'Карточка охранника',
      '5,56 × 45 мм',
      'Барабанный магазин AP',
      'Розовая конфета',
      'Атака зомби',
    ],
  ]) {
    setLanguage(locale);
    assert.equal(equipment('KeycardGuard'), card);
    assert.equal(equipment('Ammo556x45'), caliber);
    assert.equal(equipment('DrumMagAP'), attachment);
    assert.equal(equipment('Pink'), candy);
    assert.equal(equipment('Pink candy'), candy);
    assert.equal(equipment('Zombie attack'), attack);
    assert.equal(equipment('GunShotgun'), 'Дробовик');
    assert.equal(equipment('Shotgun'), 'Дробовик');
    assert.equal(equipment('GunSCP127'), 'SCP 127');
    assert.equal(equipment('GrenadeHE'), equipment('HE grenade'));
  }
});

test('Surface location shows the closest known landmark and its horizontal distance', () => {
  const point = { x: 16, z: 8 };
  assert.equal(nearestLandmark(point, []), '');
  assert.equal(
    nearestLandmark(point, [
      { name: 'Gate A', x: -40, z: 8 },
      { name: 'Gate B', x: 19, z: 12 },
    ]),
    'Gate B · 5 m',
  );
});

test('Class colours stay distinct in the event log even before a live frame arrives', () => {
  assert.equal(roleColor('ClassD'), '#ff8000');
  assert.equal(roleColor('Scp173'), '#ff0000');
  assert.equal(roleColor('Scientist'), '#ffff7c');
  assert.equal(roleColor('FacilityGuard'), '#556278');
  assert.notEqual(roleColor('NtfCaptain'), roleColor('NtfPrivate'));
});

const rooms = Object.keys(zones).flatMap((zone) => [
  { zone, x: 0, z: 30 },
  { zone, x: 105, z: 120 },
]);
const geometry = {
  rooms,
  links: [],
  landmarks: [{ name: 'Escape', x: 124, z: 31 }],
};

test('Every selection fills the map without overlap and keeps units in their zone', () => {
  const names = Object.keys(zones);
  for (const [w, h] of [
    [1280, 535],
    [895, 335],
    [656, 510],
    [356, 470],
    [280, 330],
  ]) {
    for (let mask = 0; mask < 1 << names.length; mask++) {
      const visible = names.filter((_, i) => mask & (1 << i));
      const plan = layout(geometry, w, h, visible);
      assert.deepEqual([...plan.keys()], visible);
      let area = 0;
      const boxes = [];
      for (const [zone, p] of plan) {
        const { box } = p;
        const right = box.x + box.w,
          bottom = box.y + box.h;
        assert.ok(box.w > 0 && box.h > 0 && p.scale > 0);
        assert.ok(
          box.x >= 0 && box.y >= 0 && right <= w + 1e-6 && bottom <= h + 1e-6,
        );
        for (const other of boxes)
          assert.ok(
            right <= other.x ||
              bottom <= other.y ||
              other.x + other.w <= box.x ||
              other.y + other.h <= box.y,
          );
        boxes.push(box);
        area += box.w * box.h;
        for (const room of rooms.filter((room) => room.zone === zone)) {
          const { x, y } = position(room, room, p);
          assert.ok(x >= box.x && x <= right && y >= box.y && y <= bottom);
        }
      }
      if (visible.length) assert.ok(Math.abs(area - w * h) < 1e-6);
    }
  }
});

test('Zone order is stable and missing rooms do not leave a blank panel', () => {
  const data = {
    ...geometry,
    rooms: rooms.filter((r) => r.zone === 'Entrance'),
  };
  const plan = layout(data, 800, 400, [
    'Surface',
    'Entrance',
    'LightContainment',
    'Entrance',
  ]);
  assert.deepEqual([...plan.keys()], ['Entrance', 'Surface']);
  assert.ok(plan.get('Surface').box.w > plan.get('Entrance').box.w);
});

test('Zooming in on one sector retains north and east', () => {
  const zones = layout(geometry, 356, 420, ['HeavyContainment']);
  assert.equal(zones.size, 1);
  const p = zones.get('HeavyContainment');
  const a = project(rooms[0], p),
    b = project(rooms[1], p);
  assert.ok(a.x < b.x && a.y > b.y);
});

test('Offset floors and elevators cannot put a unit outside its room on the schematic', () => {
  const p = layout(geometry, 900, 450, Object.keys(zones)).get(
    'LightContainment',
  );
  const room = {
    zone: 'LightContainment',
    name: 'LczClassDSpawn',
    x: 0,
    z: 30,
  };
  const center = project(room, p);
  const far = position({ x: -85, z: 344 }, room, p);
  assert.ok(Math.abs(center.x - far.x) <= 5 * p.scale + 0.01);
  assert.ok(Math.abs(center.y - far.y) <= 5 * p.scale + 0.01);
});

test('Nearby allies share a count until zoom separates them. Other rooms and teams stay distinct', () => {
  const units = ['ClassD', 'ClassD', 'Scientist', 'ClassD'].map((role, i) => ({
    id: i + 1,
    role,
    room: i === 3 ? 2 : 1,
  }));
  const points = new Map(units.map(({ id }) => [id, { x: id * 5, y: 2 }]));
  const grouped = cluster(units, points, 1);
  assert.equal(grouped.size, 2);
  assert.deepEqual(grouped.get(2), [1, 2]);
  assert.equal(cluster(units, points, 3).size, 0);
});

test('Game roles, round time and mode labels use the English display forms', () => {
  assert.equal(roleName('Scp096'), 'SCP 096');
  assert.equal(roleName('NtfCaptain'), 'MTF Captain');
  assert.equal(group('ChaosRifleman'), group('ChaosConscript'));
  assert.equal(modeName('plain', true), 'Vanilla (almost) + perks');
  assert.equal(number(2), '02');
  assert.equal(number(128), '128');
  assert.equal(clock(69.99), '01:09');
  assert.equal(clock(3602), '01:00:02');
});
