import { language, tr } from './i18n.ts';
import { equipment } from './model.ts';

type Translations = Record<string, [string, string]>;

function translate(dictionary: Translations, value: string) {
  return Object.hasOwn(dictionary, value)
    ? tr(value, ...dictionary[value])
    : value;
}

const behavior: Translations = {
  'Taking candy from SCP 330': [
    'Бере цукерку із SCP 330',
    'Берёт конфету из SCP 330',
  ],
  'Upgrading an item in SCP 914': [
    'Покращує предмет у SCP 914',
    'Улучшает предмет в SCP 914',
  ],
  'Steals upgraded cards': [
    'Краде покращені картки',
    'Крадёт улучшенные карты',
  ],
  Wait: ['Очікування', 'Ожидание'],
  Explore: ['Розвідка', 'Разведка'],
  Search: ['Пошук', 'Поиск'],
  Escape: ['Втеча', 'Побег'],
  Loot: ['Збір припасів', 'Сбор припасов'],
  Fight: ['Бій', 'Бой'],
  Retreat: ['Відступ', 'Отступление'],
  Escort: ['Супровід', 'Сопровождение'],
  Follow: ['Рух за союзником', 'Следование за союзником'],
  Ambush: ['Засідка', 'Засада'],
  Hide: ['Сховатися', 'Спрятаться'],
  Support: ['Підтримка', 'Поддержка'],
  Objective: ['Виконання завдання', 'Выполнение задачи'],
  Patrol: ['Патрулювання', 'Патрулирование'],
  Stationary: ['Стоїть на місці', 'Стоит на месте'],
  'Riding the lift': ['Їде в ліфті', 'Едет в лифте'],
  'Crossing a doorway': ['Проходить крізь двері', 'Проходит через дверь'],
  Crouching: ['Рухається навприсядки', 'Движется пригнувшись'],
  Sneaking: ['Крадеться', 'Крадётся'],
  Walking: ['Іде', 'Идёт'],
  Sprinting: ['Біжить', 'Бежит'],
  'Monitoring cameras': ['Стежить за камерами', 'Следит за камерами'],
  'Waiting for glass to break': [
    'Чекає, поки розіб’ється скло',
    'Ждёт, пока разобьётся стекло',
  ],
  'Selecting a floor': ['Вибирає поверх', 'Выбирает этаж'],
  'Calling a lift': ['Викликає ліфт', 'Вызывает лифт'],
  'Preparing a grenade': ['Готує гранату', 'Готовит гранату'],
  'Studying the map': ['Вивчає мапу', 'Изучает карту'],
  'Modifying a weapon': ['Модифікує зброю', 'Модифицирует оружие'],
  'Disabling a generator': ['Вимикає генератор', 'Отключает генератор'],
  'Activating a generator': ['Активує генератор', 'Активирует генератор'],
  'Breaking the containment glass': [
    'Розбиває захисне скло',
    'Разбивает защитное стекло',
  ],
  'Collecting the upgraded card': [
    'Забирає поліпшену картку',
    'Забирает улучшенную карточку',
  ],
  'Upgrading a card in SCP 914': [
    'Поліпшує картку в SCP 914',
    'Улучшает карточку в SCP 914',
  ],
  'Attempting to start the warhead': [
    'Намагається запустити боєголовку',
    'Пытается запустить боеголовку',
  ],
  'Opening a locker': ['Відчиняє шафку', 'Открывает шкафчик'],
  'Heading to the armory': ['Прямує до арсеналу', 'Идёт в арсенал'],
  'Heading to Light Containment': [
    'Прямує до легкої зони',
    'Идёт в лёгкую зону',
  ],
  'Heading to Heavy Containment': [
    'Прямує до важкої зони',
    'Идёт в тяжёлую зону',
  ],
  'Heading to Entrance': ['Прямує до вхідної зони', 'Идёт во входную зону'],
  'Heading to the surface': ['Прямує на поверхню', 'Идёт на поверхность'],
  'Checking the candy lab': [
    'Оглядає лабораторію з цукерками',
    'Осматривает лабораторию с конфетами',
  ],
  'Checking the room for supplies': [
    'Шукає припаси в кімнаті',
    'Ищет припасы в комнате',
  ],
  'Recovering health': ['Відновлює здоров’я', 'Восстанавливает здоровье'],
  'Eating candy': ['Їсть цукерку', 'Ест конфету'],
  'Treating a teammate': ['Лікує союзника', 'Лечит союзника'],
  'Returning friendly fire': [
    'Відповідає вогнем на постріли союзника',
    'Открывает ответный огонь по союзнику',
  ],
  'Aiming down sights': ['Дивиться в приціл', 'Смотрит в прицел'],
  'Detaining a prisoner': ['Затримує в’язня', 'Задерживает заключённого'],
  'Keeping up with the guard': ['Іде за охоронцем', 'Идёт за охранником'],
  'Waiting for the hunt': ['Чекає на початок полювання', 'Ждёт начала охоты'],
  'Avoiding SCP 096': ['Уникає SCP 096', 'Избегает SCP 096'],
  'Answering the doctor’s call': [
    'Відгукується на поклик лікаря',
    'Откликается на зов доктора',
  ],
  'Feeding on a body': ['Поїдає тіло', 'Пожирает тело'],
  'Reviving a body': ['Оживляє мерця', 'Оживляет мертвеца'],
  'Taking a disguise': ['Маскується', 'Маскируется'],
  'Checking the last contact': [
    'Перевіряє місце останнього контакту',
    'Проверяет место последнего контакта',
  ],
  'Evacuating the zone': ['Евакуюється із зони', 'Эвакуируется из зоны'],
  'Evacuation point located': ['Знає місце евакуації', 'Знает место эвакуации'],
  'SCP 914 located': ['Знає, де SCP 914', 'Знает, где SCP 914'],
  'Active camera spotted': [
    'Помітив активну камеру',
    'Заметил активную камеру',
  ],
  'Warhead lever located': [
    'Знайшов важіль боєголовки',
    'Нашёл рычаг боеголовки',
  ],
  'Warhead panel located': [
    'Знайшов панель боєголовки',
    'Нашёл панель боеголовки',
  ],
  'Remembers SCP 096': ['Пам’ятає SCP 096', 'Помнит SCP 096'],
  'Recent contact': ['Нещодавно бачив ворога', 'Недавно видел врага'],
  'Seeks an O5 card': ['Шукає картку O5', 'Ищет карточку O5'],
  'Seeks gate access': ['Шукає доступ до воріт', 'Ищет доступ к воротам'],
  'Seeks checkpoint access': ['Шукає доступ до КПП', 'Ищет доступ к КПП'],
  'Favors SCP 914': ['Віддає перевагу SCP 914', 'Предпочитает SCP 914'],
  'Attacks rival civilians': [
    'Атакує цивільних із ворожої команди',
    'Атакует гражданских из вражеской команды',
  ],
  'Prefers arrests': ['Віддає перевагу затриманню', 'Предпочитает задерживать'],
  'Takes the other gate': ['Обирає інші ворота', 'Выбирает другие ворота'],
  'Modifies weapons': ['Модифікує зброю', 'Модифицирует оружие'],
  'Prioritizes weapons': ['Насамперед шукає зброю', 'Первым делом ищет оружие'],
  'Willing to arm the warhead': [
    'Готовий активувати боєголовку',
    'Готов активировать боеголовку',
  ],
  'Closes gates': ['Зачиняє ворота', 'Закрывает ворота'],
  'Jumps railings': ['Перестрибує через поручні', 'Перепрыгивает через перила'],
  'Only takes Epic perks or better': [
    'Бере лише епічні та рідкісніші перки',
    'Берёт только эпические и более редкие перки',
  ],
};

