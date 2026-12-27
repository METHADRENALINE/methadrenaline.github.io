import test from 'node:test';
import assert from 'node:assert/strict';
import { activity, assignment, effectName, perkName } from '../src/lib/game.ts';
import { setLanguage } from '../src/lib/i18n.ts';
import { equipment } from '../src/lib/model.ts';

test.afterEach(() => setLanguage('en'));

test('the same decision, preference and memory follow language changes', () => {
  const data = [
    'Studying the map',
    'Riding the lift',
    'Prefers arrests',
    'SCP 914 located',
  ];
  setLanguage('uk');
  assert.deepEqual(data.map(activity), [
    'Вивчає мапу',
    'Їде в ліфті',
    'Віддає перевагу затриманню',
    'Знає, де SCP 914',
  ]);
  setLanguage('ru');
  assert.deepEqual(data.map(activity), [
    'Изучает карту',
    'Едет в лифте',
    'Предпочитает задерживать',
    'Знает, где SCP 914',
  ]);
  setLanguage('en');
  assert.deepEqual(data.map(activity), data);
});

test('loot names use the same terms as the inventory and the perk list', () => {
  for (const language of ['uk', 'ru', 'en']) {
    setLanguage(language);
    assert.equal(
      activity('Keycard Research Coordinator'),
      equipment('KeycardResearchCoordinator'),
    );
    assert.equal(activity('Shotgun'), equipment('GunShotgun'));
    assert.equal(activity('Site 02 map'), equipment('Site 02 Map'));
    assert.equal(activity('Gun Game'), perkName('Gun Game'));
  }
});

test('perk progress and changing plugin labels keep their values', () => {
  setLanguage('ru');
  assert.equal(perkName('Pursuit · 1/3'), 'Погоня · 1/3');
  assert.equal(
    perkName('Shopkeeper | Shop Level 4'),
    'Лавочник · Уровень магазина 4',
  );
  setLanguage('uk');
  assert.equal(perkName('Random Perk (Epic)'), 'Випадковий перк (Епічний)');
  assert.equal(
    perkName('Trailblazer | Tracked Item: GunShotgun | Cooldown: 12s'),
    'Першопроходець · Предмет відстеження · Дробовик · Відновлення 12 с',
  );
  assert.equal(perkName('New perk · 4/5'), 'New perk · 4/5');
});

test('assignments, actions and effects have separate meanings', () => {
  setLanguage('uk');
  assert.equal(assignment('Escort'), 'Конвоїр');
  assert.equal(activity('Escort'), 'Супровід');
  assert.equal(effectName('Scp207'), 'SCP 207');
  assert.equal(effectName('MovementBoost'), 'Прискорення');
  setLanguage('ru');
  assert.equal(effectName('MovementBoost'), 'Ускорение');
  assert.equal(assignment('Hunter'), 'Охотник');
  setLanguage('en');
  assert.equal(effectName('MovementBoost'), 'Movement Boost');
});
