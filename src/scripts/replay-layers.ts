import { tr } from '../lib/i18n';
import { localized, type Point, type Room, type Zone } from '../lib/model';
import type { WorldItem } from '../lib/replay';
import { displayName, position, project, type Projection } from '../lib/plan';
import { get, setText } from './icons';

export type Layers = {
  follow: boolean;
  heat?: Record<number, number>;
  trail?: (Point & { room: number })[];
  world?: WorldItem[];
};

const names = localized({
  door: ['Door', 'Двері', 'Дверь'],
  light: ['Lights', 'Освітлення', 'Освещение'],
  generator: ['Generator', 'Генератор', 'Генератор'],
  lift: ['Elevator', 'Ліфт', 'Лифт'],
  open: ['Open', 'Відчинено', 'Открыто'],
  closed: ['Closed', 'Зачинено', 'Закрыто'],
  locked: ['Locked', 'Заблоковано', 'Заблокировано'],
  broken: ['Destroyed', 'Зруйновано', 'Уничтожено'],
  ready: ['Ready', 'Готовий', 'Готов'],
  moving: ['Moving', 'У русі', 'В движении'],
  active: ['Starting', 'Запускається', 'Запускается'],
  engaged: ['Running', 'Працює', 'Работает'],
  off: ['Off', 'Вимкнено', 'Выключено'],
});

function node<K extends keyof SVGElementTagNameMap>(tag: K) {
  return document.createElementNS('http://www.w3.org/2000/svg', tag);
}

const layers = node('svg'),
  traffic = node('g'),
  devices = node('g'),
  route = node('path');
const hint = document.createElement('div');
const scale = document.createElement('div');
const markers = new Map<string, SVGPathElement>();
let visits: Layers['heat'];
layers.id = 'map-layers';
layers.innerHTML =
  '<defs><radialGradient id="density"><stop stop-color="#ffedb2"/><stop offset=".35" stop-color="#ff9e38"/><stop offset=".7" stop-color="#ff2727" stop-opacity=".73"/><stop offset="1" stop-color="#ff2323" stop-opacity="0"/></radialGradient></defs>';
traffic.classList.add('traffic');
route.classList.add('trail');
layers.append(traffic, route, devices);
hint.id = 'layer-readout';
scale.id = 'heat-scale';
scale.innerHTML = '<span></span> 0 <i></i> <b></b>';
hint.hidden = scale.hidden = true;
get('viewport').append(hint, scale);

let hovered: SVGElement | null = null;
function explain(target: EventTarget | null) {
  hovered = target instanceof SVGElement && target.dataset.hint ? target : null;
  setText(hint, hovered?.dataset.hint ?? '');
  hint.hidden = !hovered;
  scale.hidden = !!hovered || !visits;
}
let dismiss = 0;
layers.onpointerover = layers.onpointerdown = (event) => {
  clearTimeout(dismiss);
  explain(event.target);
  if (event.pointerType === 'touch')
    dismiss = window.setTimeout(() => explain(null), 2500);
};
layers.onpointerout = (event) => {
  if (event.pointerType !== 'touch') explain(null);
};
layers.onclick = (event) => event.stopPropagation();

function drawTraffic(
  heat: Layers['heat'],
  rooms: Map<number, Room>,
  projections: Map<Zone, Projection>,
) {
  traffic.replaceChildren();
  visits = heat;
  scale.hidden = !heat || !!hovered;
  if (!heat) return;
  const peak = Math.max(1, ...Object.values(heat));
  const label = tr('Visits', 'Відвідування', 'Посещения');
  setText(scale.firstElementChild!, label);
  setText(scale.lastElementChild!, String(peak));
  for (const room of rooms.values()) {
    const projection = projections.get(room.zone);
    const count = heat[room.id];
    if (!projection || !count) continue;
    const strength = Math.sqrt(count / peak);
    const text = displayName(room) + ' · ' + label + ' ' + count;
    if (room.zone === 'Surface') {
      const { x, y, w, h } = projection.box;
      const area = node('rect');
      area.setAttribute('x', String(x));
      area.setAttribute('y', String(y));
      area.setAttribute('width', String(w));
      area.setAttribute('height', String(h));
      area.style.opacity = String(strength * 0.32);
      area.dataset.hint = text;
      traffic.append(area);
      continue;
    }
    const at = project(room, projection);
    const circle = node('circle');
    circle.setAttribute('cx', String(at.x));
    circle.setAttribute('cy', String(at.y));
    const radius = (4 + 5 * strength) * projection.scale;
    circle.setAttribute('r', String(radius));
    circle.style.opacity = String(0.13 + strength * 0.8);
    circle.dataset.hint = text;
    traffic.append(circle);
  }
}

