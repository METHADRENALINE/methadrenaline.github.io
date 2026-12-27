import { api } from './api';
import './hover';
import { setupLanguage } from './language';
import { ui } from '../lib/interface';
import {
  facility,
  choose,
  switchArea,
  highlight,
  plot,
  locate,
  updateAccess,
  translateMap,
} from './map';
import { deadmanStatus, deconStatus } from '../lib/zones';
import { events, focusLog, resetLog, translateLog } from './events';
import { personnel } from './personnel';
import { showProfile } from './profile';
import { get, fill, setText } from './icons';
import {
  groups,
  roleColors,
  group,
  clock,
  matchesUnit,
  unitQuery,
  warheads,
  type Frame,
  type Incident,
  type Geometry,
  type Room,
  type Unit,
} from '../lib/model';
import type { Area } from '../lib/plan';

const legend = get('legend'),
  roster = get('roster-list'),
  status = get('status'),
  notice = get('notice'),
  systems = get('systems'),
  decon = get('decontamination'),
  deadman = get('deadman'),
  alarm = get('warhead');
const input = document.querySelector<HTMLInputElement>('#searchbar input')!;
let rooms = new Map<number, Room>(),
  landmarks: Geometry['landmarks'] = [],
  round = '',
  units: Unit[] = [],
  selected: number | undefined,
  faction: number | undefined;
let hovering: number | undefined;
function setStatus(state: Frame['state'], force = false) {
  if (!force && status.dataset.state === state) return;
  status.dataset.state = state;
  setText(status.querySelector('span')!, ui(state));
  const active = state === 'live' || state === 'ended';
  notice.hidden = active;
  get('facility').classList.toggle('idle', !active);
  get('clock').parentElement!.hidden = systems.hidden = !active;
  if (!active) {
    setText(notice.querySelector('strong')!, ui(`${state}Title`));
    setText(
      notice.querySelector('span')!,
      state === 'connecting' ? '' : ui(`${state}Note`),
    );
  }
}
function filters() {
  const sums = groups.map(() => 0);
  const colors = groups.map(() => '');
  for (const u of units) {
    const i = group(u.role);
    sums[i]++;
    colors[i] ||= u.color;
    roleColors[u.role] = u.color;
  }
  if (faction !== undefined && !sums[faction]) faction = undefined;
  fill(
    legend,
    groups
      .map((name, i) =>
        sums[i]
          ? `<button data-group="${i}" aria-pressed="${faction === i}"><i style="color:${colors[i]}"></i>${name} <b>${sums[i]}</b></button>`
          : '',
      )
      .join(''),
  );
}
function render() {
  const q = unitQuery(input.value);
  const shown = units.filter((u) => {
    if (faction !== undefined && group(u.role) !== faction) return false;
    return !q || matchesUnit(q, u, rooms.get(u.room));
  });
  if (selected && !shown.some((u) => u.id === selected)) selected = undefined;
  setText(get('count'), String(shown.length));
  plot(shown, selected);
  personnel(shown, rooms, selected);
  showProfile(
    round,
    selected ? shown.find((u) => u.id === selected) : undefined,
    rooms,
    landmarks,
  );
}
type Packet = Pick<Frame, 'state' | 'round'> &
  Partial<Frame & Geometry> & { newEvents?: Incident[] };
