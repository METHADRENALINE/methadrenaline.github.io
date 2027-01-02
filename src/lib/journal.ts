import { activity, perkName } from './game.ts';
import { language, tr, type Language } from './i18n.ts';
import {
  clock,
  equipment,
  localized,
  roleName,
  shortZone,
  zones,
  type Incident,
} from './model.ts';

const groups = {
  Combat: ['ability', 'hit', 'kill', 'death', 'trigger', 'rage', 'revive'],
  Movement: [
    'spawn',
    'zone',
    'elevator',
    'attempt',
    'escape',
    'pocket',
    'pocketEscape',
  ],
  Items: ['pickup', 'modify', 'refine', 'perk'],
  Facility: [
    'result',
    'wave',
    'generator',
    'decon',
    'warhead',
    'access',
    'chaos',
  ],
  Behavior: [
    'spot',
    'pursuit',
    'panic',
    'retreat',
    'avoid096',
    'goal',
    'restrain',
    'release',
    'bracelet',
    'virus',
  ],
};
export const categories = ['All', ...Object.keys(groups)];
const byType = new Map(
  Object.entries(groups).flatMap(([group, types]) =>
    types.map((type) => [type, group] as const),
  ),
);

export function matches(item: Incident, category: string, unit?: number) {
  return (
    (category === 'All' || byType.get(item.type) === category) &&
    (!unit ||
      item.actor === unit ||
      item.target === unit ||
      !!item.data?.units?.includes(unit))
  );
}

type Phrase = [en: string, uk: string, ru: string];
const labels: Record<string, [string, string]> = {
  All: ['Усі', 'Все'],
  Combat: ['Бій', 'Бой'],
  Movement: ['Рух', 'Движение'],
  Items: ['Предмети', 'Предметы'],
  Facility: ['Комплекс', 'Комплекс'],
  Behavior: ['Поведінка', 'Поведение'],
};
export function categoryLabel(key: string, locale: Language = language) {
  return Object.hasOwn(labels, key) ? tr(key, ...labels[key], locale) : key;
}

const effects: Record<string, string> = localized({
  jump: ['High jumps', 'Високі стрибки', 'Высокие прыжки'],
  blackout: ['Blackout', 'Вимкнення світла', 'Отключение света'],
  doors: ['Doors', 'Двері', 'Двери'],
  signals: ['Signals', 'Сигнали', 'Сигналы'],
});
const settings: Record<string, string> = localized({
  Rough: ['Rough', 'Дуже грубо', 'Очень грубо'],
  Coarse: ['Coarse', 'Грубо', 'Грубо'],
  OneToOne: ['1 to 1', '1 до 1', '1 к 1'],
  Fine: ['Fine', 'Тонко', 'Тонко'],
  VeryFine: ['Very Fine', 'Дуже тонко', 'Очень тонко'],
});
const descriptions: Record<string, string> = localized({
  spawn: ['spawned as', 'з’явився ·', 'появился ·'],
  attempt: [
    'made a run for the exit',
    'кинувся до виходу',
    'бросился к выходу',
  ],
  escape: ['escaped the facility', 'утік з комплексу', 'сбежал из комплекса'],
  pocket: [
    'entered the Pocket Dimension',
    'потрапив у кишеньковий вимір',
    'попал в карманное измерение',
  ],
  pocketEscape: [
    'escaped the Pocket Dimension',
    'вибрався з кишенькового виміру',
    'выбрался из карманного измерения',
  ],
  spot: ['spotted', 'помітив', 'заметил'],
  pursuit: ['started chasing', 'почав переслідувати', 'начал преследовать'],
  panic: ['panicked and ran from', 'у паніці втік від', 'в панике убежал от'],
  avoid096: [
    'fled the sound of SCP 096',
    'утік, почувши SCP 096',
    'убежал, услышав SCP 096',
  ],
  restrain: ['restrained', 'закував у кайданки', 'надел наручники на'],
  release: ['was released', 'зняли кайданки', 'сняли наручники'],
  bracelet: [
    'has a bracelet about to detonate',
    'скоро вибухне браслет',
    'скоро взорвётся браслет',
  ],
  revive: ['revived', 'оживив', 'оживил'],
  trigger: ['triggered', 'спровокував', 'спровоцировал'],
  rage: ['became enraged', 'розлютився', 'пришёл в ярость'],
  hit: ['hit', 'влучив у', 'попал в'],
  kill: ['eliminated', 'ліквідував', 'ликвидировал'],
  death: ['died', 'загинув', 'погиб'],
});

