import { api } from './api';
import { Crosshair, X, Hand } from 'lucide';
import { activity, assignment, effectName, perkName } from '../lib/game.ts';
import { language, tr, unitName, type Language } from '../lib/i18n.ts';
import {
  clock,
  equipment,
  nearestLandmark,
  roleName,
  waypoint,
  zones,
  type Details,
  type Geometry,
  type Room,
  type Unit,
} from '../lib/model';
import { get, setText, svg } from './icons';
import { location } from './personnel';

const profile = get('profile');
profile.innerHTML = `
  <div class="tracking">${svg(Crosshair)}<strong></strong><span></span>
    <button id="release" class="tool">${svg(X)}</button>
  </div>
  <div class="profile-tabs" role="group">
    <button aria-pressed="true"></button>
    <button aria-pressed="false"></button>
    <button aria-pressed="false"></button>
  </div>
  <div class="scroll profile-body" tabindex="0" role="region">
    <dl class="vitals">
      <div><dt></dt><dd></dd></div>
      <div><dt></dt><dd></dd></div>
      <div><dt></dt><dd></dd></div>
    </dl>
    <div class="profile-info"></div>
  </div>`;
const label = profile.querySelector('strong')!;
const role = profile.querySelector('span')!;
const body = profile.querySelector<HTMLElement>('.profile-body')!;
const info = profile.querySelector<HTMLElement>('.profile-info')!;
const vitals = profile.querySelector('dl')!;
const [health, shield, kills] = vitals.querySelectorAll('dd');
const tabGroup = profile.querySelector<HTMLElement>('.profile-tabs')!;
const tabs = tabGroup.querySelectorAll('button');
const loading = () =>
  tr('Loading details…', 'Завантаження даних…', 'Загрузка данных…');
let profileLanguage: Language | undefined;
let tab = 0;
let key = '';
let request: AbortController | undefined;
let refreshAt = 0;
let details: Details | undefined;
let message = loading;
let selected: Unit | undefined;
let rooms: Map<number, Room>;
let landmarks: Geometry['landmarks'];

function translateControls() {
  const release = get('release');
  release.ariaLabel = release.title = tr(
    'Stop tracking',
    'Припинити стеження',
    'Прекратить отслеживание',
  );
  tabGroup.ariaLabel = tr('Unit details', 'Дані бота', 'Данные бота');
  body.ariaLabel = tr('Selected unit', 'Вибраний бот', 'Выбранный бот');
  setText(tabs[0], tr('Activity', 'Дії', 'Действия'));
  setText(tabs[1], tr('Inventory', 'Інвентар', 'Инвентарь'));
  setText(tabs[2], tr('Character', 'Характер', 'Характер'));
  const [hp, protection, score] = vitals.querySelectorAll('dt');
  setText(hp, tr('Health', 'Здоров’я', 'Здоровье'));
  setText(protection, tr('Shield', 'Щит', 'Щит'));
  setText(score, tr('Kills', 'Вбивства', 'Убийства'));
  profileLanguage = language;
}

function node(tag: string, value = '', className = '') {
  const element = document.createElement(tag);
  element.textContent = value;
  if (className) element.className = className;
  return element;
}

function line(label: string, value: string) {
  const row = node('div', '', 'profile-line');
  row.append(node('span', label), node('b', value));
  return row;
}

function group(title: string, entries: string[]) {
  const section = node('div', '', 'profile-group');
  section.append(node('h3', title));
  const list = node('ul');
  for (const entry of entries) list.append(node('li', entry));
  section.append(list);
  return section;
}

