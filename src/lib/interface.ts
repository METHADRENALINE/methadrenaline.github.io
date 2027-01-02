import { language, tr } from './i18n.ts';

const labels = {
  monitor: ['Monitor', 'Монітор', 'Монитор'],
  history: ['Replays', 'Повтори', 'Повторы'],
  replay: ['Replay', 'Повтор', 'Повтор'],
  recap: ['Round summary', 'Підсумки раунду', 'Итоги раунда'],
  playback: ['Playback', 'Відтворення', 'Воспроизведение'],
  title: ['Site 02 | Monitor', 'Зона 02 | Монітор', 'Зона 02 | Монитор'],
  notFound: ['Page not found', 'Сторінку не знайдено', 'Страница не найдена'],
  artwork: [
    'Personnel artwork',
    'Ілюстрації персонажів',
    'Иллюстрации персонажей',
  ],
  license: ['MIT License', 'Ліцензія MIT', 'Лицензия MIT'],
  language: ['Change language', 'Змінити мову', 'Сменить язык'],
  decon: ['Decontamination', 'Деконтамінація', 'Деконтаминация'],
  autoWarhead: ['Auto Warhead', 'Автозапуск', 'Автозапуск'],
  warhead: ['Warhead', 'Боєголовка', 'Боеголовка'],
  clock: ['Round time', 'Час раунду', 'Время раунда'],
  map: ['Facility map', 'Мапа комплексу', 'Карта комплекса'],
  zone: ['Zones', 'Зони', 'Зоны'],
  all: ['All zones', 'Усі зони', 'Все зоны'],
  north: ['N', 'Пн', 'С'],
  plus: ['Zoom in', 'Збільшити', 'Приблизить'],
  minus: ['Zoom out', 'Зменшити', 'Отдалить'],
  center: ['Fit map', 'Показати всю мапу', 'Показать всю карту'],
  legend: ['Filter by faction', 'Фільтр за фракцією', 'Фильтр по фракции'],
  roster: ['Personnel', 'Персонал', 'Персонал'],
  find: ['Find a unit', 'Знайти бота', 'Найти бота'],
  search: [
    'Find a unit, role or room',
    'Пошук за ботом, роллю або кімнатою',
    'Поиск по боту, роли или комнате',
  ],
  close: ['Close search', 'Закрити пошук', 'Закрыть поиск'],
  journal: ['Event log', 'Журнал подій', 'Журнал событий'],
  filters: ['Event filters', 'Фільтри подій', 'Фильтры событий'],
  pause: ['Pause log', 'Призупинити журнал', 'Приостановить журнал'],
  live: ['Live', 'Наживо', 'В игре'],
  ended: ['Ended', 'Завершено', 'Завершён'],
  private: ['Private', 'Приватний', 'Приватный'],
  offline: ['Offline', 'Офлайн', 'Офлайн'],
  connecting: ['Connecting', 'З’єднання', 'Подключение'],
  lobby: ['Lobby', 'Лобі', 'Лобби'],
  unknown: ['Unknown', 'Невідомо', 'Неизвестно'],
  offlineTitle: ['No signal', 'Немає зв’язку', 'Нет связи'],
  offlineNote: [
    'Reconnecting to the server',
    'Відновлюємо з’єднання із сервером',
    'Восстанавливаем соединение с сервером',
  ],
  lobbyTitle: [
    'Waiting for the next round',
    'Очікуємо на наступний раунд',
    'Ждём следующий раунд',
  ],
  lobbyNote: [
    'The map will appear when the round starts.',
    'Мапа з’явиться на початку раунду.',
    'Карта появится в начале раунда.',
  ],
  privateTitle: [
    'Players have joined',
    'До гри приєдналися гравці',
    'К игре присоединились игроки',
  ],
  privateNote: [
    'The map will return in the next NPC round.',
    'Мапа знову з’явиться, коли в раунді будуть лише боти.',
    'Карта вернётся, когда в раунде останутся только боты.',
  ],
  connectingTitle: [
    'Connecting to the facility',
    'З’єднуємося з комплексом',
    'Подключаемся к комплексу',
  ],
  noScript: [
    'Enable JavaScript to watch the round.',
    'Щоб спостерігати за раундом, увімкніть JavaScript.',
    'Включите JavaScript, чтобы следить за раундом.',
  ],
} as const;

export type Label = keyof typeof labels;

export function ui(key: Label, locale = language) {
  const [en, uk, ru] = labels[key];
  return tr(en, uk, ru, locale);
}
