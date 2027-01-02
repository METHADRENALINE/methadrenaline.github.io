import {
  isLanguage,
  language,
  languagePath,
  preferredLanguage,
  routeLanguage,
  setLanguage,
  type Language,
} from '../lib/i18n';
import { ui, type Label } from '../lib/interface';
import { pagePath } from '../lib/routes';
import { zones, type Zone } from '../lib/model';
import { get, setText } from './icons';

const key = 'site02.language';
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const picker = get('languages');
const toggle = get<HTMLButtonElement>('language');
const menu = get('language-menu');
const items = Array.from(
  menu.querySelectorAll<HTMLButtonElement>('[data-locale]'),
);
let address = routeLanguage(location.pathname);
let choice: string | null = null;
let fontsReady = !document.fonts;
let motion: Animation | undefined;
let fading: Animation[] = [];
let requested: Language;

if (document.fonts) {
  void Promise.all(
    ['Aa', 'ЄЇІҐёЯ'].map((sample) =>
      document.fonts.load('400 17px "Noto Sans"', sample),
    ),
  ).then(
    () => {
      fontsReady = true;
    },
    () => {},
  );
}

function read() {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function localize() {
  document.documentElement.lang = language;
  document.title = ui('title');
  document.querySelector<HTMLLinkElement>('link[rel="license"]')!.title =
    ui('artwork');
  for (const node of document.querySelectorAll<HTMLElement>('[data-text]'))
    setText(node, ui(node.dataset.text as Label));
  for (const node of document.querySelectorAll<HTMLElement>('[data-label]')) {
    const value = ui(node.dataset.label as Label);
    node.setAttribute('aria-label', value);
    if (node.hasAttribute('title')) node.title = value;
    if (node instanceof HTMLInputElement) node.placeholder = value;
  }
  for (const node of document.querySelectorAll<HTMLElement>(
    '[data-zone]:not([data-zone="all"])',
  ))
    setText(node, zones[node.dataset.zone as Zone]);
}

function settleMenu() {
  if (motion) {
    motion.onfinish = null;
    motion.cancel();
    motion = undefined;
  }
  menu.style.visibility = menu.inert ? 'hidden' : '';
  if (menu.inert) menu.style.removeProperty('font-family');
}

function showMenu(open: boolean, restoreFocus = false) {
  if (open === !menu.inert) return;
  toggle.setAttribute('aria-expanded', String(open));
  if (restoreFocus) toggle.focus({ preventScroll: true });
  menu.inert = !open;
  if (open && !fontsReady && !motion) menu.style.fontFamily = 'sans-serif';
  if (reduced.matches || !menu.animate) {
    settleMenu();
    return;
  }
  menu.style.visibility = '';
  if (motion) {
    motion.reverse();
    return;
  }
  motion = menu.animate([{ opacity: 0 }, { opacity: 1 }], {
    duration: open ? 300 : 220,
    direction: open ? 'normal' : 'reverse',
    fill: 'both',
    easing: 'cubic-bezier(0.3,0.1,0.25,1)',
  });
  motion.onfinish = settleMenu;
}

function openMenu(
  index = items.findIndex((b) => b.dataset.locale === requested),
) {
  showMenu(true);
  items[Math.max(0, index)].focus({ preventScroll: true });
}

function cancelFade() {
  for (const animation of fading) {
    animation.onfinish = null;
    animation.cancel();
  }
  fading = [];
}

export function setupLanguage(refresh: () => void, { syncPath = true } = {}) {
  const regions = Array.from(
    document.querySelectorAll<HTMLElement>(
      '#navigation, #not-found h1, #history, #playback, #map-tools, #analysis, .brand span, #systems, #status span, .bar h1, .bar h2, .zones, #legend, #notice, #compass span, #labels, #readout, #roster-list, #profile, #log, #categories, #log-unit, footer',
    ),
  );
  const apply = () => {
    setLanguage(requested);
    localize();
    refresh();
  };
  const update = (animate = true) => {
    const next = preferredLanguage(
      address,
      choice,
      navigator.languages?.length ? navigator.languages : [navigator.language],
    );
    if (syncPath) {
      const path = pagePath(new URL(location.href), next);
      if (location.href !== location.origin + path)
        history.replaceState(history.state, '', path);
    }
    if (requested === next) return;
    requested = next;
    get<HTMLAnchorElement>('monitor-link').href = languagePath(next);
    get<HTMLAnchorElement>('history-link').href =
      languagePath(next) + 'replays/';
    for (const button of items)
      button.setAttribute(
        'aria-checked',
        String(button.dataset.locale === next),
      );
    cancelFade();
    if (!animate || reduced.matches || !menu.animate || language === next) {
      apply();
      return;
    }
    const fade = (from: number, to: number, duration: number) =>
      regions.map((node) =>
        node.animate([{ opacity: from }, { opacity: to }], {
          duration,
          easing: 'ease-out',
          fill: 'both',
        }),
      );
    fading = fade(1, 0, 155);
    fading[0].onfinish = () => {
      cancelFade();
      apply();
      fading = fade(0, 1, 230);
      fading[0].onfinish = cancelFade;
    };
  };

  choice = read();
  menu.inert = true;
  settleMenu();
  menu.hidden = false;
  update(false);
  delete document.documentElement.dataset.starting;

  reduced.addEventListener('change', () => {
    if (!reduced.matches) return;
    settleMenu();
    cancelFade();
    if (language !== requested) apply();
  });
  toggle.onclick = () => (menu.inert ? openMenu() : showMenu(false));
  menu.onclick = (event) => {
    const locale = (event.target as Element).closest('button')?.dataset.locale;
    if (!isLanguage(locale)) return;
    address = choice = locale;
    try {
      localStorage.setItem(key, locale);
    } catch {}
    update();
    showMenu(false, true);
  };
  picker.onkeydown = (e) => {
    const { key } = e;
    if (e.target === toggle && (key === 'ArrowUp' || key === 'ArrowDown')) {
      e.preventDefault();
      openMenu(key === 'ArrowUp' ? items.length - 1 : 0);
      return;
    }
    if (menu.inert) return;
    if (key === 'Escape' || key === 'Tab') {
      if (key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
      }
      showMenu(false, true);
    } else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(key)) {
      e.preventDefault();
      const index = items.indexOf(document.activeElement as HTMLButtonElement);
      const next =
        key === 'Home'
          ? 0
          : key === 'End'
            ? items.length - 1
            : (index + (key === 'ArrowDown' ? 1 : -1) + items.length) %
              items.length;
      items[next].focus({ preventScroll: true });
    }
  };
  document.addEventListener('pointerdown', (e) => {
    if (!picker.contains(e.target as Node)) showMenu(false);
  });
  picker.addEventListener('focusout', (e) => {
    if (!(e.relatedTarget instanceof Node) || !picker.contains(e.relatedTarget))
      showMenu(false);
  });
  window.addEventListener('popstate', () => {
    address = routeLanguage(location.pathname);
    update();
  });
  window.addEventListener('languagechange', () => update());
  window.addEventListener('storage', (e) => {
    if (e.key !== key && e.key !== null) return;
    choice = read();
    update();
  });
}
