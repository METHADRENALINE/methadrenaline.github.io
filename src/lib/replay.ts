import type { Details, Frame, Geometry, Unit } from './model.ts';
import { roleColor } from './model.ts';

export type Winner = 'scp' | 'foundation' | 'chaos' | 'draw';
export type Card = {
  id: string;
  started: string;
  duration: number;
  winner: Winner;
  kills: number;
  escapes: number;
  warhead: boolean;
  participants: number;
  scps: string[];
  featured?: string | null;
  mvp: number | null;
  mode: string;
  perks: boolean;
};
export type Score = {
  id: number;
  kills: number;
  deaths: number;
  damage: number;
  escapes: number;
  assists: number;
  roles: {
    role: string;
    start: number;
    end: number;
    kills: number;
    damage: number;
    assists: number;
    abilities: Record<string, number>;
  }[];
  rooms: number;
  abilities: Record<string, number>;
};
export type Traits = NonNullable<Details['ai']>['traits'];
export type Manifest = Omit<Card, 'participants'> & {
  battles: {
    start: number;
    end: number;
    room: number;
    kills: number;
    damage: number;
    units: number[];
  }[];
  geometry: Geometry;
  heat: Record<number, number>;
  stats: Score[];
  actors: Record<number, { npc: boolean; traits?: Traits }>;
  interval: number;
  count: number;
};
export type WorldItem = {
  yaw?: number;
  internal?: boolean;
  id: number;
  room: number;
  x: number;
  z: number;
  kind: 'door' | 'lift' | 'light' | 'generator';
  state: string;
};
type Systems = Pick<
  Frame,
  | 'warhead'
  | 'autoWarheadAt'
  | 'decontamination'
  | 'decontaminationRemaining'
  | 'decontaminatedAt'
  | 'detonatedAt'
>;
export type ReplayUnit = Omit<Unit, 'color'> & { details: Details };
type Position = [number, number, number, number, number];
type Patch = Partial<Omit<ReplayUnit, 'details'>> & {
  details?: Partial<Details>;
};
type Change = [number, number, Position | Patch | Systems | WorldItem | null];
export type Segment = {
  base: { units: ReplayUnit[]; world: WorldItem[]; systems: Systems };
  changes: Change[];
};

export function localDate(when: string) {
  const d = new Date(when);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
}

export function matchCards(
  cards: Card[],
  winner: string,
  day: string,
  length: string,
  order: string,
) {
  const result = cards.filter(
    (c) =>
      (!winner || c.winner === winner) &&
      (!day || localDate(c.started) === day) &&
      (!length ||
        (length === 'short'
          ? c.duration < 900
          : length === 'medium'
            ? c.duration >= 900 && c.duration < 1200
            : c.duration >= 1200)),
  );
  return result.sort((a, b) =>
    order === 'duration'
      ? b.duration - a.duration
      : order === 'kills'
        ? b.kills - a.kills
        : (order === 'old' ? 1 : -1) * a.started.localeCompare(b.started),
  );
}

export function before<T>(list: T[], t: number, time: (item: T) => number) {
  let lo = 0,
    hi = list.length;
  while (lo < hi) {
    const i = (lo + hi) >>> 1;
    if (time(list[i]) <= t) lo = i + 1;
    else hi = i;
  }
  return lo;
}

export class Cursor {
  private units = new Map<number, ReplayUnit>();
  private world = new Map<string, WorldItem>();
  private systems!: Systems;
  private index = 0;
  private at = -1;
  private last = new Map<number, number>();
  private upcoming = new Map<number, number>();
  private segment: Segment;
  private start: number;
  constructor(segment: Segment, start: number) {
    this.segment = segment;
    this.start = start;
    this.reset();
  }
  private reset() {
    const { units, world, systems } = this.segment.base;
    this.units = new Map(units.map((u) => [u.id, { ...u }]));
    this.world = new Map(world.map((item) => [item.kind + item.id, item]));
    this.systems = { ...systems };
    this.index = 0;
    this.last.clear();
    this.upcoming.clear();
  }
  private next(id: number, index: number) {
    const changes = this.segment.changes;
    for (let i = index; i < changes.length; i++) {
      const [, uid, p] = changes[i];
      if (uid === id && (p === null || Array.isArray(p) || 'role' in p))
        return i;
    }
    return -1;
  }
  sample(t: number, actors: Manifest['actors']) {
    if (t < this.at) this.reset();
    this.at = t;
    const list = this.segment.changes;
    while (this.index < list.length && list[this.index][0] <= t) {
      const [time, id, patch] = list[this.index++];
      if (id === 0) {
        Object.assign(this.systems, patch);
        continue;
      }
      if (id === -1) {
        const item = patch as WorldItem;
        this.world.set(item.kind + item.id, item);
        continue;
      }
      if (patch === null) {
        this.units.delete(id);
        this.last.delete(id);
        this.upcoming.delete(id);
        continue;
      }
      const current = this.units.get(id);
      if (Array.isArray(patch)) {
        const [x, y, z, angle, room] = patch;
        if (current) Object.assign(current, { x, y, z, angle, room });
        this.last.set(id, time);
        this.upcoming.delete(id);
        continue;
      }
      const piece = patch as Patch;
      const unit = { ...current, ...piece, id } as ReplayUnit;
      if (piece.details) {
        unit.details = { ...current?.details, ...piece.details } as Details;
        if (piece.details.ai)
          unit.details.ai = { ...current?.details.ai, ...piece.details.ai };
      }
      if (piece.role) {
        this.last.set(id, time);
        this.upcoming.delete(id);
      }
      this.units.set(id, unit);
    }
    const units: Unit[] = [];
    const details = new Map<number, Details>();
    for (const [id, unit] of this.units) {
      const { details: profile, ...raw } = unit;
      if (!raw.role) continue;
      const u = { ...raw, color: roleColor(raw.role) };
      if (!this.upcoming.has(id))
        this.upcoming.set(id, this.next(id, this.index));
      const next = list[this.upcoming.get(id)!];
      if (next && Array.isArray(next[2])) {
        const [x, y, z, angle] = next[2];
        const last = this.last.get(id) ?? this.start;
        const delta = next[0] - last;
        if (
          delta > 0 &&
          delta < 0.7 &&
          Math.hypot(u.x - x, u.z - z, u.y - y) < 7
        ) {
          const p = Math.min(1, Math.max(0, (t - last) / delta));
          u.x += (x - u.x) * p;
          u.z += (z - u.z) * p;
          u.y += (y - u.y) * p;
          u.angle += (((angle - u.angle + 540) % 360) - 180) * p;
        }
      }
      units.push(u);
      if (profile) {
        const traits = profile.ai?.traits ?? actors[id]?.traits;
        const effects = (profile.effects ?? []).map((e) =>
          e.at === undefined || !e.seconds
            ? e
            : { ...e, seconds: Math.max(0, Math.ceil(e.seconds + e.at - t)) },
        );
        details.set(id, {
          ...profile,
          effects,
          ai: profile.ai && traits ? { ...profile.ai, traits } : null,
        });
      }
    }
    return {
      units,
      details,
      world: Array.from(this.world.values()),
      systems: { ...this.systems },
    };
  }
}
