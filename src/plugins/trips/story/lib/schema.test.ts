import { expect, it } from 'vitest';
import { doodleInput, leadInput, noteInput, personInput, startInput } from './schema';

const ok = (schema: { safeParse: (v: unknown) => { success: boolean } }, v: unknown) =>
  schema.safeParse(v).success;

it('note: 1 to 200 characters', () => {
  expect(ok(noteInput, '  ')).toBe(false);
  expect(ok(noteInput, 'a'.repeat(200))).toBe(true);
  expect(ok(noteInput, 'a'.repeat(201))).toBe(false);
  expect(noteInput.parse('a\r\nb')).toBe('a\nb');
  expect(ok(noteInput, 'a\r\n'.repeat(99) + 'aa')).toBe(true); // 200 as the form counts
});

it('lead: blank means automatic, at most 120', () => {
  expect(leadInput.parse(' ')).toBeNull();
  expect(leadInput.parse(' Xin chào ')).toBe('Xin chào');
  expect(ok(leadInput, 'a'.repeat(121))).toBe(false);
});

it('person: name 1 to 30 and a known ink', () => {
  expect(personInput.parse({ name: ' Minh ', ink: 'blue' })).toEqual({ name: 'Minh', ink: 'blue' });
  expect(ok(personInput, { name: '', ink: 'blue' })).toBe(false);
  expect(ok(personInput, { name: 'a'.repeat(31), ink: 'blue' })).toBe(false);
  expect(ok(personInput, { name: 'Minh', ink: 'red' })).toBe(false);
});

it('start: a real date, not after today', () => {
  const start = startInput('2026-12-25');
  expect(ok(start, '2026-12-25')).toBe(true);
  expect(ok(start, '2026-12-26')).toBe(false);
  expect(ok(start, '2026-02-30')).toBe(false);
  expect(ok(start, '')).toBe(false);
});

it('doodle: blank means automatic', () => {
  expect(doodleInput.parse('')).toBeNull();
  expect(doodleInput.parse('cup')).toBe('cup');
  expect(ok(doodleInput, 'dragon')).toBe(false);
});