export function subjectPrefix({ type, data }: Incident) {
  if (type === 'release') return tr('', 'З ', 'С ');
  if (type === 'bracelet' || (type === 'virus' && data?.stage === 'Active'))
    return tr('', 'У ', 'У ');
  return '';
}

const warhead: Record<string, [Phrase, Phrase]> = {
  active: [
    [
      'started the Alpha Warhead countdown',
      'запустив відлік до вибуху боєголовки «Альфа»',
      'запустил отсчёт до взрыва боеголовки «Альфа»',
    ],
    [
      'Alpha Warhead countdown started',
      'Почався відлік до вибуху боєголовки «Альфа»',
      'Начался отсчёт до взрыва боеголовки «Альфа»',
    ],
  ],
  cancelled: [
    [
      'cancelled the Alpha Warhead countdown',
      'зупинив відлік до вибуху боєголовки «Альфа»',
      'остановил отсчёт до взрыва боеголовки «Альфа»',
    ],
    [
      'Alpha Warhead countdown cancelled',
      'Відлік до вибуху боєголовки «Альфа» зупинено',
      'Отсчёт до взрыва боеголовки «Альфа» остановлен',
    ],
  ],
  idle: [
    [
      'disarmed the Alpha Warhead',
      'знешкодив боєголовку «Альфа»',
      'обезвредил боеголовку «Альфа»',
    ],
    [
      'Alpha Warhead disarmed',
      'Боєголовку «Альфа» знешкоджено',
      'Боеголовка «Альфа» обезврежена',
    ],
  ],
  armed: [
    [
      'armed the Alpha Warhead',
      'звів боєголовку «Альфа»',
      'взвёл боеголовку «Альфа»',
    ],
    [
      'Alpha Warhead armed',
      'Боєголовку «Альфа» зведено',
      'Боеголовка «Альфа» взведена',
    ],
  ],
  detonated: [
    [
      'detonated the Alpha Warhead',
      'підірвав боєголовку «Альфа»',
      'взорвал боеголовку «Альфа»',
    ],
    [
      'Alpha Warhead detonated',
      'Боєголовка «Альфа» вибухнула',
      'Боеголовка «Альфа» взорвалась',
    ],
  ],
};
const generator: Record<string, [Phrase, Phrase]> = {
  started: [
    [
      'started a generator',
      'почав запуск генератора',
      'начал запуск генератора',
    ],
    [
      'Generator started',
      'Розпочато запуск генератора',
      'Начался запуск генератора',
    ],
  ],
  stopped: [
    [
      'stopped a generator',
      'перервав запуск генератора',
      'прервал запуск генератора',
    ],
    [
      'Generator stopped',
      'Запуск генератора перервано',
      'Запуск генератора прерван',
    ],
  ],
  online: [
    [
      'brought a generator online',
      'під’єднав генератор до мережі',
      'подключил генератор к сети',
    ],
    ['Generator online', 'Генератор у мережі', 'Генератор в сети'],
  ],
};

function elevator(name: string, called: boolean) {
  if (language === 'en')
    return (called ? 'called' : 'used') + ' the ' + name + ' elevator';
  const places: Record<string, string> = {
    'Gate A': tr('', 'біля воріт A', 'у ворот A'),
    'Gate B': tr('', 'біля воріт B', 'у ворот B'),
    'LCZ A': shortZone.LightContainment + ' A',
    'LCZ B': shortZone.LightContainment + ' B',
    warhead: tr('', 'у шахті боєголовки', 'в шахте боеголовки'),
    'SCP 049 and 173': tr('', 'до SCP 049 і SCP 173', 'к SCP 049 и SCP 173'),
    'server room': tr('', 'у серверній', 'в серверной'),
  };
  const action = called
    ? tr('', 'викликав ліфт', 'вызвал лифт')
    : tr('', 'скористався ліфтом', 'воспользовался лифтом');
  return action + ' ' + (places[name] ?? name);
}

