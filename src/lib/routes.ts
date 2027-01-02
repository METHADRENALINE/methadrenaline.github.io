import { languagePath, type Language } from './i18n.ts';

export function route(url: URL) {
  const legacy = /^#replay\/([a-f0-9]{24})$/.exec(url.hash);
  if (legacy) return { view: 'replay', id: legacy[1] };
  if (url.hash === '#history') return { view: 'history' };
  if (url.hash === '#monitor' || !url.pathname.endsWith('/replays/'))
    return { view: 'monitor' };
  const id = url.searchParams.get('round');
  return id && /^[a-f0-9]{24}$/.test(id)
    ? { view: 'replay', id }
    : { view: 'history' };
}

export function pagePath(url: URL, locale: Language) {
  const { view, id } = route(url);
  const params = new URLSearchParams(url.search);
  if (id) params.set('round', id);
  else params.delete('round');
  const path = languagePath(locale) + (view === 'monitor' ? '' : 'replays/');
  return params.size ? path + '?' + params : path;
}