export function activity(value: string) {
  if (!value) return value;
  if (Object.hasOwn(behavior, value)) return translate(behavior, value);
  if (value === 'Site 02 map') return equipment('Site 02 Map');
  const perk = perkName(value);
  if (perk !== value || Object.hasOwn(perks, value)) return perk;
  return equipment(value.replace(/([a-z]) ([A-Z])/g, '$1$2'));
}

const assignments: Translations = {
  Hunter: ['Мисливець', 'Охотник'],
  Escort: ['Конвоїр', 'Конвоир'],
  Paravoz: ['Паровоз', 'Паравоз'],
};

export function assignment(value: string) {
  return translate(assignments, value);
}

const perks: Translations = {
  'Advanced Perk Slot Upgrade': [
    'Розширені слоти перків',
    'Расширенные слоты перков',
  ],
  'Armory Kit': ['Збройовий набір', 'Оружейный набор'],
  'Army Builder': ['Армія мерців', 'Армия мертвецов'],
  Baller: ['Майстер м’яча', 'Мастер мяча'],
  'Blast Resistant': ['Вибухостійкість', 'Взрывостойкость'],
  Bleeding: ['Кровотеча', 'Кровотечение'],
  'Bomb Duck': ['Качка з бомбою', 'Утка с бомбой'],
  'Bomb Hen': ['Курка з бомбою', 'Курица с бомбой'],
  Bomba: ['Бомба', 'Бомба'],
  Bully: ['Задирака', 'Задира'],
  'Defensive Speed': ['Захисне прискорення', 'Защитное ускорение'],
  Detonator: ['Детонатор', 'Детонатор'],
  Diseased: ['Заражений', 'Заражённый'],
  'Door Technician': ['Майстер дверей', 'Мастер дверей'],
  'Efficient Reanimation': ['Ефективне воскресіння', 'Эффективное воскрешение'],
  'Endless Decay': ['Нескінченний розпад', 'Бесконечный распад'],
  Endurance: ['Витривалість', 'Выносливость'],
  Exhibitionist: ['Ексгібіціоніст', 'Эксгибиционист'],
  'Fast Hands': ['Спритні руки', 'Ловкие руки'],
  'Flesh Decay': ['Розпад плоті', 'Распад плоти'],
  Furnace: ['Піч', 'Печь'],
  Gambler: ['Азартний гравець', 'Азартный игрок'],
  Ghostly: ['Примарний', 'Призрачный'],
  'God Mode': ['Режим бога', 'Режим бога'],
  'Gun Game': ['Збройова гонка', 'Гонка вооружений'],
  'Gun Melter': ['Плавильник набоїв', 'Плавильщик патронов'],
  Headtapper: ['Мисливець за головами', 'Охотник за головами'],
  'Hit and Run': ['Удар і втеча', 'Удар и побег'],
  Infector: ['Рознощик зарази', 'Разносчик заразы'],
  'Life Consumption': ['Поглинання життя', 'Поглощение жизни'],
  'Limb Break': ['Перелом', 'Перелом'],
  'Lock Picker': ['Зломщик', 'Взломщик'],
  Marathoner: ['Марафонець', 'Марафонец'],
  'Mass Operation': ['Масове воскресіння', 'Массовое воскрешение'],
  Medic: ['Медик', 'Медик'],
  'Micro Missiles': ['Мікроракети', 'Микроракеты'],
  Mitosis: ['Мітоз', 'Митоз'],
  'Naughty Hunter': ['Мисливець на бешкетників', 'Охотник на озорников'],
  Ninjutsu: ['Ніндзюцу', 'Ниндзюцу'],
  Outburst: ['Спалах', 'Вспышка'],
  Overlord: ['Повелитель мерців', 'Повелитель мертвецов'],
  'Perk Slot Upgrade': [
    'Додаткові слоти перків',
    'Дополнительные слоты перков',
  ],
  Phantom: ['Фантом', 'Фантом'],
  Phoenix: ['Фенікс', 'Феникс'],
  'Pizza Man': ['Піцайоло', 'Пиццайоло'],
  'Poison Cloud': ['Отруйна хмара', 'Ядовитое облако'],
  'Power efficiency': ['Енергоефективність', 'Энергоэффективность'],
  Pursuit: ['Погоня', 'Погоня'],
  'Race Car': ['Болід', 'Болид'],
  Raise: ['Підвищення', 'Повышение'],
  'Random Perk': ['Випадковий перк', 'Случайный перк'],
  'Random Perks': ['Випадкові перки', 'Случайные перки'],
  'Rapid recharge': ['Швидке заряджання', 'Быстрая зарядка'],
  'Ready Up': ['Напоготові', 'Наготове'],
  Reaper: ['Жнець', 'Жнец'],
  Regeneration: ['Регенерація', 'Регенерация'],
  Resilience: ['Стійкість', 'Стойкость'],
  Resupplier: ['Постачальник', 'Снабженец'],
  Rocketeer: ['Ракетник', 'Ракетчик'],
  Saiyan: ['Саян', 'Сайян'],
  Scouter: ['Скаут', 'Скаут'],
  'Shared Consumption': ['Спільне поглинання', 'Общее поглощение'],
  Sharpshooter: ['Влучний стрілець', 'Меткий стрелок'],
  Shopkeeper: ['Крамар', 'Лавочник'],
  Siphon: ['Висмоктування', 'Высасывание'],
  'Sixth Sense': ['Шосте чуття', 'Шестое чувство'],
  'Slot Upgrade': ['Додатковий слот', 'Дополнительный слот'],
  Soulbound: ['Зв’язок душ', 'Связь душ'],
  Speedster: ['Спринтер', 'Спринтер'],
  Streamer: ['Стример', 'Стример'],
  'Super Regeneration': ['Суперрегенерація', 'Суперрегенерация'],
  'Tactical Retreat': ['Тактичний відступ', 'Тактическое отступление'],
  Tank: ['Танк', 'Танк'],
  'Team Player': ['Командний гравець', 'Командный игрок'],
  Telefragger: ['Телефрагер', 'Телефрагер'],
  Trailblazer: ['Першопроходець', 'Первопроходец'],
  'Trick Or Treater': ['Солодощі або смерть', 'Сладость или смерть'],
  Turret: ['Турель', 'Турель'],
  Vampire: ['Вампір', 'Вампир'],
};