function overview(panel: DocumentFragment, unit: Unit, data: Details) {
  const ai = data.ai;
  const current = rooms.get(unit.room);
  if (ai) {
    panel.append(line(tr('Goal', 'Мета', 'Цель'), activity(ai.intent)));
    const riding = ai.movement === 'Riding the lift';
    if (ai.action && !(riding && ai.action === 'Selecting a floor'))
      panel.append(node('p', activity(ai.action), 'task'));
    if (ai.enemy)
      panel.append(line(tr('Enemy', 'Ворог', 'Противник'), unitName(ai.enemy)));
    if (ai.ally)
      panel.append(line(tr('With', 'Поруч', 'Рядом'), unitName(ai.ally)));
    panel.append(
      line(tr('Movement', 'Рух', 'Движение'), activity(ai.movement)),
    );
    if (ai.stalled > 0)
      panel.append(
        line(
          tr('No progress', 'Без просування', 'Без продвижения'),
          clock(ai.stalled),
        ),
      );
    if (ai.distance !== null) {
      const destination = waypoint(
        current,
        rooms.get(ai.destination),
        ai.distance,
        riding,
      );
      if (destination)
        panel.append(
          line(
            tr('Waypoint', 'Наступна точка', 'Следующая точка'),
            destination,
          ),
        );
    }
  } else if (unit.id <= 1000)
    panel.append(
      node(
        'p',
        tr('No current decision', 'Рішення ще немає', 'Решение ещё не принято'),
      ),
    );
  panel.append(line(tr('In hand', 'У руках', 'В руках'), equipment(unit.item)));
  if (data.stamina !== null)
    panel.append(
      line(tr('Stamina', 'Витривалість', 'Выносливость'), data.stamina + '%'),
    );
  if (data.extraHealth > 0)
    panel.append(
      line(
        tr('Extra health', 'Додаткове здоров’я', 'Дополнительное здоровье'),
        String(data.extraHealth),
      ),
    );
  if (data.specialRole)
    panel.append(
      line(
        tr('Assignment', 'Призначення', 'Назначение'),
        assignment(data.specialRole),
      ),
    );
  if (data.council !== null)
    panel.append(
      line(
        tr('O5 Council Agent', 'Агент Ради O5', 'Агент Совета O5'),
        clock(data.council),
      ),
    );
  if (data.virus)
    panel.append(
      line(
        tr('Shelley virus', 'Вірус Шелі', 'Вирус Шелли'),
        data.virus === 'Active'
          ? tr('Active', 'Активний', 'Активен')
          : tr('Incubating', 'Інкубація', 'Инкубация'),
      ),
    );
  if (data.restrained)
    panel.append(
      line(
        data.captor
          ? tr('Restrained', 'Хто затримав', 'Кто задержал')
          : tr('Restrained', 'У кайданках', 'В наручниках'),
        data.captor
          ? tr('By ', '', '') + unitName(data.captor)
          : tr('Yes', 'Так', 'Да'),
      ),
    );
  if (data.detonation)
    panel.append(
      line(
        tr('Bracelet', 'Браслет', 'Браслет'),
        tr('Detonating', 'Відлік до вибуху', 'Отсчёт до взрыва'),
      ),
    );
  if (data.computer) {
    const { level, xp, energy, max } = data.computer;
    panel.append(
      line(
        tr('Access', 'Доступ', 'Доступ'),
        tr('Tier ', 'Рівень ', 'Уровень ') +
          level +
          ' · ' +
          xp +
          tr(' XP', ' досвіду', ' опыта'),
      ),
    );
    if (energy !== null && max !== null)
      panel.append(
        line(
          tr('Power', 'Енергія', 'Энергия'),
          energy + ' / ' + max + tr(' AP', ' од.', ' ед.'),
        ),
      );
  }
  const perks = ai?.perks ?? data.perks;
  if (perks?.length)
    panel.append(group(tr('Perks', 'Перки', 'Перки'), perks.map(perkName)));
  if (data.effects.length)
    panel.append(
      group(
        tr('Effects', 'Ефекти', 'Эффекты'),
        data.effects.map(
          (e) =>
            effectName(e.name) +
            (e.level > 1
              ? tr(' · Intensity ', ' · Сила ', ' · Сила ') + e.level
              : '') +
            (e.seconds ? ' · ' + clock(e.seconds) : ''),
        ),
      ),
    );
  panel.append(
    node('h3', tr('Location', 'Розташування', 'Местоположение')),
    node('p', location(current)),
  );
  if (current?.zone === 'Surface') {
    const nearest = nearestLandmark(unit, landmarks);
    if (nearest)
      panel.append(
        line(
          tr('Nearest landmark', 'Найближчий орієнтир', 'Ближайший ориентир'),
          nearest,
        ),
      );
  }
  panel.append(
    line(
      tr('Position', 'Координати', 'Координаты'),
      'X ' +
        Math.round(unit.x) +
        '   Y ' +
        Math.round(unit.y) +
        '   Z ' +
        Math.round(unit.z),
    ),
  );
}

