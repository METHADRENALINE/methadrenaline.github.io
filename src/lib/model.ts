import { language, tr, unitName, type Language } from './i18n.ts';

type Term = string | [string, string, string];

export function localized<T extends Record<string, Term> | Term[]>(table: T) {
  const result = Array.isArray(table) ? [] : {};
  for (const [key, variants] of Object.entries(table)) {
    Object.defineProperty(result, key, {
      enumerable: true,
      get: () => (typeof variants === 'string' ? variants : tr(...variants)),
    });
  }
  return result as { readonly [K in keyof T]: string };
}

const zoneNames = {
  LightContainment: ['Light', 'Легка', 'Лёгкая'],
  HeavyContainment: ['Heavy', 'Важка', 'Тяжёлая'],
  Entrance: ['Entrance', 'Вхідна', 'Входная'],
  Surface: ['Surface', 'Поверхня', 'Поверхность'],
} satisfies Record<string, Term>;
export const zones = localized(zoneNames);
export type Zone = keyof typeof zones;
export function zoneName(key: Zone, locale: Language = language) {
  return tr(...zoneNames[key], locale);
}
export type Point = { x: number; z: number };
export type Room = Point & {
  id: number;
  zone: Zone;
  name: string;
  shape: string;
  angle: number;
  y: number;
};
export type Geometry = {
  rooms: Room[];
  links: [number, number][];
  landmarks: (Point & { name: string })[];
};
export type Unit = Point & {
  id: number;
  role: string;
  color: string;
  y: number;
  angle: number;
  room: number;
  hp: number;
  maxHp: number;
  shield: number;
  item: string;
  kills: number;
};
export type Slot = {
  name: string;
  held: boolean;
  loaded: number | null;
  caliber: string | null;
  contents: string[] | null;
  charge: number | null;
};
export type Details = {
  items: Slot[];
  perks?: string[];
  reserve: Record<string, number>;
  stamina: number | null;
  extraHealth: number;
  shieldLimit: number;
  specialRole: string | null;
  council: number | null;
  virus: string | null;
  restrained: boolean;
  captor: number;
  detonation: boolean;
  computer: {
    level: number;
    xp: number;
    energy: number | null;
    max: number | null;
  } | null;
  effects: { name: string; level: number; seconds: number; at?: number }[];
  ai: {
    intent: string;
    action: string;
    movement: string;
    enemy: number;
    ally: number;
    destination: number;
    distance: number | null;
    stalled: number;
    perks: string[];
    memory: {
      rooms: number;
      crossings: number;
      generators: number;
      zones: Zone[];
      facts: string[];
    };
    traits: {
      boldness: number;
      curiosity: number;
      intelligence: number;
      selfPreservation: number;
      reactionMs: number;
      aimError: number;
      preferences: string[];
    };
  } | null;
};
export type Incident = {
  time: number;
  type: string;
  actor: number;
  target: number;
  role: string;
  victim: string;
  room: number;
  data?: {
    weapon?: string;
    damage?: number;
    hits?: number;
    headshot?: boolean;
    friendly?: boolean;
    distance?: number | null;
    hp?: number | null;
    streak?: number;
    duration?: number;
    looking?: boolean;
    item?: string;
    result?: string | null;
    setting?: string;
    from?: Zone;
    to?: Zone;
    name?: string;
    action?: string;
    stage?: string;
    state?: string;
    automatic?: boolean;
    remaining?: number;
    count?: number;
    total?: number;
    team?: string;
    units?: number[];
    effects?: string[];
  } | null;
};
export type State =
  'live' | 'ended' | 'lobby' | 'private' | 'offline' | 'connecting';