function door(name: string) {
  if (language === 'en') return 'opened ' + name;
  const opened = tr('', 'відчинив ', 'открыл ');
  const destinations: Record<string, string> = {
    'the glass chamber': tr('', 'скляну кімнату', 'стеклянную комнату'),
    'the SCP 127 lab': tr('', 'лабораторію SCP 127', 'лабораторию SCP 127'),
  };
  if (destinations[name]) return opened + destinations[name];
  const chamber = /^the (SCP \d+) chamber$/.exec(name);
  if (chamber) return opened + 'камеру ' + chamber[1];
  const armory = /^the (.+) armory$/.exec(name);
  if (armory) {
    const areas: Record<string, string> = {
      LCZ: shortZone.LightContainment,
      HCZ: shortZone.HeavyContainment,
      warhead: tr('', 'біля боєголовки', 'у боеголовки'),
    };
    return opened + 'арсенал ' + (areas[armory[1]] ?? armory[1]);
  }
  return opened + name;
}

const plurals = {
  uk: new Intl.PluralRules('uk'),
  ru: new Intl.PluralRules('ru'),
};
type Forms = [one: string, few: string, many: string];
function count(n: number, en: string, uk: Forms, ru: Forms) {
  if (language === 'en') return n + ' ' + en;
  const form = plurals[language].select(n);
  const words = language === 'uk' ? uk : ru;
  return n + ' ' + words[form === 'one' ? 0 : form === 'few' ? 1 : 2];
}

export const abilityNames: Record<string, string> = localized({
  atlas: ['Hunter’s Atlas', 'Атлас мисливця', 'Атлас охотника'],
  stalk: ['Stalk', 'Переслідування', 'Преследование'],
  breakneck: ['Breakneck', 'Прискорення', 'Ускорение'],
  calls: ['Doctor’s Call', 'Поклик лікаря', 'Зов Доктора'],
  lockdowns: ['Lockdowns', 'Ізоляції', 'Изоляции'],
  focus: ['Focus', 'Зосередження', 'Концентрация'],
  revives: ['Resurrections', 'Воскресіння', 'Воскрешения'],
  corpses: ['Bodies consumed', 'З’їдені тіла', 'Съеденные тела'],
  senses: ['Tracking', 'Вистежування', 'Выслеживание'],
  pings: ['Pings', 'Мітки', 'Метки'],
  locks: ['Locks', 'Блокування', 'Блокировки'],
  blackouts: ['Blackouts', 'Вимкнення світла', 'Отключения света'],
  teslas: ['Tesla gates', 'Ворота Тесла', 'Ворота Тесла'],
  rages: ['Rages', 'Напади люті', 'Приступы ярости'],
  charges: ['Charges', 'Ривки', 'Рывки'],
  captures: ['Captures', 'Захоплення', 'Захваты'],
  blinks: ['Blinks', 'Телепортації', 'Телепортации'],
  lunges: ['Lunges', 'Стрибки', 'Прыжки'],
  clouds: ['Amnestic clouds', 'Хмари амнезіаку', 'Облака амнезиака'],
  mimicry: ['Mimicry', 'Імітації', 'Имитации'],
  generators: ['Generators', 'Генератори', 'Генераторы'],
});
const abilityActions: Record<string, string> = localized({
  atlas: [
    'used Hunter’s Atlas',
    'використав атлас мисливця',
    'использовал атлас охотника',
  ],
  stalk: ['started stalking', 'почав переслідування', 'начал преследование'],
  breakneck: [
    'activated Breakneck',
    'увімкнув прискорення',
    'включил ускорение',
  ],
  calls: ['called the zombies', 'покликав зомбі', 'позвал зомби'],
  lockdowns: ['locked down a room', 'ізолював кімнату', 'изолировал комнату'],
  focus: ['focused', 'зосередився', 'сосредоточился'],
  corpses: ['consumed a body', 'з’їв тіло', 'съел тело'],
  senses: ['started tracking', 'почав вистежувати', 'начал выслеживание'],
  pings: ['placed a ping', 'поставив мітку', 'поставил метку'],
  locks: ['locked access', 'заблокував прохід', 'заблокировал проход'],
  blackouts: ['cut the lights', 'вимкнув світло', 'отключил свет'],
  teslas: [
    'triggered a Tesla gate',
    'активував ворота Тесла',
    'активировал ворота Тесла',
  ],
  charges: ['charged', 'зробив ривок', 'совершил рывок'],
  captures: ['captured', 'схопив', 'схватил'],
  blinks: ['teleported', 'телепортувався', 'телепортировался'],
  lunges: ['lunged', 'стрибнув', 'прыгнул'],
  clouds: [
    'released an amnestic cloud',
    'випустив хмару амнезіаку',
    'выпустил облако амнезиака',
  ],
  mimicry: ['imitated a sound', 'зімітував звук', 'имитировал звук'],
});

