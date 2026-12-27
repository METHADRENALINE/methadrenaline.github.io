import type { IconNode } from 'lucide';

export function svg(icon: IconNode, size = 16) {
  return `<svg width="${size}" height="${size}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">${icon
    .map(
      ([tag, attrs]) =>
        '<' +
        tag +
        ' ' +
        Object.entries(attrs)
          .map(([k, v]) => k + '="' + v + '"')
          .join(' ') +
        '/>',
    )
    .join('')}</svg>`;
}
export const get = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;
export const setText = (el: Element, text: string) => {
  if (el.textContent !== text) el.textContent = text;
};
export function fill(el: HTMLElement, html: string) {
  if (el.dataset.last !== html) {
    el.innerHTML = html;
    el.dataset.last = html;
  }
}