const rarities: Translations = {
  Common: ['Звичайний', 'Обычный'],
  Uncommon: ['Незвичайний', 'Необычный'],
  Rare: ['Рідкісний', 'Редкий'],
  Epic: ['Епічний', 'Эпический'],
  Legendary: ['Легендарний', 'Легендарный'],
  Mythic: ['Міфічний', 'Мифический'],
  Secret: ['Таємний', 'Секретный'],
};

function perkPart(value: string) {
  const rarity = /^Random Perk \((\w+)\)$/.exec(value);
  if (rarity)
    return (
      translate(perks, 'Random Perk') +
      ' (' +
      translate(rarities, rarity[1]) +
      ')'
    );
  if (value.startsWith('Tracked Item: '))
    return (
      tr('Tracked item', 'Предмет відстеження', 'Отслеживаемый предмет') +
      ' · ' +
      equipment(value.slice('Tracked Item: '.length))
    );
  if (value.startsWith('Cooldown: '))
    return (
      tr('Cooldown', 'Відновлення', 'Перезарядка') +
      ' ' +
      value.slice('Cooldown: '.length).replace(/s$/, ' с')
    );
  if (value.startsWith('Shop Level '))
    return (
      tr('Shop level', 'Рівень крамниці', 'Уровень магазина') +
      ' ' +
      value.slice('Shop Level '.length)
    );
  if (value.startsWith('Level '))
    return (
      tr('Level', 'Рівень', 'Уровень') +
      ' ' +
      value.slice('Level '.length).replace('MAX', 'МАКС.')
    );
  return translate(perks, value);
}

