import {
  CalendarDays,
  Clock3,
  Crosshair,
  DoorOpen,
  FilterX,
  Radiation,
  Trophy,
  Users,
  Play,
  ChevronRight,
  CalendarClock,
  RefreshCw,
} from 'lucide';
import { language, tr, unitName } from '../lib/i18n';
import { ui } from '../lib/interface';
import { clock, localized, portrait, roleName } from '../lib/model';
import { matchCards, localDate, type Card } from '../lib/replay';
import { get, svg } from './icons';
import { api } from './api';

const box = get('history');
const teams = localized({
  scp: 'SCP',
  foundation: ['Foundation', 'Фонд', 'Фонд'],
  chaos: ['Chaos Insurgency', 'Повстанці Хаосу', 'Повстанцы Хаоса'],
  draw: ['Stalemate', 'Нічия', 'Ничья'],
});
export const winnerName = (c: Card['winner']) => teams[c];
export const names = localized({
  kills: ['Kills', 'Вбивства', 'Убийства'],
  participants: ['Participants', 'Учасники', 'Участники'],
  escapes: ['Escapes', 'Втечі', 'Побеги'],
  duration: ['Duration', 'Тривалість', 'Длительность'],
  warhead: ['Detonated', 'Підірвано', 'Взорвана'],
  idle: ['Intact', 'Без вибуху', 'Без взрыва'],
  date: ['Date', 'Дата', 'Дата'],
  newest: ['Newest first', 'Спочатку нові', 'Сначала новые'],
  oldest: ['Oldest first', 'Спочатку старі', 'Сначала старые'],
  long: ['Longest first', 'Спочатку довгі', 'Сначала длинные'],
  bloody: ['Most kills', 'Найбільше вбивств', 'Больше убийств'],
  week: ['Last 7 days', 'Останні 7 днів', 'Последние 7 дней'],
  loading: ['Loading rounds…', 'Завантаження раундів…', 'Загрузка раундов…'],
  all: ['All', 'Усі', 'Все'],
  reset: ['Reset filters', 'Скинути фільтри', 'Сбросить фильтры'],
  mvp: [
    'Most enemy kills',
    'Найбільше вбитих ворогів',
    'Больше всего убитых врагов',
  ],
  retry: ['Try again', 'Спробувати ще раз', 'Повторить'],
  unavailable: [
    'Replays unavailable',
    'Повтори недоступні',
    'Повторы недоступны',
  ],
  empty: [
    'No completed rounds yet',
    'Завершених раундів ще немає',
    'Завершённых раундов пока нет',
  ],
  none: ['No matching rounds', 'Таких раундів немає', 'Таких раундов нет'],
  open: ['Watch replay', 'Переглянути повтор', 'Смотреть повтор'],
});
export const escapeText = (s: string) =>
  s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
let dates: Intl.DateTimeFormat, hours: Intl.DateTimeFormat;
let locale = '';
export function stamp(when: string, elapsed = 0) {
  if (locale !== language) {
    locale = language;
    dates = new Intl.DateTimeFormat(language, {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    });
    hours = new Intl.DateTimeFormat(language, {
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    });
  }
  return dates.format(Date.parse(when) + elapsed * 1000);
}
export function timeRange(c: Pick<Card, 'started' | 'duration'>) {
  const end = Date.parse(c.started) + Math.round(c.duration * 1000);
  const start = stamp(c.started);
  return (
    start +
    ' → ' +
    (localDate(c.started) === localDate(new Date(end).toISOString())
      ? hours.format(end)
      : dates.format(end))
  );
}
export async function fetchHistory<T>(part: string, signal: AbortSignal) {
  const response = await fetch(`${api}/history${part}`, {
    signal,
    cache: 'no-store',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
  });
  if (!response.ok) throw new Error(String(response.status));
  return (await response.json()) as T;
}
function card(c: Card) {
  const art =
    c.winner === 'chaos'
      ? 'Chaos'
      : c.winner === 'foundation'
        ? 'Ntf'
        : c.winner === 'draw'
          ? 'FacilityGuard'
          : (portrait(
              c.featured ?? c.scps.find((r) => r !== 'Scp079') ?? 'Scp173',
            ) ?? 'Scp173');
  const name = winnerName(c.winner);
  const period = timeRange(c);
  const lineup = c.scps
    .map((r) => {
      const face = portrait(r);
      const title = escapeText(roleName(r));
      return face
        ? `<img loading="lazy" src="/portraits/${face}.webp" width="28" height="28" title="${title}" alt="${title}">`
        : '';
    })
    .join('');
  const metric = (
    icon: Parameters<typeof svg>[0],
    label: string,
    value: string | number,
  ) =>
    `<span title="${label}">${svg(icon, 15)}<span>${label}</span><b>${value}</b></span>`;
  return `<a class="round-card" href="?round=${encodeURIComponent(c.id)}" data-team="${c.winner}" aria-label="${names.open} · ${name} · ${period}">
 <div class="round-banner">
 <img class="champion" src="/portraits/${art}.webp" width="121" height="121" alt="">
 <time>${svg(CalendarDays, 14)} ${period}</time>
 <strong>${name}</strong>
 <span>${svg(Clock3, 14)} ${clock(c.duration)} <i></i> ${svg(Radiation, 15)} ${c.warhead ? names.warhead : names.idle}</span>
 </div>
 <div class="round-metrics">${metric(Users, names.participants, c.participants)}${metric(Crosshair, names.kills, c.kills)}${metric(DoorOpen, names.escapes, c.escapes)}</div>
 <div class="round-foot"><div class="lineup">${lineup}</div>
 ${c.mvp ? `<span title="${names.mvp}">${svg(Trophy, 14)} ${unitName(c.mvp)}</span>` : ''}
 <b title="${names.open}">${svg(Play, 15)}</b></div></a>`;
}
const filters = { winner: '', day: '', length: '', order: 'new' };
let cards: Card[] | null = null;
let count = 18,
  failed = false;