export type Frame = {
  state: State;
  round: string;
  elapsed: number;
  mode: string;
  perks: boolean;
  warhead: string;
  autoWarheadAt: number | null;
  decontamination: 'idle' | 'active' | 'complete' | 'disabled' | 'unknown';
  decontaminationRemaining: number | null;
  decontaminatedAt: number | null;
  detonatedAt: number | null;
  units: Unit[];
  events: Incident[];
};
const factions: Term[] = [
  'SCP',
  ['Class D', 'Клас D', 'Класс D'],
  ['Scientists', 'Науковці', 'Учёные'],
  ['Guards', 'Охорона', 'Охрана'],
  ['MTF', 'МОГ', 'МОГ'],
  ['Chaos', 'Повстанці Хаосу', 'Повстанцы Хаоса'],
  ['Other', 'Інші', 'Другие'],
];
export const groups = localized(factions);
export function group(role: string) {
  if (role.startsWith('Scp')) return 0;
  if (role.startsWith('Ntf')) return 4;
  if (role.startsWith('Chaos')) return 5;
  return (
    ({ ClassD: 1, Scientist: 2, FacilityGuard: 3 } as Record<string, number>)[
      role
    ] ?? 6
  );
}
const portraits = new Set([
  'ClassD',
  'Scientist',
  'FacilityGuard',
  'Scp049',
  'Scp0492',
  'Scp079',
  'Scp096',
  'Scp106',
  'Scp173',
  'Scp939',
  'Scp3114',
]);
export function portrait(role: string) {
  if (role.endsWith('Flamingo') || role.startsWith('Scp1507')) return 'Scp1507';
  if (role.startsWith('Ntf')) return 'Ntf';
  if (role.startsWith('Chaos')) return 'Chaos';
  return portraits.has(role) ? role : undefined;
}
const roles: Record<string, Term> = {
  ClassD: ['Class D', 'Клас D', 'Класс D'],
  Scientist: ['Scientist', 'Науковець', 'Учёный'],
  FacilityGuard: [
    'Facility Guard',
    'Охоронець комплексу',
    'Охранник комплекса',
  ],
  NtfPrivate: ['MTF Private', 'Рядовий МОГ', 'Рядовой МОГ'],
  NtfSergeant: ['MTF Sergeant', 'Сержант МОГ', 'Сержант МОГ'],
  NtfSpecialist: ['MTF Specialist', 'Спеціаліст МОГ', 'Специалист МОГ'],
  NtfCaptain: ['MTF Captain', 'Капітан МОГ', 'Капитан МОГ'],
  ChaosConscript: ['CI Conscript', 'Новобранець ПХ', 'Новобранец ПХ'],
  ChaosRifleman: ['CI Rifleman', 'Стрілець ПХ', 'Стрелок ПХ'],
  ChaosRepressor: ['CI Repressor', 'Кулеметник ПХ', 'Пулемётчик ПХ'],
  ChaosMarauder: ['CI Marauder', 'Мародер ПХ', 'Мародёр ПХ'],
  Scp0492: 'SCP 049 2',
  Scp1507Alpha: ['SCP 1507 Alpha', 'SCP 1507 Альфа', 'SCP 1507 Альфа'],
  Scp1507Zombie: ['SCP 1507 Zombie', 'SCP 1507 Зомбі', 'SCP 1507 Зомби'],
  Flamingo: ['Flamingo', 'Фламінго', 'Фламинго'],
  AlphaFlamingo: ['Alpha Flamingo', 'Ватажок фламінго', 'Вожак фламинго'],
  ZombieFlamingo: [
    'Zombie Flamingo',
    'Зомбований фламінго',
    'Зомбированный фламинго',
  ],
  NtfFlamingo: ['MTF Flamingo', 'Фламінго МОГ', 'Фламинго МОГ'],
  ChaosFlamingo: ['CI Flamingo', 'Фламінго ПХ', 'Фламинго ПХ'],
  Tutorial: ['Tutorial', 'Навчання', 'Обучение'],
  Spectator: ['Spectator', 'Спостерігач', 'Наблюдатель'],
  Overwatch: ['Overwatch', 'Нагляд', 'Надзор'],
  Filmmaker: ['Filmmaker', 'Оператор', 'Оператор'],
  CustomRole: ['Custom role', 'Особлива роль', 'Особая роль'],
  DrivableChaosCar: ['CI vehicle', 'Машина ПХ', 'Машина ПХ'],
  Destroyed: ['Destroyed', 'Знищено', 'Уничтожен'],
  None: ['No role', 'Без ролі', 'Без роли'],
};
const familiar = localized(roles);
export function roleName(role: string) {
  return (
    familiar[role] ??
    role
      .replace(/^Ntf/, tr('MTF ', 'МОГ ', 'МОГ '))
      .replace(/^Chaos/, tr('CI ', 'ПХ ', 'ПХ '))
      .replace(/^Scp/, 'SCP ')
      .replaceAll('-', ' ')
  );
}
const groupColors = [
  '#ff0000',
  '#ff8000',
  '#ffff7c',
  '#556278',
  '#70c3ff',
  '#559654',
  '#fff',
];
export const roleColors: Record<string, string> = {
  NtfCaptain: '#003dca',
  NtfSergeant: '#0096ff',
  NtfSpecialist: '#329eff',
};
export const roleColor = (role: string) =>
  roleColors[role] ?? groupColors[group(role)];
