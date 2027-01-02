export const languages = {
  en: 'English',
  uk: 'Українська',
  ru: 'Русский',
} as const;
export type Language = keyof typeof languages;
export let language: Language = 'en';

export function setLanguage(next: Language) {
  language = next;
}

export function tr(
  en: string,
  uk: string,
  ru: string,
  locale: Language = language,
) {
  return locale === 'uk' ? uk : locale === 'ru' ? ru : en;
}

export function unitName(id: number) {
  if (id > 1000) return tr('Player ', 'Гравець ', 'Игрок ') + id;
  return '[NPC] Unit ' + String(id).padStart(2, '0');
}

export function languagePath(locale: Language) {
  return '/' + (locale === 'uk' ? 'ua' : locale) + '/';
}

export function routeLanguage(path: string) {
  return (Object.keys(languages) as Language[]).find(
    (locale) =>
      path.startsWith(languagePath(locale)) ||
      languagePath(locale) === path + '/',
  );
}

export function isLanguage(value: unknown): value is Language {
  return value === 'en' || value === 'uk' || value === 'ru';
}

export function preferredLanguage(
  route: Language | undefined,
  saved: string | null,
  browser: readonly string[],
): Language {
  if (route) return route;
  if (isLanguage(saved)) return saved;
  for (const tag of browser) {
    const code = tag.split('-', 1)[0].toLowerCase();
    if (isLanguage(code)) return code;
  }
  return 'en';
}