let current: Packet = { state: 'connecting', round: '' };
function update(frame: Packet) {
  current = frame;
  indicators(frame);
  if (round !== frame.round || frame.rooms) {
    if (round !== frame.round) {
      selected = hovering = faction = undefined;
      input.value = '';
      resetLog();
      roster.scrollTop = 0;
    }
    round = frame.round;
    landmarks = frame.landmarks ?? [];
    rooms = new Map(frame.rooms?.map((r) => [r.id, r]));
    facility(
      frame.rooms && frame.links && frame.landmarks
        ? { rooms: frame.rooms, links: frame.links, landmarks: frame.landmarks }
        : undefined,
      rooms,
      frame,
    );
  } else updateAccess(frame);
  units = frame.units ?? [];
  filters();
  render();
  if (frame.events) events(frame.events, rooms);
  else if (frame.newEvents) events(frame.newEvents, rooms, true);
}
function indicators(frame: Packet, force = false) {
  setStatus(frame.state, force);
  if (frame.units && frame.elapsed !== undefined && frame.warhead) {
    setText(get('clock'), clock(frame.elapsed));
    if (alarm.dataset.status !== frame.warhead)
      alarm.dataset.status = frame.warhead;
    setText(
      alarm.querySelector('span:last-child')!,
      warheads[frame.warhead] ?? ui('unknown'),
    );
    const state = frame.decontamination ?? 'unknown';
    if (decon.dataset.status !== state) decon.dataset.status = state;
    decon.classList.toggle(
      'urgent',
      state === 'active' &&
        frame.decontaminationRemaining != null &&
        frame.decontaminationRemaining <= 60,
    );
    setText(decon.querySelector('span:last-child')!, deconStatus(frame));
    const phase = frame.deadman ?? 'unknown';
    const value = deadman.querySelector('span:last-child')!;
    if (force || deadman.dataset.status !== phase) {
      deadman.dataset.status = phase;
      if (phase === 'paused') {
        deadman.title = ui('deadmanPaused');
        value.setAttribute('aria-description', deadman.title);
      } else {
        deadman.removeAttribute('title');
        value.removeAttribute('aria-description');
      }
    }
    deadman.classList.toggle(
      'urgent',
      phase === 'countdown' &&
        frame.deadmanRemaining != null &&
        frame.deadmanRemaining <= 60,
    );
    setText(value, deadmanStatus(frame));
  }
}
setupLanguage(() => {
  indicators(current, true);
  filters();
  translateMap();
  render();
  translateLog();
});
const stream = new EventSource(`${api}/stream`);
stream.onmessage = (e) => update(JSON.parse(e.data));
stream.onerror = () => update({ state: 'offline', round: '' });
function select(id?: number, fromMap = false) {
  selected = id === selected ? undefined : id;
  focusLog(selected);
  const unit = units.find((u) => u.id === selected);
  const room = unit && rooms.get(unit.room);
  if (room && !fromMap) locate(room, unit);
  render();
  if (unit) {
    const row = roster.querySelector<HTMLElement>(`[data-unit="${selected}"]`);
    if (
      row &&
      (fromMap ||
        row.getBoundingClientRect().bottom >
          roster.getBoundingClientRect().bottom)
    )
      roster.scrollTop +=
        row.getBoundingClientRect().top -
        roster.getBoundingClientRect().top -
        roster.clientHeight / 2 +
        row.offsetHeight / 2;
    if (window.matchMedia('(max-width: 860px)').matches)
      get('profile').scrollIntoView({ block: 'nearest' });
  }
}
get('monitor').onclick = (e) => {
  const b = (e.target as Element).closest<HTMLElement>(
    'button,[data-focus-room]',
  );
  if (!b) {
    if ((e.target as Element).closest('#viewport')) select();
    return;
  }
  const { unit, zone, group, focusRoom } = b.dataset;
  if (unit) {
    const fromMap = !!b.closest('#markers');
    const id = fromMap ? choose(Number(unit)) : Number(unit);
    mark();
    select(id, fromMap);
    return;
  }
  if (zone) {
    selected = undefined;
    switchArea(zone as Area);
    render();
  }
  if (group) {
    faction = faction === Number(group) ? undefined : Number(group);
    filters();
    render();
  }
  if (focusRoom) {
    const room = rooms.get(Number(focusRoom));
    if (room) {
      selected = undefined;
      locate(room);
      render();
    }
  }
  if (b.id === 'release') select();
};
function mark(id?: number) {
  if (hovering === id) return;
  roster.querySelector('.lit')?.classList.remove('lit');
  hovering = id;
  if (id) roster.querySelector(`[data-unit="${id}"]`)?.classList.add('lit');
  highlight(id);
}
get('monitor').onpointerover = (e) => {
  if (e.pointerType === 'touch') return;
  const id = (e.target as Element).closest<HTMLElement>('[data-unit]')?.dataset
    .unit;
  mark(id ? Number(id) : undefined);
};
get('monitor').onpointerleave = () => mark();
const find = get('find');
function search(open: boolean) {
  get('searchbar').hidden = !open;
  find.setAttribute('aria-expanded', String(open));
  if (open) input.focus();
  else {
    input.value = '';
    render();
    find.focus();
  }
}
find.onclick = () => search(Boolean(get('searchbar').hidden));
get('close-search').onclick = () => search(false);
input.oninput = render;
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!get('searchbar').hidden) search(false);
    else select();
  }
});
