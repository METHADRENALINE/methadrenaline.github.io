import { Heart } from 'lucide';
import { language, tr, unitName, type Language } from '../lib/i18n.ts';
import {
  group,
  portrait,
  roleName,
  roomName,
  shortZone as zones,
  type Room,
  type Unit,
} from '../lib/model';
import { displayName } from '../lib/plan';
import { get, setText, svg } from './icons';

const list = get('roster-list');

const rows = new Map<number, ReturnType<typeof createRow>>();
let rosterLanguage: Language | undefined;

export function location(room?: Room) {
  if (!room) return roomName();
  const zone = zones[room.zone];
  const name = displayName(room);
  return name === zone ? zone : zone + ' · ' + name;
}

function createRow(id: number) {
  const row = document.createElement('button');
  row.className = 'unit-row';
  row.dataset.unit = String(id);
  row.innerHTML = `
    <img class="unit-portrait" width="40" height="40" alt="" draggable="false">
    <span class="unit-text">
      <span class="unit-title"><strong></strong><span></span></span>
      <span class="unit-location"></span>
    </span>
    <span class="unit-health">${svg(Heart, 14)}<span></span></span>`;
  const name = row.querySelector('strong')!;
  const image = row.querySelector('img')!;
  const role = row.querySelector('.unit-title span')!;
  const place = row.querySelector('.unit-location')!;
  const hp = row.querySelector('.unit-health span')!;
  let previousRole = '';
  let color = '';

  function update(unit: Unit, room: Room | undefined, selected: boolean) {
    if (previousRole !== unit.role || rosterLanguage !== language) {
      setText(name, unitName(id));
      setText(role, roleName(unit.role));
    }
    if (previousRole !== unit.role) {
      previousRole = unit.role;
      const art = portrait(unit.role);
      if (art) image.src = '/portraits/' + art + '.webp';
      else image.removeAttribute('src');
      row.toggleAttribute(
        'data-dark',
        unit.role === 'FacilityGuard' || unit.role === 'NtfCaptain',
      );
    }
    if (color !== unit.color) {
      color = unit.color;
      row.style.setProperty('--role', color);
    }
    if (row.ariaPressed !== String(selected))
      row.ariaPressed = String(selected);
    setText(place, location(room));
    hp.parentElement!.hidden = unit.maxHp <= 0;
    setText(hp, String(unit.hp));
  }
  return { row, update };
}

export function personnel(
  units: Unit[],
  rooms: Map<number, Room>,
  selected: number | undefined,
) {
  if (rosterLanguage !== language)
    list.dataset.empty = tr(
      'No units in view',
      'Немає видимих ботів',
      'Нет видимых ботов',
    );
  const visible = new Set(units.map((unit) => unit.id));
  for (const [id, entry] of rows) {
    if (visible.has(id)) continue;
    entry.row.remove();
    rows.delete(id);
  }
  const order = [...units].sort(
    (a, b) => group(a.role) - group(b.role) || a.id - b.id,
  );
  const focused = document.activeElement;
  let next = list.firstElementChild;
  for (const unit of order) {
    let entry = rows.get(unit.id);
    if (!entry) {
      entry = createRow(unit.id);
      rows.set(unit.id, entry);
    }
    entry.update(unit, rooms.get(unit.room), selected === unit.id);
    if (entry.row !== next) list.insertBefore(entry.row, next);
    next = entry.row.nextElementSibling;
  }
  rosterLanguage = language;
  if (
    focused instanceof HTMLElement &&
    list.contains(focused) &&
    document.activeElement !== focused
  )
    focused.focus({ preventScroll: true });
}
