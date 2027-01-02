import type { Frame, Geometry, Unit, Room, Zone } from '../lib/model';
import { tr, unitName } from '../lib/i18n.ts';
import { toggleZone, zoneAccess, zoneList } from '../lib/zones';
import { group, number, roleName, roomName } from '../lib/model';
import {
  layout,
  position,
  project,
  cluster,
  type Area,
  type Projection,
} from '../lib/plan';
import { draw } from './blueprint';
import { get, setText } from './icons';
import { paintLayers, type Layers } from './replay-layers';
export type { WorldItem } from '../lib/replay';

const viewport = get('viewport'),
  scene = get('scene'),
  pins = get('markers'),
  tip = get('readout');
const name = document.createElement('strong'),
  role = document.createElement('b'),
  place = document.createElement('small'),
  companions = document.createElement('small');
tip.append(name, role, place, companions);
let stacks = new Map<number, number[]>();
const dots = new Map<number, HTMLButtonElement>();
const points = new Map<number, { x: number; y: number }>();
const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));
let data: Geometry | undefined,
  rooms = new Map<number, Room>(),
  projections = new Map<Zone, Projection>();
let width = 0,
  height = 0,
  zoom = 1,
  x = 0,
  y = 0;
const buttons = document.querySelectorAll<HTMLButtonElement>('[data-zone]');
let access = zoneAccess({}),
  visible = zoneList;
let units: Unit[] = [],
  hover: number | undefined,
  selected: number | undefined;
const ring = document.createElement('div');
ring.className = 'ping';
let focusedRoom: Room | undefined;
let replay: Layers | undefined;
let following: number | undefined;

export function replayMap(options?: Layers) {
  replay = options;
  viewport.classList.toggle('replaying', !!options);
  viewport.classList.toggle('show-devices', !!options?.world?.length);
  if (!options?.follow) following = undefined;
  paintLayers(replay, rooms, projections, zoom);
  if (options?.follow && !following) track();
}

function track() {
  if (!replay?.follow || !selected || !width || !height) return;
  const point = points.get(selected);
  if (!point) return;
  if (!following && zoom === 1) {
    zoom = 2.5;
    drawPlan();
    stacks = cluster(units, points, zoom);
    markers();
  }
  following = selected;
  x = width / 2 - point.x * zoom;
  y = height / 2 - point.y * zoom;
  transform();
}

function freeCamera() {
  if (!replay?.follow) return;
  replay = { ...replay, follow: false };
  following = undefined;
  window.dispatchEvent(new Event('map:free'));
}

