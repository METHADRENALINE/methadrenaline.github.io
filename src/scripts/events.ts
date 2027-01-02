import {
  Activity,
  ArrowRightLeft,
  Biohazard,
  Brain,
  Crosshair,
  DoorOpen,
  Eye,
  Footprints,
  Flame,
  HeartPulse,
  KeyRound,
  MapPin,
  Package,
  Radiation,
  RefreshCw,
  Shield,
  Skull,
  Siren,
  Swords,
  Target,
  Trophy,
  Unplug,
  UserPlus,
  Users,
  Zap,
} from 'lucide';
import {
  categoryLabel,
  describe,
  matches,
  subjectPrefix,
} from '../lib/journal';
import { tr, unitName } from '../lib/i18n.ts';
import { before } from '../lib/replay';
import { ui } from '../lib/interface';
import {
  clock,
  roleName,
  roleColor,
  roomName,
  shortZone,
  zones,
  type Incident,
  type Room,
} from '../lib/model';
import { get, svg } from './icons';

const log = get('log');
const pause = get<HTMLButtonElement>('pause');
const focus = get<HTMLButtonElement>('log-unit');
const categories = get('categories');
const icons = {
  result: Trophy,
  ability: Zap,
  hit: Target,
  kill: Crosshair,
  death: Skull,
  escape: DoorOpen,
  attempt: Footprints,
  warhead: Radiation,
  spawn: UserPlus,
  trigger: Eye,
  rage: Flame,
  revive: HeartPulse,
  pocket: DoorOpen,
  pocketEscape: DoorOpen,
  zone: Footprints,
  elevator: ArrowRightLeft,
  access: KeyRound,
  pickup: Package,
  modify: Swords,
  refine: RefreshCw,
  perk: Zap,
  spot: Eye,
  pursuit: Footprints,
  panic: Siren,
  avoid096: Shield,
  retreat: Footprints,
  goal: Brain,
  restrain: Shield,
  release: Unplug,
  bracelet: Siren,
  virus: Biohazard,
  wave: Users,
  decon: Biohazard,
  generator: Zap,
  chaos: Zap,
};

function label(text: string, name: string) {
  const node = document.createElement('span');
  node.className = name;
  node.textContent = text;
  return node;
}

function unit(id: number, role: string, showRole = true) {
  const node = document.createElement('button');
  const name = unitName(id);
  node.className = 'incident-unit';
  node.textContent = name;
  node.dataset.logUnit = String(id);
  node.setAttribute(
    'aria-label',
    tr('Filter events for ', 'Показати події для ', 'Показать события для ') +
      name,
  );
  node.title = roleName(role);
  if (showRole && role.startsWith('Scp')) node.append(' (' + node.title + ')');
  node.style.color = roleColor(role);
  return node;
}

function row(item: Incident, location?: Room) {
  const line = document.createElement('div');
  line.className = 'incident';
  if (jump) line.dataset.at = String(item.time);
  const icon = label('', 'incident-icon');
  icon.dataset.kind = item.type;
  icon.innerHTML = svg(icons[item.type as keyof typeof icons] ?? Activity, 15);
  const detail = label('', 'incident-text');
  const { actor, target, role, victim } = item;
  const { action, details } = describe(item);
  if (actor) {
    detail.append(
      subjectPrefix(item),
      unit(actor, role, item.type !== 'spawn'),
      ' ',
    );
  } else if (target) detail.append(unit(target, victim), ' ');
  detail.append(action);
  if (actor && target) detail.append(' ', unit(target, victim));
  if (item.type === 'spawn') {
    const spawned = label(roleName(role), 'incident-role');
    spawned.style.color = roleColor(role);
    detail.append(' ', spawned);
  }
  if (details.length)
    detail.append(label(details.join(' \u00b7 '), 'incident-detail'));
  const stamp = jump
    ? document.createElement('button')
    : document.createElement('span');
  stamp.className = 'incident-time';
  stamp.textContent = clock(item.time);
  if (jump)
    stamp.title = tr('Go to event', 'Перейти до події', 'Перейти к событию');
  line.append(stamp, icon, detail);
  if (location) {
    const place = document.createElement('button');
    const name = roomName(location);
    place.className = 'incident-room';
    place.innerHTML = svg(MapPin, 13);
    const caption =
      location.zone === 'Surface'
        ? name
        : shortZone[location.zone] + ' · ' + name;
    place.append(label(caption, 'room-label'));
    place.title =
      location.zone === 'Surface' ? name : zones[location.zone] + ' · ' + name;
    place.dataset.focusRoom = String(location.id);
    place.setAttribute(
      'aria-label',
      tr('Locate ', 'Показати на мапі · ', 'Показать на карте · ') +
        place.title,
    );
    line.append(place);
  }
  return line;
}