export function perkName(value: string) {
  if (language === 'en') return value;
  const [name, ...levels] = value.split(' · ');
  return [...name.split(' | ').map(perkPart), ...levels].join(' · ');
}

const effects: Translations = {
  AmnesiaItems: ['Амнезія предметів', 'Амнезия предметов'],
  AmnesiaVision: ['Зорова амнезія', 'Зрительная амнезия'],
  AnomalousRegeneration: ['Аномальна регенерація', 'Аномальная регенерация'],
  AnomalousTarget: ['Аномальна ціль', 'Аномальная цель'],
  AntiScp207: ['Анти SCP 207', 'Анти SCP 207'],
  Asphyxiated: ['Асфіксія', 'Асфиксия'],
  BarbedWire: ['Колючий дріт', 'Колючая проволока'],
  BecomingFlamingo: ['Перетворення на фламінго', 'Превращение во фламинго'],
  Bleeding: ['Кровотеча', 'Кровотечение'],
  Blindness: ['Сліпота', 'Слепота'],
  Blurred: ['Нечіткий зір', 'Размытое зрение'],
  BodyshotReduction: [
    'Менша шкода від влучань у тулуб',
    'Снижение урона от попаданий в корпус',
  ],
  Burned: ['Опік', 'Ожог'],
  CardiacArrest: ['Зупинка серця', 'Остановка сердца'],
  CardiacHealthIndicator: ['Показник роботи серця', 'Индикатор работы сердца'],
  Concussed: ['Контузія', 'Контузия'],
  Corroding: ['Корозія', 'Коррозия'],
  DamageReduction: ['Зменшення шкоди', 'Снижение урона'],
  Deafened: ['Глухота', 'Глухота'],
  Decontaminating: ['Деконтамінація', 'Деконтаминация'],
  Disabled: ['Обмежена рухливість', 'Ограниченная подвижность'],
  Ensnared: ['Знерухомлення', 'Обездвиживание'],
  Exhausted: ['Виснаження', 'Истощение'],
  Fade: ['Затемнення', 'Затемнение'],
  Flashed: ['Засліплення спалахом', 'Ослепление вспышкой'],
  FocusedVision: ['Зосереджений погляд', 'Сфокусированное зрение'],
  FogControl: ['Керування туманом', 'Управление туманом'],
  Ghostly: ['Примарність', 'Призрачность'],
  Grappled: ['Захоплення', 'Захват'],
  HeavyFooted: ['Важка хода', 'Тяжёлая поступь'],
  Hemorrhage: ['Крововилив', 'Кровоизлияние'],
  Hexed: ['Прокляття', 'Проклятие'],
  InsufficientLighting: ['Недостатнє освітлення', 'Недостаточное освещение'],
  Invigorated: ['Бадьорість', 'Бодрость'],
  Invisible: ['Невидимість', 'Невидимость'],
  Lightweight: ['Легкість', 'Лёгкость'],
  Metal: ['Металеве тіло', 'Металлическое тело'],
  MouseLock: ['Блокування миші', 'Блокировка мыши'],
  MovementBoost: ['Прискорення', 'Ускорение'],
  NightVision: ['Нічний зір', 'Ночное зрение'],
  OrangeCandy: ['Помаранчева цукерка', 'Оранжевая конфета'],
  OrangeWitness: ['Помаранчевий свідок', 'Оранжевый свидетель'],
  PitDeath: ['Загибель у проваллі', 'Гибель в пропасти'],
  PocketCorroding: [
    'Корозія в кишеньковому вимірі',
    'Коррозия в карманном измерении',
  ],
  Poisoned: ['Отруєння', 'Отравление'],
  Prismatic: ['Призматичний ефект', 'Призматический эффект'],
  RainbowTaste: ['Смак веселки', 'Вкус радуги'],
  Scanned: ['Сканування', 'Сканирование'],
  Scp1344Detected: [
    'Виявлено за допомогою SCP 1344',
    'Обнаружен с помощью SCP 1344',
  ],
  Scp1509Resurrected: [
    'Воскресіння за допомогою SCP 1509',
    'Воскрешение с помощью SCP 1509',
  ],
  SeveredEyes: ['Втрата очей', 'Потеря глаз'],
  SeveredHands: ['Втрата рук', 'Потеря рук'],
  SilentWalk: ['Безшумна хода', 'Бесшумная ходьба'],
  Sinkhole: ['Провалля', 'Воронка'],
  SlowMetabolism: ['Повільний обмін речовин', 'Замедленный обмен веществ'],
  Slowness: ['Уповільнення', 'Замедление'],
  SoundtrackMute: ['Музику вимкнено', 'Музыка отключена'],
  SpawnProtected: ['Захист після появи', 'Защита после появления'],
  Spicy: ['Вогняне дихання', 'Огненное дыхание'],
  Stained: ['Забруднення', 'Загрязнение'],
  Strangled: ['Удушення', 'Удушение'],
  SugarCrave: ['Потяг до солодкого', 'Тяга к сладкому'],
  SugarHigh: ['Цукрова ейфорія', 'Сахарная эйфория'],
  SugarRush: ['Приплив енергії від цукру', 'Прилив энергии от сахара'],
  TemporaryBypass: ['Тимчасовий обхід обмежень', 'Временный обход ограничений'],
  Traumatized: ['Психологічна травма', 'Психологическая травма'],
  TraumatizedByEvil: ['Травма від зла', 'Травма от зла'],
  Vitality: ['Життєва сила', 'Жизненная сила'],
  WhiteCandy: ['Біла цукерка', 'Белая конфета'],
};

export function effectName(value: string) {
  if (language !== 'en' && Object.hasOwn(effects, value))
    return translate(effects, value);
  return value
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/Scp(?=\d)/, 'SCP ');
}