export function describe({ type, role, actor, target, data }: Incident) {
  const d = data ?? {};
  const details: string[] = [];
  let action = Object.hasOwn(descriptions, type)
    ? descriptions[type]
    : tr('Activity', 'Активність', 'Активность');
  switch (type) {
    case 'result':
      action =
        d.team === 'scp'
          ? tr('SCP victory', 'Перемога SCP', 'Победа SCP')
          : d.team === 'foundation'
            ? tr('Foundation victory', 'Перемога Фонду', 'Победа Фонда')
            : d.team === 'chaos'
              ? tr(
                  'Chaos Insurgency victory',
                  'Перемога Повстанців Хаосу',
                  'Победа Повстанцев Хаоса',
                )
              : tr('Stalemate', 'Нічия', 'Ничья');
      break;
    case 'ability':
      action = abilityActions[d.name ?? ''] ?? action;
      break;
    case 'hit':
    case 'kill':
    case 'death':
      if (d.weapon && (!role || roleName(role) !== d.weapon))
        details.push(equipment(d.weapon));
      if (d.headshot)
        details.push(tr('Headshot', 'Влучання в голову', 'Попадание в голову'));
      if (d.friendly)
        details.push(tr('Friendly fire', 'Вогонь по своїх', 'Огонь по своим'));
      if (d.damage)
        details.push(d.damage + tr(' damage', ' од. шкоди', ' ед. урона'));
      if (d.hits && d.hits > 1)
        details.push(
          count(
            d.hits,
            'hits',
            ['влучання', 'влучання', 'влучань'],
            ['попадание', 'попадания', 'попаданий'],
          ),
        );
      if (d.distance != null) details.push(d.distance + tr(' m', ' м', ' м'));
      if (type === 'kill' && d.hp != null)
        details.push(
          tr(
            d.hp + ' HP left',
            'Залишилося ' + d.hp + ' ОЗ',
            'Осталось ' + d.hp + ' ОЗ',
          ),
        );
      if (d.streak && d.streak > 1)
        details.push(
          count(
            d.streak,
            'kill streak',
            ['вбивство поспіль', 'вбивства поспіль', 'вбивств поспіль'],
            ['убийство подряд', 'убийства подряд', 'убийств подряд'],
          ),
        );
      break;
    case 'trigger':
      if (!d.looking)
        action = tr('became a target of', 'став ціллю', 'стал целью');
      break;
    case 'rage':
      if (d.duration)
        details.push(
          tr(
            'Initial duration ',
            'Початкова тривалість ',
            'Начальная длительность ',
          ) +
            d.duration +
            tr(' s', ' с', ' с'),
        );
      break;
    case 'zone': {
      const from = zones[d.from!],
        to = zones[d.to!];
      action = tr(
        'moved from ' + from + ' to ' + to,
        'змінив зону · ' + from + ' → ' + to,
        'сменил зону · ' + from + ' → ' + to,
      );
      break;
    }
    case 'elevator':
      action = elevator(d.name!, d.action === 'called');
      break;
    case 'access':
      action = door(d.name!);
      break;
    case 'pickup':
    case 'modify': {
      const item = equipment(d.item!);
      action =
        type === 'pickup'
          ? tr(
              'picked up ' + item,
              'підібрав предмет «' + item + '»',
              'подобрал предмет «' + item + '»',
            )
          : tr(
              'modified ' + item,
              'змінив модулі зброї «' + item + '»',
              'сменил модули оружия «' + item + '»',
            );
      break;
    }
    case 'refine': {
      const item = equipment(d.item!);
      const result = d.result && d.result !== 'None' ? equipment(d.result) : '';
      action =
        (actor ? '' : 'SCP 914 ') +
        (result
          ? tr(
              'converted ' + item + ' into ' + result,
              'перетворив «' + item + '» на «' + result + '»',
              'превратил «' + item + '» в «' + result + '»',
            )
          : tr(
              'processed ' + item,
              'обробив предмет «' + item + '»',
              'обработал предмет «' + item + '»',
            ));
      if (actor) details.push('SCP 914');
      if (d.setting)
        details.push(
          Object.hasOwn(settings, d.setting) ? settings[d.setting] : d.setting,
        );
      break;
    }
    case 'perk': {
      const [name, level] = (d.name ?? '').split(' · ');
      const perk = perkName(name);
      action = name
        ? tr(
            'gained ' + perk,
            'отримав перк «' + perk + '»',
            'получил перк «' + perk + '»',
          )
        : tr('gained a perk', 'отримав перк', 'получил перк');
      if (level) details.push(tr('Level ', 'Рівень ', 'Уровень ') + level);
      break;
    }
    case 'retreat':
      action = target
        ? tr('retreated from', 'відступив від', 'отступил от')
        : tr('fell back', 'відступив', 'отступил');
      break;
    case 'goal':
      if (d.action === 'Upgrading a card in SCP 914')
        action = tr(
          'plans to upgrade a keycard in SCP 914',
          'планує поліпшити картку доступу в SCP 914',
          'планирует улучшить карточку доступа в SCP 914',
        );
      else if (d.action) {
        const goal = activity(d.action);
        action =
          tr('is ', '', '') + goal.charAt(0).toLowerCase() + goal.slice(1);
      }
      break;
    case 'virus':
      action =
        d.stage === 'Active'
          ? tr(
              'developed Shelley virus symptoms',
              'з’явилися симптоми вірусу Шелі',
              'появились симптомы вируса Шелли',
            )
          : tr(
              'contracted the Shelley virus',
              'заразився вірусом Шелі',
              'заразился вирусом Шелли',
            );
      break;
    case 'wave': {
      action =
        d.team === 'Chaos'
          ? tr(
              'Chaos Insurgency reinforcements arrived',
              'Прибуло підкріплення Повстанців Хаосу',
              'Прибыло подкрепление Повстанцев Хаоса',
            )
          : tr(
              'MTF reinforcements arrived',
              'Прибуло підкріплення МОГ',
              'Прибыло подкрепление МОГ',
            );
      const n = d.count ?? d.units?.length ?? 0;
      details.push(
        count(
          n,
          n === 1 ? 'unit' : 'units',
          ['бот', 'боти', 'ботів'],
          ['бот', 'бота', 'ботов'],
        ),
      );
      break;
    }
    case 'warhead': {
      const text = warhead[d.state ?? role]?.[actor ? 0 : 1];
      action = text
        ? tr(...text)
        : tr(
            'Alpha Warhead status changed',
            'Стан боєголовки «Альфа» змінився',
            'Состояние боеголовки «Альфа» изменилось',
          );
      if (d.automatic)
        details.push(
          tr(
            'Automatic sequence',
            'Автоматичний запуск',
            'Автоматический запуск',
          ),
        );
      break;
    }
    case 'decon':
      if (d.state === 'warning' && d.remaining != null)
        action =
          tr(
            'Light Containment decontamination in ',
            'Деконтамінація легкої зони через ',
            'Деконтаминация лёгкой зоны через ',
          ) + clock(d.remaining);
      else
        action =
          d.state === 'complete'
            ? tr(
                'Light Containment decontamination began',
                'Почалася деконтамінація легкої зони',
                'Началась деконтаминация лёгкой зоны',
              )
            : tr(
                'Light Containment decontamination disabled',
                'Деконтамінацію легкої зони вимкнено',
                'Деконтаминация лёгкой зоны отключена',
              );
      break;
    case 'generator': {
      const text = generator[d.state!]?.[actor ? 0 : 1];
      if (text) action = tr(...text);
      if (d.total)
        details.push(
          tr(
            d.count + ' of ' + d.total + ' online',
            'У мережі ' + d.count + ' з ' + d.total,
            'В сети ' + d.count + ' из ' + d.total,
          ),
        );
      break;
    }
    case 'chaos':
      action = tr(
        'Chaos event started',
        'Почалася подія «Хаос»',
        'Началось событие «Хаос»',
      );
      if (d.effects)
        details.push(
          ...d.effects.map((key) =>
            Object.hasOwn(effects, key) ? effects[key] : key,
          ),
        );
      break;
  }
  return { action, details };
}