function inventory(panel: DocumentFragment, data: Details) {
  if (!data.items.length)
    panel.append(
      node(
        'p',
        tr('Empty inventory', 'Інвентар порожній', 'Инвентарь пуст'),
        'profile-note',
      ),
    );
  else if (!data.items.some((item) => item.held))
    panel.append(node('p', equipment('None'), 'profile-note'));
  for (const item of data.items) {
    const slot = node('div', '', 'slot');
    const title = node('strong', equipment(item.name));
    if (item.held) {
      slot.classList.add('equipped');
      const badge = node('span', tr('In hand', 'У руках', 'В руках'));
      badge.insertAdjacentHTML('afterbegin', svg(Hand, 13));
      title.append(badge);
    }
    slot.append(title);
    if (item.loaded !== null)
      slot.append(
        node(
          'span',
          tr(
            item.loaded + ' loaded',
            'Заряджено ' + item.loaded,
            'Заряжено ' + item.loaded,
          ) +
            (item.caliber && item.caliber !== 'None'
              ? ' · ' + equipment(item.caliber)
              : ''),
        ),
      );
    if (item.charge !== null)
      slot.append(
        node('span', item.charge + tr('% charge', '% заряду', '% заряда')),
      );
    const contents = item.contents?.filter((name) => name !== 'None');
    if (contents?.length)
      slot.append(node('span', contents.map(equipment).join(' · ')));
    panel.append(slot);
  }
  const ammo = Object.entries(data.reserve);
  if (ammo.length) {
    panel.append(
      node('h3', tr('Reserve ammo', 'Запас набоїв', 'Запас патронов')),
    );
    for (const [name, count] of ammo)
      panel.append(line(equipment(name), String(count)));
  }
}

function character(panel: DocumentFragment, { ai }: Details) {
  if (!ai) {
    panel.append(
      node(
        'p',
        tr(
          'No character data',
          'Немає даних про характер',
          'Нет данных о характере',
        ),
      ),
    );
    return;
  }
  const { traits, memory } = ai;
  for (const [title, value] of [
    [tr('Intelligence', 'Інтелект', 'Интеллект'), traits.intelligence],
    [
      tr('Self preservation', 'Самозбереження', 'Самосохранение'),
      traits.selfPreservation,
    ],
    [tr('Boldness', 'Сміливість', 'Смелость'), traits.boldness],
    [tr('Curiosity', 'Допитливість', 'Любопытство'), traits.curiosity],
  ] as const) {
    const row = line(title, value + '%');
    const meter = node('i');
    meter.style.setProperty('--value', value + '%');
    row.append(meter);
    panel.append(row);
  }
  panel.append(
    line(
      tr('Base reaction', 'Базовий час реакції', 'Базовое время реакции'),
      traits.reactionMs + tr(' ms', ' мс', ' мс'),
    ),
    line(
      tr('Aim deviation', 'Похибка прицілювання', 'Погрешность прицеливания'),
      traits.aimError.toLocaleString(language) + '°',
    ),
  );
  if (traits.preferences.length)
    panel.append(
      group(
        tr('Preferences', 'Уподобання', 'Предпочтения'),
        traits.preferences.map(activity),
      ),
    );
  panel.append(
    node('h3', tr('Memory', 'Пам’ять', 'Память')),
    line(
      tr('Rooms remembered', 'Запам’ятав кімнат', 'Запомнил комнат'),
      String(memory.rooms),
    ),
    line(
      tr(
        'Room changes',
        'Переходів між кімнатами',
        'Переходов между комнатами',
      ),
      String(memory.crossings),
    ),
  );
  if (memory.generators)
    panel.append(
      line(
        tr('Generators seen', 'Виявлено генераторів', 'Обнаружено генераторов'),
        String(memory.generators),
      ),
    );
  if (memory.zones.length)
    panel.append(
      line(
        tr('Zones learned', 'Вивчені зони', 'Изученные зоны'),
        memory.zones.map((z) => zones[z] ?? z).join(', '),
      ),
    );
  if (memory.facts.length)
    panel.append(
      group(
        tr('Observations', 'Спостереження', 'Наблюдения'),
        memory.facts.map(activity),
      ),
    );
}

