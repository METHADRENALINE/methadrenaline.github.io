import { tr } from '../lib/i18n';
import {
  landmarkName,
  shortZone,
  type Geometry,
  type Zone,
  type Room,
} from '../lib/model';
import type { Access } from '../lib/zones';
import {
  type Projection,
  project,
  compactName,
  displayName,
  zoneTitle,
} from '../lib/plan';
import {
  DoorOpen,
  Radiation,
  Server,
  ArrowUpDown,
  Zap,
  FlaskConical,
  KeyRound,
  Leaf,
  Cpu,
  Shield,
  RadioTower,
  LogOut,
  Boxes,
  DoorClosed,
  Biohazard,
  LockKeyhole,
  type IconNode,
} from 'lucide';
import { svg } from './icons';

const emblems: Record<string, IconNode> = {
  LczClassDSpawn: LockKeyhole,
  LczGreenhouse: Leaf,
  LczGreenhouse2: Leaf,
  HczServers: Server,
  HczTesla: Zap,
  Hcz079: Cpu,
  HczWarhead: Radiation,
  EzGateA: DoorOpen,
  EzGateB: DoorOpen,
  EzIntercom: RadioTower,
  EzEvacShelter: Shield,
  Lcz914: Boxes,
  LczArmory: Shield,
  HczArmory: Shield,
  HczCheckpointA: ArrowUpDown,
  HczCheckpointB: ArrowUpDown,
  HczCheckpointC: ArrowUpDown,
  LczCheckpointA: KeyRound,
  LczCheckpointB: KeyRound,
  LczCheckpointC: KeyRound,
  HczCheckpointToEntranceZone: KeyRound,
  Lcz173: FlaskConical,
};
function symbol(r: Room) {
  return emblems[r.name] ?? (r.name.match(/\d+/) ? Biohazard : DoorClosed);
}
function shell(r: Room) {
  if (r.name === 'Unnamed') return '';
  if (r.name.includes('Checkpoint') || r.name.includes('Gate'))
    return 'M-6 -4.5H6V4.5H-6Z';
  if (r.name.includes('Armory') || r.name === 'LczClassDSpawn')
    return 'M-6 -5H3L6 -2V5H-6Z';
  if (r.name === 'HczTesla' || r.name === 'LczAirlock') return 'M-3 -3H3V3H-3Z';
  if (r.name === 'HczWarhead' || r.name === 'Lcz914' || r.name === 'Lcz330')
    return 'M-3 -6H3L6 -3V3L3 6H-3L-6 3V-3Z';
  return 'M-5 -5H5V5H-5Z';
}
const pt = (x: number, y: number) => x.toFixed(2) + ' ' + y.toFixed(2);
export function draw(
  data: Geometry,
  projections: Map<Zone, Projection>,
  zoom: number,
  access: Record<Zone, Access>,
) {
  const plan = document.getElementById('plan')!;
  const labels = document.getElementById('labels')!;
  const overview = projections.size > 1;
  const nodes: string[] = [],
    words: string[] = [];
  const tag = (
    x: number,
    y: number,
    cls: string,
    content: string,
    attrs = '',
  ) =>
    words.push(
      `<span class="${cls}" style="left:${x}px;top:${y}px" ${attrs}>${content}</span>`,
    );
  for (const [zone, p] of projections) {
    const { box, scale, left, top } = p;
    const closed = access[zone] === 'closed';
    const modifier = closed ? ' closed' : '';
    if (closed)
      nodes.push(
        `<rect class="exclusion" x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}"/>`,
      );
    const side = scale * 15 * zoom;
    const rooms = data.rooms.filter((r) => r.zone === zone);
    const label = overview && zoom < 1.6;
    if (label) {
      const { x, y, w, h } = box;
      nodes.push(`<path class="boundary" d="M${pt(x, y + h)}v${-h}h${w}"/>`);
      const title =
        w < zoneTitle[zone].length * 9 + 12 ? shortZone[zone] : zoneTitle[zone];
      const note =
        zone === 'Surface'
          ? ` <span>(${tr('I was lazy', 'мені було ліньки', 'мне было лень')})</span>`
          : '';
      const labelWidth = note && h < 150 ? w - 46 : w;
      const stacked = note && labelWidth < 190;
      tag(
        x + labelWidth / 2,
        y + (stacked ? 14 : Math.min(22, h * 0.085)),
        'zone-name' + modifier + (stacked ? ' stacked' : ''),
        title + note,
      );
    }
    const transform = `translate(${left},${top}) scale(${scale})`;
    if (zone === 'Surface') {
      const marks = data.landmarks;
      nodes.push(`<g transform="${transform}" class="outside">`);
      for (const m of marks) {
        const point = project(m, p);
        const icon =
          m.name === 'Escape'
            ? LogOut
            : m.name === 'Warhead'
              ? Radiation
              : ArrowUpDown;
        nodes.push(
          `<circle cx="${m.x}" cy="${-m.z}" r="11"/><circle cx="${m.x}" cy="${-m.z}" r="7"/>`,
        );
        if (side >= 6)
          tag(
            point.x,
            point.y,
            'place outdoor' +
              (m.name.startsWith('Gate') && side < 20 ? ' above' : ''),
            svg(icon, side < 29 ? 11 : 16) + `<b>${landmarkName(m.name)}</b>`,
          );
      }
      nodes.push('</g>');
      continue;
    }
    const byId = new Map(rooms.map((r) => [r.id, r]));
    const links: string[] = [],
      joints: string[] = [],
      blocks: string[] = [],
      details: string[] = [];
    for (const [from, to] of data.links) {
      const a = byId.get(from),
        b = byId.get(to);
      if (!a || !b) continue;
      links.push('M' + pt(a.x, -a.z) + 'L' + pt(b.x, -b.z));
      const x = (a.x + b.x) / 2,
        y = -(a.z + b.z) / 2;
      joints.push(
        `M${pt(x, y)}` +
          (Math.abs(a.x - b.x) > Math.abs(a.z - b.z)
            ? 'm0 -2.35v4.7'
            : 'm-2.35 0h4.7'),
      );
    }
    for (const r of rooms) {
      const path = shell(r);
      if (!path) continue;
      const turn = r.angle || 0;
      blocks.push(
        `<path d="${path}" transform="translate(${r.x} ${-r.z}) rotate(${turn})"/>`,
      );
      const point = project(r, p);
      const name = displayName(r);
      const focus = !!emblems[r.name] || r.name.match(/\d+/);
      const hide = side < 36 && !focus;
      const title = side >= 63 ? name : compactName(r);
      const wide = side >= 64 || (side >= 34 && title.length < 6);
      if (!hide && side > 20) {
        const showText = wide && (title.length < side / 5.5 || side > 62);
        tag(
          point.x,
          point.y,
          'place' +
            modifier +
            (focus ? '' : ' minor') +
            (side < 53 ? ' compact' : ''),
          ((showText && side >= 75) || !showText
            ? svg(symbol(r), side >= 50 ? 15 : 11)
            : '') + (showText ? `<b>${title}</b>` : ''),
          `data-focus-room="${r.id}" title="${name}"`,
        );
      }
      if (side > 45) details.push(`<path d="M${pt(r.x - 2, -r.z + 3)}h4"/>`);
    }
    const line = links.join('');
    nodes.push(`<g transform="${transform}" class="network${modifier}">
 <path class="shadow" d="${line}"/>
 <path class="wall" d="${line}"/>
 <g class="chamber">${blocks.join('')}</g>
 <path class="floor" d="${line}"/>
 <g class="inset">${details.join('')}</g>
 <path class="door" d="${joints.join('')}"/>
 </g>`);
  }
  plan.innerHTML = nodes.join('');
  labels.innerHTML = words.join('');
}