export const number = (id: number) => String(id).padStart(2, '0');
export function clock(seconds: number) {
  const s = Math.floor(Math.max(0, seconds));
  return (
    (s >= 3600 ? number(Math.floor(s / 3600)) + ':' : '') +
    number(Math.floor(s / 60) % 60) +
    ':' +
    number(s % 60)
  );
}
const modes: Record<string, string> = localized({
  plain: ['Vanilla (almost)', 'Ваніль (майже)', 'Ваниль (почти)'],
  blackout: ['Blackout', 'Блекаут', 'Блэкаут'],
  escort: ['Escort', 'Конвой', 'Конвой'],
  paravoz: ['Paravoz', 'Паровоз', 'Паравоз'],
  hideandseek: ['Hide and Seek', 'Хованки', 'Прятки'],
});
export const modeName = (mode: string, perks: boolean) =>
  (modes[mode === 'hide' ? 'hideandseek' : mode] ?? modes.plain) +
  (perks ? tr(' + perks', ' + перки', ' + перки') : '');

const rooms: Record<string, Term> = {
  LczClassDSpawn: ['Class D cells', 'Камери класу D', 'Камеры класса D'],
  LczComputerRoom: ['Office PC15', 'Офіс PC15', 'Офис PC15'],
  LczCheckpointA: ['Checkpoint A', 'КПП A', 'КПП A'],
  LczCheckpointB: ['Checkpoint B', 'КПП B', 'КПП B'],
  LczCheckpointC: ['Checkpoint C', 'КПП C', 'КПП C'],
  LczToilets: ['Restrooms', 'Вбиральні', 'Туалеты'],
  LczArmory: ['Armory', 'Арсенал', 'Арсенал'],
  Lcz173: ['Test PT00', 'Тести PT00', 'Тесты PT00'],
  LczGlassroom: ['Glass room', 'Скляна кімната', 'Стеклянная комната'],
  Lcz330: 'SCP 330',
  Lcz914: 'SCP 914',
  LczGreenhouse: ['Greenhouse', 'Теплиця', 'Теплица'],
  LczGreenhouse2: ['Greenhouse 2', 'Теплиця 2', 'Теплица 2'],
  LczAirlock: ['Airlock', 'Шлюз', 'Шлюз'],
  HczCheckpointToEntranceZone: ['Checkpoint', 'КПП', 'КПП'],
  HczCheckpointA: ['Elevators A', 'Ліфти A', 'Лифты A'],
  HczCheckpointB: ['Elevators B', 'Ліфти B', 'Лифты B'],
  HczCheckpointC: ['Elevators C', 'Ліфти C', 'Лифты C'],
  HczWarhead: ['Warhead silo', 'Шахта боєголовки', 'Шахта боеголовки'],
  Hcz049: 'SCP 049 / 173',
  Hcz079: 'SCP 079',
  Hcz096: 'SCP 096',
  Hcz106: 'SCP 106',
  Hcz939: 'SCP 939',
  HczMicroHID: 'Micro HID',
  HczArmory: ['Armory', 'Арсенал', 'Арсенал'],
  HczServers: ['Servers', 'Серверна', 'Серверная'],
  HczTesla: ['Tesla gate', 'Ворота Тесла', 'Ворота Тесла'],
  EzCollapsedTunnel: [
    'Collapsed tunnel',
    'Завалений тунель',
    'Заваленный тоннель',
  ],
  EzGateA: ['Gate A', 'Ворота A', 'Ворота A'],
  EzGateB: ['Gate B', 'Ворота B', 'Ворота B'],
  EzRedroom: ['Red room', 'Червона кімната', 'Красная комната'],
  EzEvacShelter: ['Shelter', 'Укриття', 'Убежище'],
  EzIntercom: ['Intercom', 'Інтерком', 'Интерком'],
  EzOfficeStoried: ['Upper office', 'Верхній офіс', 'Верхний офис'],
  EzOfficeLarge: ['Cubicles', 'Офісні кабінки', 'Офисные кабинки'],
  EzOfficeSmall: ['Side office', 'Бічний офіс', 'Боковой офис'],
  Outside: ['Surface', 'Поверхня', 'Поверхность'],
  Pocket: ['Pocket dimension', 'Кишеньковий вимір', 'Карманное измерение'],
  HczTestroom: ['Test room', 'Тестова кімната', 'Тестовая комната'],
  Hcz127: 'SCP 127',
  HczAcroamaticAbatement: [
    'Waste disposal',
    'Утилізація відходів',
    'Утилизация отходов',
  ],
  HczWaysideIncinerator: ['Incinerator', 'Спалювальна піч', 'Печь для отходов'],
  HczRampTunnel: ['Ramp tunnel', 'Тунель із пандусом', 'Тоннель с пандусом'],
  SzExterior: ['Surface', 'Поверхня', 'Поверхность'],
  SzGateA: ['Gate A', 'Ворота A', 'Ворота A'],
  SzGateB: ['Gate B', 'Ворота B', 'Ворота B'],
  SzCassie: 'CASSIE',
  SzGarage: ['Garage', 'Гараж', 'Гараж'],
};
const named = localized(rooms);
const corridors: Record<string, Term> = {
  Straight: ['Corridor', 'Коридор', 'Коридор'],
  Curve: ['Corner', 'Поворот', 'Поворот'],
  TShape: ['T junction', 'Розвилка', 'Развилка'],
  XShape: ['Crossroads', 'Перехрестя', 'Перекрёсток'],
  Endroom: ['Dead end', 'Глухий кут', 'Тупик'],
};
const hall = localized(corridors);
export function roomName(
  room?: Pick<Room, 'name'> & Partial<Pick<Room, 'shape'>>,
) {
  if (!room)
    return tr('Unknown location', 'Невідоме місце', 'Неизвестное место');
  return (
    named[room.name] ??
    (room.name === 'Unnamed'
      ? (hall[room.shape ?? ''] ?? hall.Straight)
      : room.name
          .replace(/^(Lcz|Hcz|Ez)/, '')
          .replace(/([a-z])([A-Z])/g, '$1 $2'))
  );
}
const equipmentNames: Record<string, string> = localized({
  Ammo12gauge: ['12 gauge', 'Калібр 12', 'Калибр 12'],
  Ammo556x45: ['5.56 × 45 mm', '5,56 × 45 мм', '5,56 × 45 мм'],
  Ammo44cal: '.44 Magnum',
  Ammo762x39: ['7.62 × 39 mm', '7,62 × 39 мм', '7,62 × 39 мм'],
  Ammo9x19: ['9 × 19 mm', '9 × 19 мм', '9 × 19 мм'],
  Com45: 'COM 45',
  E11SR: 'E11 SR',
  Revolver: ['Revolver', 'Револьвер', 'Револьвер'],
  Shotgun: ['Shotgun', 'Дробовик', 'Дробовик'],
  KeycardJanitor: [
    'Janitor keycard',
    'Картка прибиральника',
    'Карточка уборщика',
  ],
  KeycardScientist: [
    'Scientist keycard',
    'Картка науковця',
    'Карточка учёного',
  ],
  KeycardResearchCoordinator: [
    'Research Supervisor keycard',
    'Картка керівника досліджень',
    'Карточка руководителя исследований',
  ],
  KeycardZoneManager: [
    'Zone Manager keycard',
    'Картка зонального менеджера',
    'Карточка зонального менеджера',
  ],
  KeycardGuard: ['Guard keycard', 'Картка охоронця', 'Карточка охранника'],
  KeycardMTFPrivate: [
    'MTF Private keycard',
    'Картка рядового МОГ',
    'Карточка рядового МОГ',
  ],
  KeycardContainmentEngineer: [
    'Containment Engineer keycard',
    'Картка інженера з утримання',
    'Карточка инженера по содержанию',
  ],
  KeycardMTFOperative: [
    'MTF Operative keycard',
    'Картка бійця МОГ',
    'Карточка бойца МОГ',
  ],
  KeycardMTFCaptain: [
    'MTF Captain keycard',
    'Картка капітана МОГ',
    'Карточка капитана МОГ',
  ],
  KeycardFacilityManager: [
    'Facility Manager keycard',
    'Картка директора комплексу',
    'Карточка директора комплекса',
  ],
  KeycardChaosInsurgency: [
    'Chaos Insurgency access device',
    'Пристрій доступу ПХ',
    'Устройство доступа ПХ',
  ],
  KeycardO5: ['O5 keycard', 'Картка O5', 'Карточка O5'],
  KeycardCustomTaskForce: [
    'Custom MTF keycard',
    'Особлива картка МОГ',
    'Особая карточка МОГ',
  ],
  KeycardCustomSite02: [
    'Custom Site 02 keycard',
    'Особлива картка Зони 02',
    'Особая карточка Зоны 02',
  ],
  KeycardCustomManagement: [
    'Custom management keycard',
    'Особлива картка керівництва',
    'Особая карточка руководства',
  ],
  KeycardCustomMetalCase: [
    'Custom keycard in metal case',
    'Особлива картка в металевому футлярі',
    'Особая карточка в металлическом футляре',
  ],
  SurfaceAccessPass: [
    'Surface access pass',
    'Перепустка на поверхню',
    'Пропуск на поверхность',
  ],
  'Site 02 Map': ['Site 02 Map', 'Мапа Зони 02', 'Карта Зоны 02'],
  MicroHID: 'Micro H.I.D.',
  GrenadeHE: ['HE grenade', 'Осколкова граната', 'Осколочная граната'],
  GrenadeFlash: ['Flashbang', 'Світлошумова граната', 'Светошумовая граната'],
  ArmorLight: ['Light armor', 'Легка броня', 'Лёгкая броня'],
  ArmorCombat: ['Combat armor', 'Бойова броня', 'Боевая броня'],
  ArmorHeavy: ['Heavy armor', 'Важка броня', 'Тяжёлая броня'],
  Radio: ['Radio', 'Рація', 'Рация'],
  Medkit: ['Medkit', 'Аптечка', 'Аптечка'],
  Flashlight: ['Flashlight', 'Ліхтарик', 'Фонарик'],
  Adrenaline: ['Adrenaline', 'Адреналін', 'Адреналин'],
  Painkillers: ['Painkillers', 'Знеболювальне', 'Обезболивающее'],
  Coin: ['Coin', 'Монета', 'Монета'],
  ParticleDisruptor: [
    'Particle Disruptor',
    'Дезінтегратор частинок',
    'Дезинтегратор частиц',
  ],
  Jailbird: ['Jailbird', 'Кийок Jailbird', 'Дубинка Jailbird'],
  AntiSCP207: ['Anti SCP 207', 'Анти SCP 207', 'Анти SCP 207'],
  Lantern: ['Lantern', 'Ліхтар', 'Фонарь'],
  Snowball: ['Snowball', 'Сніжка', 'Снежок'],
  Coal: ['Coal', 'Вугілля', 'Уголь'],
  SpecialCoal: ['Special coal', 'Особливе вугілля', 'Особый уголь'],
  SCP1507Tape: ['SCP 1507 tape', 'Касета SCP 1507', 'Кассета SCP 1507'],
  DebugRagdollMover: ['Ragdoll mover', 'Переміщувач тіл', 'Перемещатель тел'],
  MarshmallowItem: ['Marshmallow', 'Маршмелоу', 'Маршмеллоу'],
  Scp021J: 'SCP 021 J',
  IronSights: ['Iron sights', 'Механічний приціл', 'Механический прицел'],
  DotSight: ['Red dot sight', 'Коліматорний приціл', 'Коллиматорный прицел'],
  HoloSight: [
    'Holographic sight',
    'Голографічний приціл',
    'Голографический прицел',
  ],
  NightVisionSight: [
    'Night vision sight',
    'Приціл нічного бачення',
    'Прицел ночного видения',
  ],
  AmmoSight: [
    'Ammo counter sight',
    'Приціл із лічильником набоїв',
    'Прицел со счётчиком патронов',
  ],
  ScopeSight: ['Scope', 'Оптичний приціл', 'Оптический прицел'],
  StandardStock: [
    'Standard stock',
    'Стандартний приклад',
    'Стандартный приклад',
  ],
  ExtendedStock: ['Extended stock', 'Висунутий приклад', 'Выдвинутый приклад'],
  RetractedStock: ['Retracted stock', 'Складений приклад', 'Сложенный приклад'],
  LightweightStock: [
    'Lightweight stock',
    'Полегшений приклад',
    'Облегчённый приклад',
  ],
  HeavyStock: ['Heavy stock', 'Важкий приклад', 'Тяжёлый приклад'],
  RecoilReducingStock: [
    'Recoil reducing stock',
    'Приклад із компенсацією віддачі',
    'Приклад с компенсацией отдачи',
  ],
  Foregrip: ['Foregrip', 'Передня рукоятка', 'Передняя рукоятка'],
  Laser: ['Laser', 'Лазер', 'Лазер'],
  AmmoCounter: ['Ammo counter', 'Лічильник набоїв', 'Счётчик патронов'],
  StandardBarrel: ['Standard barrel', 'Стандартний ствол', 'Стандартный ствол'],
  ExtendedBarrel: ['Extended barrel', 'Подовжений ствол', 'Удлинённый ствол'],
  SoundSuppressor: ['Suppressor', 'Глушник', 'Глушитель'],
  FlashHider: ['Flash hider', 'Полум’ягасник', 'Пламегаситель'],
  MuzzleBrake: ['Muzzle brake', 'Дульне гальмо', 'Дульный тормоз'],
  MuzzleBooster: ['Muzzle booster', 'Підсилювач віддачі', 'Усилитель отдачи'],
  StandardMag: [
    'Standard magazine',
    'Стандартний магазин',
    'Стандартный магазин',
  ],
  ExtendedMag: [
    'Extended magazine',
    'Збільшений магазин',
    'Увеличенный магазин',
  ],
  DrumMag: ['Drum magazine', 'Барабанний магазин', 'Барабанный магазин'],
  LowcapMag: ['Small magazine', 'Малий магазин', 'Малый магазин'],
  CylinderMag: ['Cylinder', 'Барабан', 'Барабан'],
  CarbineBody: ['Carbine body', 'Корпус карабіна', 'Корпус карабина'],
  RifleBody: ['Rifle body', 'Корпус гвинтівки', 'Корпус винтовки'],
  ShortBarrel: ['Short barrel', 'Короткий ствол', 'Короткий ствол'],
  ShotgunChoke: ['Choke', 'Дульне звуження', 'Дульное сужение'],
  ShotgunExtendedBarrel: [
    'Extended shotgun barrel',
    'Подовжений ствол дробовика',
    'Удлинённый ствол дробовика',
  ],
  NoRifleStock: ['No stock', 'Без приклада', 'Без приклада'],
  ShotgunSingleShot: ['Single shot', 'Одиночний постріл', 'Одиночный выстрел'],
  ShotgunDoubleShot: ['Double shot', 'Подвійний постріл', 'Двойной выстрел'],
  Rainbow: ['Rainbow candy', 'Веселкова цукерка', 'Радужная конфета'],
  Yellow: ['Yellow candy', 'Жовта цукерка', 'Жёлтая конфета'],
  Purple: ['Purple candy', 'Фіолетова цукерка', 'Фиолетовая конфета'],
  Red: ['Red candy', 'Червона цукерка', 'Красная конфета'],
  Green: ['Green candy', 'Зелена цукерка', 'Зелёная конфета'],
  Blue: ['Blue candy', 'Синя цукерка', 'Синяя конфета'],
  Pink: ['Pink candy', 'Рожева цукерка', 'Розовая конфета'],
  Orange: ['Orange candy', 'Помаранчева цукерка', 'Оранжевая конфета'],
  White: ['White candy', 'Біла цукерка', 'Белая конфета'],
  Gray: ['Gray candy', 'Сіра цукерка', 'Серая конфета'],
  Black: ['Black candy', 'Чорна цукерка', 'Чёрная конфета'],
  Brown: ['Brown candy', 'Коричнева цукерка', 'Коричневая конфета'],
  Evil: ['Evil candy', 'Зла цукерка', 'Злая конфета'],
  'Alpha warhead': [
    'Alpha warhead',
    'Боєголовка «Альфа»',
    'Боеголовка «Альфа»',
  ],
  'Cola explosion': ['Cola explosion', 'Вибух коли', 'Взрыв колы'],
  Explosion: ['Explosion', 'Вибух', 'Взрыв'],
  'Cardiac arrest': ['Cardiac arrest', 'Зупинка серця', 'Остановка сердца'],
  'Zombie attack': ['Zombie attack', 'Атака зомбі', 'Атака зомби'],
  Claw: ['Claw', 'Удар кігтями', 'Удар когтями'],
  Lunge: ['Lunge', 'Стрибок', 'Прыжок'],
  'Neck snap': ['Neck snap', 'Перелом шиї', 'Перелом шеи'],
  Recontainment: [
    'Recontainment',
    'Відновлення умов утримання',
    'Восстановление условий содержания',
  ],
  'Explosive bracelet': [
    'Explosive bracelet',
    'Вибуховий браслет',
    'Взрывной браслет',
  ],
  'Pocket decay': [
    'Pocket decay',
    'Розпад у кишеньковому вимірі',
    'Распад в карманном измерении',
  ],
  'Tesla gate': ['Tesla gate', 'Ворота Тесла', 'Ворота Тесла'],
  'Fall damage': ['Fall damage', 'Падіння з висоти', 'Падение с высоты'],
  Decontamination: ['Decontamination', 'Деконтамінація', 'Деконтаминация'],
  Poison: ['Poison', 'Отруєння', 'Отравление'],
  Bleeding: ['Bleeding', 'Кровотеча', 'Кровотечение'],
  Asphyxiation: ['Asphyxiation', 'Задуха', 'Удушье'],
  Crushing: ['Crushing', 'Розчавлення', 'Раздавливание'],
});
const causeItems: Record<string, string> = {
  'HE grenade': 'GrenadeHE',
  'Pink candy': 'Pink',
  'Particle Disruptor': 'ParticleDisruptor',
};
export function equipment(item: string) {
  if (!item || item === 'None')
    return tr('Empty hands', 'Порожні руки', 'Пустые руки');
  const key = causeItems[item] ?? item.replace(/^Gun/, '');
  const label = equipmentNames[key];
  if (label) return label;
  const magazine =
    /^(StandardMag|ExtendedMag|DrumMag|LowcapMag|CylinderMag)(FMJ|AP|JHP|[567])$/.exec(
      key,
    );
  if (magazine) return equipmentNames[magazine[1]] + ' ' + magazine[2];
  return key
    .replace(/SCP(?=\d)/, 'SCP ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replaceAll('-', ' ');
}

export function landmarkName(name: string) {
  switch (name) {
    case 'Gate A':
      return named.EzGateA;
    case 'Gate B':
      return named.EzGateB;
    case 'Warhead':
      return tr('Warhead', 'Боєголовка', 'Боеголовка');
    case 'Escape':
      return tr('Escape', 'Втеча', 'Побег');
    default:
      return name;
  }
}
function meters(distance: number) {
  return language === 'en'
    ? distance + ' m'
    : String(distance).replace('.', ',') + ' м';
}
export function nearestLandmark(
  point: Point,
  landmarks: Geometry['landmarks'],
) {
  let distance = Infinity;
  let name = '';
  for (const mark of landmarks) {
    const gap = Math.hypot(point.x - mark.x, point.z - mark.z);
    if (gap < distance) {
      name = mark.name;
      distance = gap;
    }
  }
  return name ? `${landmarkName(name)} · ${meters(Math.round(distance))}` : '';
}
export function waypoint(
  current: Room | undefined,
  target: Room | undefined,
  distance: number,
  riding: boolean,
) {
  if (!target || !current) return '';
  const place =
    target.zone === 'Surface'
      ? zones.Surface
      : shortZone[target.zone] + ' · ' + roomName(target);
  if (current.zone !== target.zone || riding) return place;
  return target.id === current.id
    ? meters(distance)
    : place + ' · ' + meters(distance);
}
export const warheads: Record<string, string> = localized({
  idle: ['Not armed', 'Не зведено', 'Не взведена'],
  armed: ['Armed', 'Зведено', 'Взведена'],
  active: ['In progress', 'Відлік', 'Отсчёт'],
  detonated: ['Detonated', 'Підірвано', 'Взорвана'],
});
const abbreviations = {
  LightContainment: ['LCZ', 'ЛЗУ', 'ЛЗС'],
  HeavyContainment: ['HCZ', 'ВЗУ', 'ТЗС'],
  Entrance: ['EZ', 'ВЗ', 'ВЗ'],
  Surface: zoneNames.Surface,
} satisfies Record<Zone, Term>;
export const shortZone = localized(abbreviations);

export function unitQuery(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replaceAll('ё', 'е')
    .replace(/^сцп/, 'scp')
    .replace(/[\s-]+/g, ' ')
    .replace(/^(scp|бот|unit)(\d)/, '$1 $2');
}

export function matchesUnit(
  query: string,
  { id, role }: Pick<Unit, 'id' | 'role'>,
  room?: Room,
) {
  if (!query) return true;
  const terms: Term[] = [
    unitName(id),
    id > 1000 ? '' : 'Бот ' + number(id),
    roles[role] ?? roleName(role),
    factions[group(role)],
  ];
  if (room)
    terms.push(
      rooms[room.name] ??
        (room.name === 'Unnamed' ? corridors[room.shape] : undefined) ??
        roomName(room),
      zoneNames[room.zone],
      abbreviations[room.zone],
    );
  return terms
    .flat()
    .join(' ')
    .toLowerCase()
    .replaceAll('ё', 'е')
    .includes(query);
}
