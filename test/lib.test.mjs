import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateDisplayedBalance, calculateSummary, calendarCells, filterTransactions, normalizeAmount, toDateString } from '../src/lib.mjs';

const rows = [
  { date: '2026-12-01', type: 'income', category: '급여', description: '월급', payment: '계좌이체', amount: 3000000 },
  { date: '2026-12-03', type: 'expense', category: '식비', description: '점심', payment: '카드', amount: 12000 },
  { date: '2026-11-03', type: 'expense', category: '식비', description: '저녁', payment: '현금', amount: 9000 }
];

test('쉼표가 있는 금액을 정수로 변환한다', () => {
  assert.equal(normalizeAmount('1,234,567'), 1234567);
  assert.ok(Number.isNaN(normalizeAmount('-100')));
});

test('수입, 지출, 잔액을 계산한다', () => {
  assert.deepEqual(calculateSummary(rows), { income: 3000000, expense: 21000, balance: 2979000 });
});

test('수입이 없으면 월 예산에서 지출을 차감해 표시한다', () => {
  assert.deepEqual(calculateDisplayedBalance({ income: 0, expense: 11400, balance: -11400 }, 100000), { value: 88600, mode: 'budget' });
  assert.deepEqual(calculateDisplayedBalance({ income: 200000, expense: 11400, balance: 188600 }, 100000), { value: 188600, mode: 'income' });
});

test('월과 검색어로 내역을 필터링한다', () => {
  assert.equal(filterTransactions(rows, { month: '2026-12', search: '점심', category: 'all' }).length, 1);
  assert.equal(filterTransactions(rows, { month: '2026-12', category: '급여' }).length, 1);
});

test('달력 칸과 날짜 문자열을 생성한다', () => {
  assert.equal(calendarCells(2026, 11).filter(Boolean).length, 31);
  assert.equal(calendarCells(2026, 11).length % 7, 0);
  assert.equal(toDateString(2026, 0, 2), '2026-01-02');
});