const page = 100;
const older = document.createElement('button');
older.className = 'earlier';
let latest: Incident[] = [];
let frozen: Incident[] | undefined;
let filtered: Incident[] = [];
let rooms = new Map<number, Room>();
let category = 'All';
let unitId: number | undefined;
let rendered = 0;
let jump: ((time: number) => void) | undefined;
let at = 0,
  anchor = -2,
  start = 0;
const newer = document.createElement('button');
newer.className = 'earlier';
function windowAt(index: number) {
  start = Math.max(0, Math.min(index - 35, filtered.length - page));
  rendered = Math.min(start + page, filtered.length);
  newer.textContent = tr(
    'Earlier events',
    'Попередні події',
    'Предыдущие события',
  );
  older.textContent = tr('Later events', 'Наступні події', 'Следующие события');
  newer.hidden = start === 0;
  older.hidden = rendered >= filtered.length;
  log.replaceChildren(newer, rows(filtered.slice(start, rendered)), older);
  if (!filtered.length)
    log.append(
      label(
        tr('No matching events', 'Таких подій немає', 'Таких событий нет'),
        'journal-note',
      ),
    );
}
newer.onclick = () => {
  setPaused(true);
  windowAt(start - 55);
  log.scrollTop = log.scrollHeight - log.clientHeight;
};
export function replayEvents(
  all: Incident[],
  locations: Map<number, Room>,
  go: (time: number) => void,
) {
  jump = go;
  at = 0;
  latest = all;
  rooms = locations;
  refresh();
}
export function eventTime(time: number, force = false) {
  at = time;
  if (!jump || frozen) return;
  const i = before(filtered, at, (e) => e.time) - 1;
  if (i === anchor && !force) return;
  anchor = i;
  if (force || i < start || i >= rendered) windowAt(Math.max(0, i));
  log.querySelector('.current')?.classList.remove('current');
  if (i < 0) {
    log.scrollTop = 0;
    return;
  }
  const element = log.children[i - start + 1] as HTMLElement | undefined;
  if (!element) return;
  element.classList.add('current');
  const offset =
    element.getBoundingClientRect().top - log.getBoundingClientRect().top;
  if (force || offset < 0 || offset + element.offsetHeight > log.clientHeight)
    log.scrollTop += offset - log.clientHeight * 0.28;
}

function rows(items: Incident[]) {
  const fragment = document.createDocumentFragment();
  for (const item of items) fragment.append(row(item, rooms.get(item.room)));
  return fragment;
}

function nextPage() {
  const batch = filtered.slice(rendered, rendered + page);
  older.before(rows(batch));
  rendered += batch.length;
  older.hidden = rendered === filtered.length;
}

function accepts(item: Incident) {
  return matches(item, category, unitId);
}

function renderLog() {
  log.replaceChildren(rows(filtered.slice(0, rendered)), older);
  older.hidden = rendered === filtered.length;
  if (!rendered)
    log.append(
      label(
        (frozen ?? latest).length
          ? tr(
              'No matching events',
              'За цими фільтрами подій немає',
              'По этим фильтрам событий нет',
            )
          : tr('No events yet', 'Подій поки немає', 'Событий пока нет'),
        'journal-note',
      ),
    );
}