function options(items: Record<string, string>, active: string) {
  return Object.entries(items)
    .map(
      ([v, label]) =>
        `<option value="${escapeText(v)}" ${active === v ? 'selected' : ''}>${escapeText(label)}</option>`,
    )
    .join('');
}
function results() {
  if (!cards) return;
  const { winner, day, length, order } = filters;
  const current = matchCards(cards, winner, day, length, order);
  const target = get('cards');
  get('round-count').textContent = String(current.length);
  get('reset-history').hidden = !(day || winner || length || order !== 'new');
  target.innerHTML =
    current.slice(0, count).map(card).join('') ||
    `<p class="archive-note">${cards.length ? names.none : names.empty}</p>`;
  get('more-rounds').hidden = current.length <= count;
}
export function translateHistory() {
  const heading = ui('history');
  document.title = heading + ' | NPC Logger';
  const title = `<div class="archive-heading"><h1>${heading}<small id="round-count"></small></h1><span>${svg(CalendarClock, 16)}${names.week}</span></div>`;
  if (!cards) {
    box.innerHTML =
      title +
      `<p class="archive-note" role="status">${failed ? names.unavailable : names.loading}${failed ? `<button id="retry-history">${svg(RefreshCw)}${names.retry}</button>` : ''}</p>`;
    return;
  }
  const dayFormat = new Intl.DateTimeFormat(language, {
    month: 'long',
    day: 'numeric',
  });
  const days = Object.fromEntries(
    [...cards]
      .sort((a, b) => b.started.localeCompare(a.started))
      .map((c) => [
        localDate(c.started),
        dayFormat.format(new Date(c.started)),
      ]),
  );
  if (filters.day && !days[filters.day]) filters.day = '';
  if (filters.winner && !cards.some((c) => c.winner === filters.winner))
    filters.winner = '';
  const select = (
    key: keyof typeof filters,
    label: string,
    items: Record<string, string>,
  ) =>
    `<select aria-label="${label}" data-filter="${key}">${options(items, filters[key])}</select>`;
  const minute = tr('min', 'хв', 'мин');
  box.innerHTML =
    title +
    `<div class="archive-filters">
 <div class="teams">${['', ...Object.keys(teams).filter((k) => cards!.some((c) => c.winner === k))].map((k) => `<button data-team="${k}" aria-pressed="${filters.winner === k}">${k ? winnerName(k as Card['winner']) : names.all}</button>`).join('')}</div>
 <div class="pickers"><button id="reset-history" title="${names.reset}" aria-label="${names.reset}" class="tool">${svg(FilterX, 17)}</button>
 ${select('day', names.date, { '': tr('All dates', 'Усі дати', 'Все даты'), ...days })}
 ${select('length', names.duration, { '': names.duration, short: `< 15 ${minute}`, medium: `15 – 20 ${minute}`, long: `20+ ${minute}` })}
 ${select('order', tr('Sort', 'Сортування', 'Сортировка'), { new: names.newest, old: names.oldest, duration: names.long, kills: names.bloody })}</div></div>
 <div id="cards"></div>
 <button id="more-rounds">${tr('More rounds', 'Ще раунди', 'Ещё раунды')} ${svg(ChevronRight)}</button>`;
  results();
}
let currentLoad: AbortController | undefined;
let refreshTimer = 0;
export function stopHistory() {
  clearTimeout(refreshTimer);
  currentLoad?.abort();
}
export async function historyPage() {
  stopHistory();
  const request = new AbortController();
  currentLoad = request;
  failed = false;
  translateHistory();
  async function refresh() {
    try {
      if (document.hidden && cards) return;
      const next = await fetchHistory<Card[]>('', request.signal);
      if (request.signal.aborted) return;
      if (
        cards?.length === next.length &&
        next.every((c, i) => cards![i].id === c.id)
      )
        return;
      cards = next;
      failed = false;
    } catch {
      if (request.signal.aborted || cards) return;
      failed = true;
    } finally {
      if (!request.signal.aborted)
        refreshTimer = window.setTimeout(refresh, 60000);
    }
    translateHistory();
  }
  await refresh();
}
box.onchange = (event) => {
  const input = event.target as HTMLSelectElement;
  const key = input.dataset.filter as keyof typeof filters;
  if (key) {
    filters[key] = input.value;
    count = 18;
    results();
  }
};
box.onclick = (event) => {
  const b = (event.target as HTMLElement).closest('button');
  if (!b) return;
  if (b.id === 'retry-history') {
    void historyPage();
    return;
  }
  if (b.id === 'more-rounds') {
    count += 18;
    results();
    return;
  }
  count = 18;
  if (b.id === 'reset-history') {
    Object.assign(filters, {
      winner: '',
      day: '',
      length: '',
      order: 'new',
    });
    translateHistory();
  } else if (b.dataset.team !== undefined) {
    filters.winner = b.dataset.team;
    box
      .querySelectorAll<HTMLButtonElement>('.teams button')
      .forEach((x) => (x.ariaPressed = String(x === b)));
    results();
  }
};
