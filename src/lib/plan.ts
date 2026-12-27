import { tr } from './i18n.ts';
import {
  localized,
  roomName,
  type Geometry,
  type Room,
  type Zone,
  type Point,
  type Unit,
  group,
} from './model.ts';

export type Area = Zone | 'all';
type Box = { x: number; y: number; w: number; h: number };
export type Projection = { box: Box; scale: number; left: number; top: number };
export const zoneTitle: Record<Zone, string> = localized({
  LightContainment: [
    'Light containment',
    'Легка зона утримання',
    'Лёгкая зона содержания',
  ],
  HeavyContainment: [
    'Heavy containment',
    'Важка зона утримання',
    'Тяжёлая зона содержания',
  ],
  Entrance: ['Entrance zone', 'Вхідна зона', 'Входная зона'],
  Surface: ['Surface', 'Поверхня', 'Поверхность'],
});
function row(w: number, y: number, h: number, split = 0): Box[] {
  if (!split) return [{ x: 0, y, w, h }];
  return [
    { x: 0, y, w: split, h },
    { x: split, y, w: w - split, h },
  ];
}
function panels(w: number, h: number, zones: Zone[]): Box[] {
  const count = zones.length;
  if (!count) return [];
  if (count === 1) return [{ x: 0, y: 0, w, h }];
  const surface = zones.includes('Surface');
  const portrait = w < h * 1.12;
  if (portrait) {
    const split = w * 0.48;
    const top = h * (surface ? 0.55 : 0.5);
    return [
      ...row(w, 0, top, count >= 3 ? split : 0),
      ...row(w, top, h - top, count === 4 ? split : 0),
    ];
  }
  if (count === 2 || (count === 3 && w >= h * 1.9)) {
    const width = w / (surface ? count + 0.25 : count);
    return zones.map((zone, i) => ({
      x: i * width,
      y: 0,
      w: zone === 'Surface' ? w - i * width : width,
      h,
    }));
  }
  const split = w * (count === 4 ? 0.73 : 0.5);
  const top = h * (surface ? 0.63 : 0.5);
  return [
    ...row(split, 0, h, count === 4 ? w * 0.345 : 0),
    { x: split, y: 0, w: w - split, h: top },
    { x: split, y: top, w: w - split, h: h - top },
  ];
}
export function layout(
  data: Geometry,
  w: number,
  h: number,
  visible: readonly Zone[],
) {
  const projections = new Map<Zone, Projection>();
  const zones = (Object.keys(zoneTitle) as Zone[]).filter(
    (zone) =>
      visible.includes(zone) &&
      (zone === 'Surface' || data.rooms.some((r) => r.zone === zone)),
  );
  const bounds = panels(w, h, zones);
  const overview = zones.length > 1;
  for (const [i, zone] of zones.entries()) {
    const box = bounds[i];
    const surface = zone === 'Surface';
    const samples: Point[] = surface
      ? [...data.landmarks, { x: -20, z: 50 }, { x: 140, z: -54 }]
      : data.rooms.filter((r) => r.zone === zone);
    const xs = samples.map((p) => p.x),
      zs = samples.map((p) => p.z);
    const min = Math.min(...xs),
      max = Math.max(...zs);
    const width = Math.max(...xs) - min + (surface ? 0 : 15),
      height = max - Math.min(...zs) + (surface ? 0 : 15);
    const margin = overview ? Math.min(12, box.w * 0.05) : 18;
    const topPad = overview ? Math.min(36, box.h * 0.19) : 20;
    const tools =
      surface || (overview && i === zones.length - 1)
        ? Math.min(42, box.w * 0.2)
        : 0;
    const bottom = surface ? Math.min(box.h * 0.16, 24) : margin;
    const scale = Math.max(
      0.1,
      Math.min(
        (box.w - 2 * margin - tools) / width,
        (box.h - topPad - bottom) / height,
      ),
    );
    const left =
      box.x + (box.w - tools) / 2 - ((min + Math.max(...xs)) * scale) / 2;
    const top =
      box.y +
      (box.h + topPad - bottom) / 2 +
      ((max + Math.min(...zs)) * scale) / 2;
    projections.set(zone, { box, scale, left, top });
  }
  return projections;
}
export function project(p: Point, projection: Projection) {
  return {
    x: projection.left + p.x * projection.scale,
    y: projection.top - p.z * projection.scale,
  };
}
type Spot = { x: number; y: number };
export function cluster(
  units: Unit[],
  points: Map<number, Spot>,
  zoom: number,
) {
  const byRoom = new Map<number, Unit[]>();
  const stacks = new Map<number, number[]>();
  for (const u of units) {
    const p = points.get(u.id);
    if (!p) continue;
    const key = u.room * 8 + group(u.role);
    const near = byRoom.get(key) ?? [];
    const leader = near.find((v) => {
      const other = points.get(v.id)!;
      return ((p.x - other.x) ** 2 + (p.y - other.y) ** 2) * zoom ** 2 < 100;
    });
    if (leader) {
      const stack = stacks.get(leader.id) ?? [leader.id];
      stack.push(u.id);
      stacks.set(leader.id, stack);
      stacks.set(u.id, stack);
    } else {
      near.push(u);
      byRoom.set(key, near);
    }
  }
  return stacks;
}
export const displayName = (room: Room) =>
  room.name === 'HczCheckpointToEntranceZone'
    ? room.zone === 'Entrance'
      ? tr('HCZ checkpoint', 'КПП до ВЗУ', 'КПП в ТЗС')
      : tr('EZ checkpoint', 'КПП до ВЗ', 'КПП в ВЗ')
    : roomName(room);
export function compactName(room: Room) {
  const key = room.name;
  if (key.startsWith('LczCheckpoint'))
    return tr('CP ', 'КПП ', 'КПП ') + key.at(-1);
  if (/^HczCheckpoint[A-C]$/.test(key))
    return tr('Lift ', 'Ліфт ', 'Лифт ') + key.at(-1);
  if (key === 'LczClassDSpawn') return tr('Cells', 'Камери', 'Камеры');
  if (key === 'HczWarhead') return tr('Silo', 'Шахта', 'Шахта');
  return displayName(room).replace(/^SCP /, '');
}
export function position(p: Point, room: Room, projection: Projection) {
  if (room.zone === 'Surface') {
    const { box } = projection;
    const point = project(p, projection);
    return {
      x: Math.min(box.x + box.w - 10, Math.max(box.x + 10, point.x)),
      y: Math.min(box.y + box.h - 10, Math.max(box.y + 16, point.y)),
    };
  }
  const dx = p.x - room.x,
    dz = p.z - room.z;
  const limit = room.name === 'Unnamed' ? 7.5 : 5;
  return project(
    {
      x: room.x + Math.max(-limit, Math.min(limit, dx)),
      z: room.z + Math.max(-limit, Math.min(limit, dz)),
    },
    projection,
  );
}
