import test from 'node:test';
import assert from 'node:assert/strict';
import { pagePath, route } from '../src/lib/routes.ts';
import { routeLanguage } from '../src/lib/i18n.ts';

const id = 'ab0123456789ab0123456789';
const url = (path) => new URL(path, 'https://example.org');

test('old bookmarks open the same view at a clean address', () => {
  for (const [hash, path, view] of [
    ['#monitor', '/ua/', 'monitor'],
    ['#history', '/ua/replays/', 'history'],
    ['#replay/' + id, '/ua/replays/?round=' + id, 'replay'],
  ]) {
    assert.equal(pagePath(url('/ua/' + hash), 'uk'), path);
    assert.equal(route(url(path)).view, view);
    assert.equal(pagePath(url(path), 'uk'), path);
  }
});

test('changing language preserves the selected replay', () => {
  const replay = url('/ua/replays/?round=' + id);
  assert.equal(routeLanguage(replay.pathname), 'uk');
  for (const lang of ['en', 'ru']) {
    const next = url(pagePath(replay, lang));
    assert.equal(next.pathname, '/' + lang + '/replays/');
    assert.equal(route(next).id, id);
  }
});

test('invalid replay IDs and unrelated fragments never become replay requests', () => {
  assert.equal(pagePath(url('/#replay/bad'), 'en'), '/en/');
  assert.equal(
    pagePath(url('/ru/replays/?round=bad#top'), 'ru'),
    '/ru/replays/',
  );
  assert.equal(pagePath(url('/ua/?v=2#monitor'), 'uk'), '/ua/?v=2');
});
