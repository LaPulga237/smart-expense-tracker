import test from 'node:test';
import assert from 'node:assert/strict';
import { formatDisplayDate, formatMoney, getInitials, shiftMonth } from './format';

test('formatMoney formats XAF, USD, EUR, GBP properly', () => {
  assert.equal(formatMoney(100000, 'XAF'), '100,000 FCFA');
  assert.equal(formatMoney(1250.5, 'USD'), '$1,250.50');
  assert.equal(formatMoney(99.9, 'GBP'), '£99.90');
  assert.ok(formatMoney(500, 'EUR').includes('€'));
});

test('formatDisplayDate respects preferred date formats', () => {
  assert.equal(formatDisplayDate('2026-12-19', 'DD/MM/YYYY'), '19/12/2026');
  assert.equal(formatDisplayDate('2026-12-19', 'MM/DD/YYYY'), '12/19/2026');
  assert.equal(formatDisplayDate('2026-12-19', 'YYYY-MM-DD'), '2026-12-19');
});

test('shiftMonth handles year boundaries and getInitials extracts up to two chars', () => {
  assert.equal(shiftMonth('2026-12', 1), '2027-01');
  assert.equal(shiftMonth('2026-01', -1), '2025-12');
  assert.equal(getInitials('Amina Diallo'), 'AD');
  assert.equal(getInitials('Maya'), 'M');
});
