import test from 'node:test';
import assert from 'node:assert/strict';
import {
  preferredLanguage,
  languagePath,
  routeLanguage,
  unitName,
  setLanguage,
} from '../src/lib/i18n.ts';
import { ui } from '../src/lib/interface.ts';
import { categoryLabel } from '../src/lib/journal.ts';
import { zoneName, matchesUnit, unitQuery } from '../src/lib/model.ts';

test('switching languages preserves a personnel search in any supported language', (t) => {
  t.after(() => setLanguage('en'));
  const scientist = { id: 8, role: 'Scientist' };
  const room = { name: 'HczServers', zone: 'HeavyContainment' };
  for (const locale of ['en', 'uk', 'ru']) {
    setLanguage(locale);
    for (const query of [
      'Бот08',
      'Unit 08',
      '[NPC] Unit 08',
      'Ученый',
      'Учёный',
      'Науковець',
      'Scientist',
      'Серверна',
      'Servers',
      'ВЗУ',
      'ТЗС',
      'HCZ',
    ])
      assert.equal(matchesUnit(unitQuery(query), scientist, room), true, query);
    assert.equal(matchesUnit(unitQuery('Бот 09'), scientist, room), false);
    assert.equal(
      matchesUnit(unitQuery('СЦП-096'), { id: 10, role: 'Scp096' }),
      true,
    );
  }
});

test('URL, saved preference and ordered browser languages take precedence in that order', () => {
  assert.equal(preferredLanguage(routeLanguage('/ua/'), 'ru', ['en-GB']), 'uk');
  assert.equal(preferredLanguage(routeLanguage('/'), 'ru', ['uk-UA']), 'ru');
  assert.equal(
    preferredLanguage(undefined, 'de', ['de-DE', 'UK-UA', 'en']),
    'uk',
  );
  assert.equal(
    preferredLanguage(undefined, null, ['fr', 'ru-RU', 'en-US']),
    'ru',
  );
  assert.equal(preferredLanguage(undefined, null, ['en-US', 'uk-UA']), 'en');
  assert.equal(preferredLanguage(undefined, null, ['de']), 'en');
  assert.equal(preferredLanguage(undefined, null, []), 'en');
});
test('direct links accept the same Ukrainian path as the personal website', () => {
  for (const locale of ['uk', 'ru', 'en']) {
    assert.equal(routeLanguage(languagePath(locale)), locale);
    assert.equal(routeLanguage(languagePath(locale).slice(0, -1)), locale);
  }
  assert.equal(languagePath('uk'), '/ua/');
  assert.equal(routeLanguage('/unrelated/'), undefined);
});
test('independent initial pages and subsequent language choices keep their own text', (t) => {
  t.after(() => setLanguage('en'));
  setLanguage('uk');
  assert.equal(ui('roster'), 'Персонал');
  assert.equal(ui('map'), 'Мапа комплексу');
  assert.equal(ui('map', 'ru'), 'Карта комплекса');
  assert.equal(ui('map', 'en'), 'Facility map');
  assert.equal(zoneName('Surface'), 'Поверхня');
  assert.equal(zoneName('Surface', 'ru'), 'Поверхность');
  assert.equal(categoryLabel('Items', 'en'), 'Items');
  assert.equal(unitName(8), '[NPC] Unit 08');
  setLanguage('ru');
  assert.equal(unitName(8), '[NPC] Unit 08');
  assert.equal(ui('journal'), 'Журнал событий');
  setLanguage('en');
  assert.equal(unitName(8), '[NPC] Unit 08');
  assert.equal(unitName(128), '[NPC] Unit 128');
  assert.equal(ui('live'), 'Live');
});