const signs = {
  door: {
    open: 'M-6 0H-3M3 0H6',
    closed: 'M-6 0H6',
    locked: 'M-6 0H6M-2 -2L2 2M2 -2L-2 2',
    broken: 'M-6 0H-4M-2 0H0M2 0H4',
  },
  lift: 'M-4 -6H4Q6 -6 6 -4V4Q6 6 4 6H-4Q-6 6 -6 4V-4Q-6 -6 -4 -6 M-2 -1L0 -3 2 -1M-2 1L0 3 2 1',
  generator: 'M-5 -6H5V6H-5Z M1 -4L-2 0H2L-1 4',
  light: 'M-2 -5A5.5 5.5 0 1 0 5 2A5.5 5.5 0 0 1 -2 -5Z',
};

function drawDevices(
  items: WorldItem[],
  rooms: Map<number, Room>,
  projections: Map<Zone, Projection>,
  zoom: number,
) {
  const visible = new Set<string>();
  for (const item of items) {
    const room = rooms.get(item.room);
    const p = room && projections.get(room.zone);
    if (!room || !p || (item.kind === 'light' && item.state === 'on')) continue;
    const { kind, state } = item;
    const inside = item.internal && room.zone !== 'Surface';
    if (inside && p.scale * zoom < 3) continue;
    const key = kind + item.id;
    visible.add(key);
    let mark = markers.get(key);
    if (!mark) {
      mark = node('path');
      mark.classList.add('fixture', kind);
      markers.set(key, mark);
      devices.append(mark);
    }
    if (mark.dataset.state !== state) {
      mark.dataset.state = state;
      mark.setAttribute(
        'd',
        kind === 'door'
          ? (signs.door[state as keyof typeof signs.door] ?? signs.door.closed)
          : signs[kind],
      );
    }
    const title =
      names[kind] +
      ' · ' +
      names[state as keyof typeof names] +
      ' · ' +
      displayName(room);
    if (mark.dataset.hint !== title) mark.dataset.hint = title;
    const at =
      kind === 'door' && !inside && room.zone !== 'Surface'
        ? project(item, p)
        : position(item, room, p);
    const size =
      kind === 'door'
        ? (inside ? 0.15 : 0.4) * p.scale
        : Math.min(1, Math.max(0.62, 0.24 * p.scale * zoom)) / zoom;
    const transform = `translate(${at.x} ${at.y}) rotate(${item.yaw ?? 0}) scale(${size})`;
    if (mark.getAttribute('transform') !== transform)
      mark.setAttribute('transform', transform);
  }
  for (const [key, mark] of markers)
    if (!visible.has(key)) {
      mark.remove();
      markers.delete(key);
    }
}

function drawTrail(
  points: NonNullable<Layers['trail']>,
  rooms: Map<number, Room>,
  projections: Map<Zone, Projection>,
) {
  const segments: string[] = [];
  let last: (Point & { room: number }) | undefined;
  for (const point of points) {
    const room = rooms.get(point.room);
    const p = room && projections.get(room.zone);
    if (!room || !p) {
      last = undefined;
      continue;
    }
    const move =
      !last ||
      rooms.get(last.room)?.zone !== room.zone ||
      Math.hypot(point.x - last.x, point.z - last.z) > 22;
    const pos = position(point, room, p);
    segments.push(
      (move ? 'M' : 'L') + pos.x.toFixed(1) + ' ' + pos.y.toFixed(1),
    );
    last = point;
  }
  const line = segments.join('');
  if (route.getAttribute('d') !== line) route.setAttribute('d', line);
}

export function paintLayers(
  options: Layers | undefined,
  rooms: Map<number, Room>,
  projections: Map<Zone, Projection>,
  zoom: number,
  reset = false,
) {
  if (!options?.heat && !options?.trail && !options?.world) {
    if (layers.isConnected) {
      layers.remove();
      markers.clear();
      devices.replaceChildren();
      traffic.replaceChildren();
      visits = undefined;
      explain(null);
    }
    return;
  }
  if (!layers.isConnected) get('labels').before(layers);
  if (reset || visits !== options.heat)
    drawTraffic(options.heat, rooms, projections);
  drawTrail(options.trail ?? [], rooms, projections);
  drawDevices(options.world ?? [], rooms, projections, zoom);
  if (hovered) explain(hovered.isConnected ? hovered : null);
}
