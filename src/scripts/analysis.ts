import {
  X,
  Play,
  Swords,
  ChartNoAxesColumn,
  Shield,
  Users,
  Trophy,
  ArrowDown,
  ArrowUp,
} from 'lucide';
import { abilityNames } from '../lib/journal';
import {
  clock,
  roleName,
  roleColor,
  roomName,
  modeName,
  localized,
  type Incident,
} from '../lib/model';
import { tr, unitName, language } from '../lib/i18n';
import { ui } from '../lib/interface';
import type { Manifest, Score } from '../lib/replay';
import { names, timeRange, winnerName, escapeText } from './history';
import { get, svg } from './icons';

const panel = get<HTMLDialogElement>('analysis');
const labels = localized({
  kills: ['Kills', 'Вбивства', 'Убийства'],
  deaths: ['Deaths', 'Смерті', 'Смерти'],
  damage: ['Damage', 'Шкода', 'Урон'],
  assists: ['Assists', 'Допомога', 'Помощь'],
  escapes: ['Escapes', 'Втечі', 'Побеги'],
  rooms: ['Rooms', 'Кімнати', 'Комнаты'],
});
const traits = localized({
  intelligence: ['Intelligence', 'Інтелект', 'Интеллект'],
  selfPreservation: ['Self preservation', 'Самозбереження', 'Самосохранение'],
  boldness: ['Boldness', 'Сміливість', 'Смелость'],
  curiosity: ['Curiosity', 'Допитливість', 'Любопытство'],
  reactionMs: ['Reaction', 'Реакція', 'Реакция'],
  aimError: ['Aim error', 'Похибка', 'Разброс'],
});
export function closeSummary() {
  panel.close();
  panel.onclick = null;
  panel.replaceChildren();
}
export function summary(
  data: Manifest,
  items: Incident[],
  seek: (t: number, id?: number, room?: number) => void,
) {
  const waves = items.filter((e) => e.type === 'wave');
  const standings = tr('Standings', 'Результати', 'Результаты');
  const snapshot = tr('Character', 'Характер', 'Характер');
  const fights = tr('Major fights', 'Найбільші сутички', 'Крупные бои');
  const reinforcements = tr('Reinforcements', 'Підкріплення', 'Подкрепления');
  const track = tr(
    'Watch this life',
    'Переглянути це життя',
    'Смотреть эту жизнь',
  );
  const name = tr('Participant', 'Учасник', 'Участник');
  const primary = (p: Score) =>
    [...p.roles].sort(
      (a, b) => b.kills - a.kills || b.end - b.start - (a.end - a.start),
    )[0]?.role ?? 'Spectator';
  let sort: keyof typeof labels | keyof typeof traits = 'kills',
    desc = true,
    view = 'stats';
  const rating = (p: Score) =>
    sort in labels
      ? p[sort as keyof typeof labels]
      : data.actors[p.id]?.traits?.[sort as keyof typeof traits];
  const show = (v: number, key: string) =>
    v.toLocaleString(language) +
    (key === 'reactionMs'
      ? tr(' ms', ' мс', ' мс')
      : key === 'aimError'
        ? '°'
        : key in traits
          ? '%'
          : '');
  panel.innerHTML = `<div class="summary-title"><div><h2>${ui('recap')}</h2><span>${timeRange(data)} · ${clock(data.duration)} · ${escapeText(modeName(data.mode, data.perks))}</span></div>
 <strong data-team="${data.winner}">${svg(Trophy)} ${winnerName(data.winner)}</strong>
 <button class="tool" aria-label="${ui('close')}" data-exit>${svg(X, 20)}</button></div>
 <div class="summary-tabs"><button data-view="stats">${svg(ChartNoAxesColumn)} ${standings}</button>
 <button data-view="traits">${svg(Shield)} ${snapshot}</button><button data-view="fights">${svg(Swords)} ${fights}</button>
 <button data-view="waves">${svg(Users)} ${reinforcements}</button></div>
 <div class="summary-body scroll"></div>`;
  const body = panel.querySelector<HTMLElement>('.summary-body')!;
  function lifeTable(person: Score) {
    return person.roles
      .map((l) => {
        const desc = Object.entries(l.abilities)
          .map(([k, v]) => `${abilityNames[k] ?? ''} ${v}`)
          .join(' · ');
        return `<button class="life" title="${track}" data-seek="${Math.min(l.start + 0.6, (l.start + l.end) / 2)}" data-watch="${person.id}">
 <time>${svg(Play, 12)}${clock(l.start)} → ${clock(l.end)}</time><strong style="color:${roleColor(l.role)}">${escapeText(roleName(l.role))}</strong>
 <span>${labels.kills} ${l.kills} · ${labels.damage} ${l.damage} · ${labels.assists} ${l.assists}</span>
 ${desc ? `<small>${desc}</small>` : ''}</button>`;
      })
      .join('');
  }
  function render() {
    for (const b of panel.querySelectorAll<HTMLButtonElement>('[data-view]'))
      b.ariaPressed = String(b.dataset.view === view);
    body.scrollTop = body.scrollLeft = 0;
    const empty = `<p class="archive-note">${tr('No events', 'Немає подій', 'Нет событий')}</p>`;
    if (view === 'waves') {
      body.innerHTML =
        waves
          .map(
            (e) =>
              `<button class="moment" data-seek="${e.time}"><time>${svg(Play)} ${clock(e.time)}</time><strong style="color:${roleColor(e.data?.team === 'Chaos' ? 'ChaosRifleman' : 'NtfPrivate')}">${e.data?.team === 'Chaos' ? winnerName('chaos') : tr('MTF', 'МОГ', 'МОГ')}</strong><b>+${e.data?.count}</b><small>${e.data?.units?.map(unitName).join(' · ')}</small></button>`,
          )
          .join('') || empty;
      return;
    }
    if (view === 'fights') {
      body.innerHTML =
        data.battles
          .map(
            (b) =>
              `<button class="moment" data-room="${b.room}" data-seek="${Math.max(0, b.start - 1)}"><time>${svg(Play)} ${clock(b.start)} → ${clock(b.end)}</time><strong>${escapeText(roomName(data.geometry.rooms.find((r) => r.id === b.room)))}</strong><b>${labels.kills} ${b.kills}</b><small>${names.participants} ${b.units.length} · ${labels.damage} ${b.damage.toLocaleString(language)}</small></button>`,
          )
          .join('') || empty;
      return;
    }
    const list = [...data.stats].filter(
      (p) => view === 'stats' || !!data.actors[p.id]?.traits,
    );
    list.sort(
      (a, b) => ((rating(a) ?? 0) - (rating(b) ?? 0)) * (desc ? -1 : 1),
    );
    const cols = view === 'stats' ? labels : traits;
    const note =
      view === 'stats'
        ? tr(
            'Enemy kills only. Damage includes shields. Assists count recent damage or SCP 079 support. Select a participant to watch a life.',
            'Лише вбиті вороги. Шкода враховує щити. Допомога включає недавню шкоду або підтримку SCP 079. Вибери учасника для перегляду.',
            'Только убийства врагов. Урон учитывает щиты. Помощь включает недавний урон или поддержку SCP 079. Выбери участника, чтобы посмотреть его жизнь.',
          )
        : tr(
            'NPC profiles only. Lower reaction time and aim error are better.',
            'Лише профілі NPC. Менший час реакції та похибка кращі.',
            'Только профили NPC. Чем меньше время реакции и разброс, тем лучше.',
          );
    body.innerHTML = `<p class="rating-note">${note}</p><table><thead><tr><th>${name}</th>
 ${Object.entries(cols)
   .map(
     ([key, title]) =>
       `<th><button data-order="${key}">${title} ${sort === key ? svg(desc ? ArrowDown : ArrowUp, 13) : ''}</button></th>`,
   )
   .join('')}</tr></thead><tbody>
 ${list
   .map(
     (
       p,
     ) => `<tr><th><button data-person="${p.id}" aria-expanded="false">${unitName(p.id)}${data.mvp === p.id ? svg(Trophy, 13) : ''}<small style="color:${roleColor(primary(p))}">${escapeText(roleName(primary(p)))}</small></button></th>
 ${Object.keys(cols)
   .map(
     (key) =>
       `<td>${show(view === 'stats' ? p[key as keyof typeof labels] : data.actors[p.id].traits![key as keyof typeof traits], key)}</td>`,
   )
   .join('')}</tr>`,
   )
   .join('')}</tbody></table>`;
  }
  panel.onclick = (e) => {
    const b = (e.target as HTMLElement).closest('button');
    if (!b) {
      if (e.target === panel) panel.close();
      return;
    }
    const d = b.dataset;
    if (d.exit !== undefined) panel.close();
    if (d.view) {
      view = d.view;
      sort = view === 'traits' ? 'intelligence' : 'kills';
      desc = true;
      render();
    }
    if (d.order) {
      desc =
        d.order === sort
          ? !desc
          : !['aimError', 'reactionMs'].includes(d.order);
      sort = d.order as typeof sort;
      render();
    }
    if (d.person) {
      const row = b.closest('tr')!;
      if (b.ariaExpanded === 'true') {
        row.nextElementSibling?.remove();
        b.ariaExpanded = 'false';
        return;
      }
      b.ariaExpanded = 'true';
      const player = data.stats.find((p) => p.id === Number(d.person))!;
      row.insertAdjacentHTML(
        'afterend',
        `<tr class="lives"><td colspan="7">${lifeTable(player)}</td></tr>`,
      );
      row.scrollIntoView({ block: 'nearest' });
    }
    if (d.seek) {
      panel.close();
      seek(
        Number(d.seek),
        Number(d.watch) || undefined,
        Number(d.room) || undefined,
      );
    }
  };
  render();
  panel.showModal();
}