let lastPanel = '';
function draw() {
  if (!selected) return;
  const signature =
    !details || tab === 0
      ? ''
      : JSON.stringify(
          tab === 1
            ? [details.items, details.reserve]
            : [details.ai?.traits, details.ai?.memory],
        );
  if (signature && lastPanel === signature) return;
  lastPanel = signature;
  const panel = document.createDocumentFragment();
  vitals.hidden = tab !== 0;
  if (!details) panel.append(node('p', message(), 'profile-note'));
  else if (tab === 0) overview(panel, selected, details);
  else if (tab === 1) inventory(panel, details);
  else character(panel, details);
  info.replaceChildren(panel);
}
tabs.forEach((button, index) => {
  button.onclick = () => {
    if (tab === index) return;
    tabs[tab].ariaPressed = 'false';
    tab = index;
    button.ariaPressed = 'true';
    body.scrollTop = 0;
    draw();
  };
});

async function load(url: string) {
  const controller = new AbortController();
  request = controller;
  const timeout = window.setTimeout(() => controller.abort(), 3500);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      cache: 'no-store',
    });
    const result: Details | undefined = response.ok
      ? await response.json()
      : undefined;
    if (request !== controller) return;
    details = result;
    message = () =>
      tr('Details unavailable', 'Дані недоступні', 'Данные недоступны');
  } catch {
    if (request !== controller) return;
    details = undefined;
    message = () =>
      tr(
        'Reconnecting…',
        'Відновлення з’єднання…',
        'Восстановление соединения…',
      );
  } finally {
    clearTimeout(timeout);
    if (request === controller) {
      request = undefined;
      draw();
    }
  }
}

export function showProfile(
  round: string,
  unit: Unit | undefined,
  layout: Map<number, Room>,
  marks: Geometry['landmarks'],
  replay?: Details,
) {
  const next = unit ? round + '/' + unit.id + '/' + unit.role : '';
  selected = unit;
  rooms = layout;
  landmarks = marks;
  const changedLanguage = profileLanguage !== language;
  if (changedLanguage) translateControls();
  const changedUnit = next !== key;
  if (changedUnit) {
    request?.abort();
    request = undefined;
    details = undefined;
    key = next;
    refreshAt = 0;
    message = loading;
    profile.hidden = !unit;
    body.scrollTop = 0;
    info.replaceChildren();
  }
  if (replay) {
    details = replay;
    if (changedUnit) {
      tabs[2].hidden = unit!.id > 1000;
      if (tab === 2 && tabs[2].hidden) tabs[0].click();
    }
  } else tabs[2].hidden = false;
  if (changedUnit || changedLanguage) {
    lastPanel = '';
    draw();
  }
  if (!unit) return;
  if (role.style.getPropertyValue('--role') !== unit.color)
    role.style.setProperty('--role', unit.color);
  role.toggleAttribute(
    'data-dark',
    unit.role === 'FacilityGuard' || unit.role === 'NtfCaptain',
  );
  setText(label, unitName(unit.id));
  setText(role, roleName(unit.role));
  setText(
    health,
    unit.maxHp > 0 ? unit.hp + ' / ' + unit.maxHp : tr('N/A', 'Н/Д', 'Н/Д'),
  );
  setText(
    shield,
    details?.shieldLimit
      ? unit.shield + ' / ' + details.shieldLimit
      : String(unit.shield),
  );
  setText(kills, String(unit.kills));
  if (replay) {
    draw();
    return;
  }
  if (!document.hidden && !request && performance.now() >= refreshAt) {
    refreshAt = performance.now() + 700;
    void load(`${api}/round/${encodeURIComponent(round)}/unit/${unit.id}`);
  }
}