function transform() {
  x = clamp(x, width * (1 - zoom), 0);
  y = clamp(y, height * (1 - zoom), 0);
  scene.style.transform = `translate3d(${x}px,${y}px,0) scale(${zoom})`;
  scene.style.setProperty('--inverse', String(1 / zoom));
  viewport.classList.toggle('zoomed', zoom > 1);
  get<HTMLButtonElement>('minus').disabled = zoom <= 1;
  get<HTMLButtonElement>('plus').disabled = zoom >= 6;
  showTip();
}
function showTip() {
  const u = units.find((unit) => unit.id === (hover ?? selected));
  const p = u && points.get(u.id);
  if (!u || !p) {
    tip.hidden = true;
    return;
  }
  const left = x + p.x * zoom,
    top = y + p.y * zoom;
  const stack = stacks.get(u.id);
  const others = stack
    ? stack
        .filter((id) => id !== u.id)
        .map((id) => (id > 1000 ? unitName(id) : number(id)))
    : [];
  tip.hidden = left < 0 || left > width || top < 0 || top > height;
  const margin = Math.min(108, width / 2);
  tip.style.left = clamp(left, margin, width - margin) + 'px';
  tip.style.top = (top < 105 ? top + 20 : top - 16) + 'px';
  tip.classList.toggle('below', top < 105);
  setText(name, unitName(u.id));
  setText(role, roleName(u.role));
  role.style.color = u.color;
  setText(place, roomName(rooms.get(u.room)));
  companions.hidden = !others.length;
  if (others.length)
    setText(
      companions,
      tr('With', 'Поруч', 'Рядом') +
        ' ' +
        others.slice(0, 5).join(', ') +
        (others.length > 5 ? '…' : ''),
    );
}
export function highlight(id?: number) {
  if (hover === id) return;
  if (hover) dots.get(hover)?.classList.remove('lit');
  hover = id;
  if (hover) dots.get(hover)?.classList.add('lit');
  markers();
  showTip();
}
function markers() {
  for (const [id, dot] of dots) {
    const stack = stacks.get(id);
    const first =
      stack?.find((i) => i === hover) ??
      stack?.find((i) => i === selected) ??
      stack?.[0];
    if (dot.hidden !== !!(first && id !== first))
      dot.hidden = !!(first && id !== first);
    setText(
      dot.querySelector('b')!,
      stack && first === id ? String(stack.length) : '',
    );
  }
}
export function choose(id: number) {
  const stack = stacks.get(id);
  if (!stack || !selected || !stack.includes(selected)) return id;
  return stack[(stack.indexOf(selected) + 1) % stack.length];
}
function pinLabel(dot: HTMLButtonElement, unit: Unit) {
  dot.setAttribute(
    'aria-label',
    `${unitName(unit.id)}, ${roleName(unit.role)}`,
  );
}
function pinsAt() {
  const visible = new Set<number>();
  points.clear();
  for (const u of units) {
    const r = rooms.get(u.room),
      p = r && projections.get(r.zone);
    if (!r || !p) continue;
    const point = position(u, r, p);
    visible.add(u.id);
    points.set(u.id, point);
    let dot = dots.get(u.id);
    if (!dot) {
      dot = document.createElement('button');
      dot.className = 'pin';
      dot.dataset.unit = String(u.id);
      dot.innerHTML = '<i><b></b></i>';
      pins.append(dot);
      dots.set(u.id, dot);
    }
    if (dot.dataset.role !== u.role) {
      dot.dataset.role = u.role;
      dot.style.color = u.color;
      dot.dataset.group = String(group(u.role));
      pinLabel(dot, u);
    }
    if (dot.dataset.sector !== r.zone) {
      dot.dataset.sector = r.zone;
      if (!replay) {
        dot.style.transition = 'none';
        requestAnimationFrame(() =>
          requestAnimationFrame(() => dot.style.removeProperty('transition')),
        );
      }
    }
    dot.style.transform = `translate3d(${point.x}px,${point.y}px,0)`;
    dot.style.setProperty('--angle', u.angle + 'deg');
    dot.classList.toggle('selected', u.id === selected);
    if (dot.ariaPressed !== String(u.id === selected))
      dot.ariaPressed = String(u.id === selected);
    dot.classList.toggle('lit', u.id === hover);
  }
  for (const [id, dot] of dots)
    if (!visible.has(id)) {
      dot.remove();
      dots.delete(id);
    }
  stacks = cluster(units, points, zoom);
  markers();
  if (replay?.follow && selected && points.has(selected)) track();
  else showTip();
}
export function plot(list: Unit[], id?: number) {
  units = list;
  selected = id;
  if (!data) return;
  if (id) clearFocus();
  const chosen = id && units.find((u) => u.id === id);
  const zone = chosen ? rooms.get(chosen.room)?.zone : undefined;
  if (zone && !visible.includes(zone)) {
    showZones(visible.length === 1 ? [zone] : [...visible, zone]);
    return;
  }
  pinsAt();
}
function clearFocus() {
  focusedRoom = undefined;
  ring.remove();
}
function drawPlan() {
  if (!data) return;
  draw(data, projections, zoom, access);
  if (replay) paintLayers(replay, rooms, projections, zoom, true);
  if (!focusedRoom) return;
  const p = projections.get(focusedRoom.zone);
  if (!p) return;
  const point = project(focusedRoom, p);
  const label = get('labels').querySelector(
    `[data-focus-room="${focusedRoom.id}"] b`,
  );
  setText(ring, label ? '' : roomName(focusedRoom));
  ring.style.left = point.x + 'px';
  ring.style.top = point.y + 'px';
  if (!ring.isConnected) scene.append(ring);
}
export function translateMap() {
  drawPlan();
  for (const unit of units) {
    const dot = dots.get(unit.id);
    if (dot) pinLabel(dot, unit);
  }
  showTip();
}
function rebuild() {
  if (!data || width === 0 || height === 0) return;
  projections = layout(data, width, height, visible);
  drawPlan();
  for (const dot of dots.values()) delete dot.dataset.sector;
  pinsAt();
  transform();
}
export function switchArea(zone: Area) {
  freeCamera();
  showZones(toggleZone(visible, zone));
}
function showZones(next: Zone[], focus?: Room) {
  visible = next;
  viewport.classList.toggle('single', visible.length === 1);
  const all = visible.length === zoneList.length;
  for (const btn of buttons) {
    const zone = btn.dataset.zone as Area;
    btn.setAttribute(
      'aria-pressed',
      String(zone === 'all' ? all : !all && visible.includes(zone)),
    );
  }
  fitMap(focus);
}
function fitMap(focus?: Room) {
  clearFocus();
  focusedRoom = focus;
  following = undefined;
  x = y = 0;
  zoom = 1;
  rebuild();
}
export function updateAccess(frame: Partial<Frame>, reset = false) {
  const next = zoneAccess(frame, reset || replay ? undefined : access);
  if (!reset && zoneList.every((zone) => access[zone] === next[zone])) return;
  access = next;
  for (const btn of buttons) {
    const zone = btn.dataset.zone as Area;
    btn.classList.toggle('closed', zone !== 'all' && access[zone] === 'closed');
  }
  if (reset) showZones(zoneList);
  else drawPlan();
}
export function facility(
  g: Geometry | undefined,
  index: Map<number, Room>,
  frame: Partial<Frame>,
) {
  data = g;
  rooms = index;
  units = [];
  selected = hover = undefined;
  following = undefined;
  if (!g) paintLayers(undefined, rooms, projections, zoom);
  pinsAt();
  document.getElementById('plan')!.replaceChildren();
  get('labels').replaceChildren();
  updateAccess(frame, true);
}
export function locate(r: Room, unit?: Unit) {
  if (!unit) freeCamera();
  const multiple = visible.length > 1 && visible.length < zoneList.length;
  const next = multiple
    ? visible.includes(r.zone)
      ? visible
      : [...visible, r.zone]
    : [r.zone];
  showZones(next, !unit && r.zone !== 'Surface' ? r : undefined);
  if (matchMedia('(max-width: 860px)').matches)
    get('facility').scrollIntoView({ block: 'start' });
}
new ResizeObserver(([entry]) => {
  if (width && height) {
    x *= entry.contentRect.width / width;
    y *= entry.contentRect.height / height;
  }
  width = entry.contentRect.width;
  height = entry.contentRect.height;
  rebuild();
}).observe(viewport);
function magnify(factor: number, cx = width / 2, cy = height / 2) {
  const next = clamp(zoom * factor, 1, 6);
  if (next === zoom || !data) return;
  if (next === 1) freeCamera();
  x = cx - ((cx - x) * next) / zoom;
  y = cy - ((cy - y) * next) / zoom;
  zoom = next;
  drawPlan();
  pinsAt();
  transform();
}
get('center').onclick = () => {
  freeCamera();
  fitMap();
};
get('plus').onclick = () => magnify(1.4);
get('minus').onclick = () => magnify(1 / 1.4);
viewport.onwheel = (e) => {
  if (!data || e.ctrlKey || (zoom === 1 && e.deltaY > 0)) return;
  e.preventDefault();
  const b = viewport.getBoundingClientRect();
  magnify(
    Math.exp(-clamp(e.deltaY, -125, 125) * 0.0025),
    e.clientX - b.left,
    e.clientY - b.top,
  );
};
viewport.onkeydown = (e) => {
  if (!data) return;
  if (e.key === '0' || e.key.startsWith('Arrow')) freeCamera();
  switch (e.key) {
    case '+':
    case '=':
      magnify(1.4);
      break;
    case '-':
      magnify(1 / 1.4);
      break;
    case '0':
      fitMap();
      break;
    case 'ArrowLeft':
      x += 40;
      break;
    case 'ArrowUp':
      y += 40;
      break;
    case 'ArrowRight':
      x -= 40;
      break;
    case 'ArrowDown':
      y -= 40;
      break;
    default:
      return;
  }
  e.preventDefault();
  transform();
};
const contacts = new Map<number, PointerEvent>();
let dragged = false;
viewport.onpointerdown = (e) => {
  if (!contacts.size) dragged = false;
  if (!data || e.button !== 0 || (e.target as Element).closest('.tool')) return;
  contacts.set(e.pointerId, e);
};
viewport.onpointermove = (e) => {
  const prev = contacts.get(e.pointerId);
  if (!prev) return;
  const dx = e.clientX - prev.clientX,
    dy = e.clientY - prev.clientY;
  if (!dragged && Math.hypot(dx, dy) < 4) return;
  dragged = true;
  viewport.setPointerCapture(e.pointerId);
  contacts.set(e.pointerId, e);
  if (contacts.size === 2) {
    const other = [...contacts.values()].find((c) => c !== e)!;
    const dist = (a: PointerEvent) =>
      Math.hypot(a.clientX - other.clientX, a.clientY - other.clientY);
    const b = viewport.getBoundingClientRect();
    magnify(
      dist(e) / Math.max(1, dist(prev)),
      (other.clientX + e.clientX) / 2 - b.left,
      (other.clientY + e.clientY) / 2 - b.top,
    );
  } else if (zoom > 1) {
    freeCamera();
    x += dx;
    y += dy;
    transform();
  }
};
function release(e: PointerEvent) {
  contacts.delete(e.pointerId);
}
window.addEventListener('pointerup', release);
window.addEventListener('pointercancel', release);
viewport.addEventListener(
  'click',
  (e) => {
    if (dragged && e.detail) {
      e.stopPropagation();
      dragged = false;
    }
  },
  true,
);