function refresh() {
  filtered = (frozen ?? latest).filter(accepts);
  if (jump) {
    if (frozen) windowAt(Math.max(anchor, 0));
    else eventTime(at, true);
    return;
  }
  rendered = Math.min(page, filtered.length);
  renderLog();
  log.scrollTop = 0;
}

function setCategory(name: string) {
  category = name;
  for (const b of categories.querySelectorAll('button'))
    b.setAttribute('aria-pressed', String(b.dataset.category === name));
}

function setPaused(paused: boolean) {
  frozen = paused ? latest.slice() : undefined;
  pause.setAttribute('aria-pressed', String(paused));
  pauseLabel();
}

function pauseLabel() {
  pause.title = frozen
    ? tr(
        'Resume log',
        'Відновити оновлення журналу',
        'Возобновить обновление журнала',
      )
    : ui('pause');
  pause.setAttribute('aria-label', pause.title);
}

function focusLabel() {
  focus.hidden = !unitId;
  if (unitId) {
    const name = unitName(unitId);
    focus.querySelector('span')!.textContent = name;
    focus.title = tr(
      'Clear ' + name + ' filter',
      'Скинути фільтр «' + name + '»',
      'Сбросить фильтр «' + name + '»',
    );
    focus.setAttribute('aria-label', focus.title);
  }
}

export function focusLog(id?: number) {
  unitId = id;
  focusLabel();
  refresh();
}

export function translateLog() {
  for (const button of categories.querySelectorAll('button'))
    button.textContent = categoryLabel(button.dataset.category!);
  older.textContent = tr(
    'Show earlier events',
    'Показати попередні події',
    'Показать предыдущие события',
  );
  pauseLabel();
  focusLabel();
  if (jump) {
    refresh();
    return;
  }
  const top = log.getBoundingClientRect().top;
  const index =
    log.scrollTop > 0
      ? Array.from(log.children).findIndex(
          (child) => child.getBoundingClientRect().bottom > top,
        )
      : -1;
  const anchor = log.children[index]?.getBoundingClientRect().top;
  renderLog();
  if (anchor !== undefined)
    log.scrollTop += log.children[index].getBoundingClientRect().top - anchor;
}

export function resetLog() {
  jump = undefined;
  anchor = -2;
  older.textContent = tr(
    'Show earlier events',
    'Показати попередні події',
    'Показать предыдущие события',
  );
  latest = [];
  rooms = new Map();
  setPaused(false);
  setCategory('All');
  focusLog();
}

older.onclick = () => {
  if (jump) {
    setPaused(true);
    windowAt(rendered + 30);
    log.scrollTop = 0;
  } else nextPage();
};
focus.onclick = () => focusLog();
categories.onclick = (event) => {
  const name = (event.target as HTMLElement).dataset.category;
  if (name && category !== name) {
    setCategory(name);
    refresh();
  }
};
log.onclick = (event) => {
  const id = (event.target as HTMLElement).dataset.logUnit;
  if (id) {
    focusLog(Number(id));
    return;
  }
  const element = event.target as HTMLElement;
  const time = element.closest<HTMLElement>('[data-at]')?.dataset.at;
  if (jump && time && !element.closest('[data-focus-room]')) {
    anchor = -2;
    setPaused(false);
    jump(Number(time));
  }
};
pause.onclick = () => {
  setPaused(!frozen);
  if (!frozen) refresh();
};

export function events(
  items: Incident[],
  locations: Map<number, Room>,
  append = false,
) {
  rooms = locations;
  if (!append) {
    latest = items;
    if (!frozen) refresh();
    return;
  }
  latest.unshift(...items);
  if (frozen) return;
  const incoming = items.filter(accepts);
  if (!incoming.length) return;
  if (!rendered) return refresh();
  const offset = log.scrollTop > 0 ? log.scrollHeight - log.scrollTop : 0;
  filtered.unshift(...incoming);
  log.prepend(rows(incoming));
  rendered += incoming.length;
  if (offset) log.scrollTop = log.scrollHeight - offset;
  else {
    while (rendered > page) {
      older.previousElementSibling!.remove();
      rendered--;
    }
    older.hidden = rendered === filtered.length;
  }
}
