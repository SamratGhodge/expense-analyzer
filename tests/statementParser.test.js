import test from 'node:test';
import assert from 'node:assert/strict';
import { inferCategory, inferPaymentMode, parseBankDate, parseBankStatement } from '../src/utils/statementParser.js';

const HDFC = `Date,Narration,Chq./Ref.No.,Value Dt,Withdrawal Amt.,Deposit Amt.,Closing Balance
01/09/26,UPI-SWIGGY-ORDER,0000624401,01/09/26,450.00,,24550.00
02/09/26,NEFT SALARY ACME LTD,N24512345,02/09/26,,50000.00,74550.00`;

test('a credit row is not counted as an expense', () => {
  const { transactions, totalDebit } = parseBankStatement(HDFC);
  assert.equal(transactions.length, 1);
  assert.equal(totalDebit, 450);
});

test('reads quoted amounts with thousands separators', () => {
  const { transactions } = parseBankStatement(`Txn Date,Value Date,Description,Ref No./Cheque No.,Debit,Credit,Balance
1 Sep 2026,1 Sep 2026,TO TRANSFER-UPI/DR/AMAZON,,"1,299.00",,"10,000.00"
2 Sep 2026,2 Sep 2026,BY TRANSFER-NEFT SALARY,,,"40,000.00","50,000.00"`);
  assert.deepEqual(transactions.map((t) => [t.date, t.amount, t.category]), [['2026-09-01', 1299, 'Shopping']]);
});

test('uses the Dr/Cr column when there is one amount column', () => {
  const { transactions } = parseBankStatement(`Date,Description,Amount,Dr/Cr
05/09/2026,UBER TRIP,220,DR
06/09/2026,REFUND FLIPKART,999,CR`);
  assert.deepEqual(transactions.map((t) => t.amount), [220]);
});

test('finds the amount when the header names no debit or amount column', () => {
  const { transactions } = parseBankStatement(`Date,Value Date,Description,Paid
05/09/2026,05/09/2026,OLA CABS,180`);
  assert.deepEqual(transactions.map((t) => t.amount), [180]);
});

test('short keywords match whole words only', () => {
  const cases = {
    'STEAM GAMES': 'Entertainment',
    'COCA COLA': 'Other',
    'PUBLIC LIBRARY': 'Other',
    'CURRENT ACCOUNT CHARGE': 'Other',
    'TRAINING FEE': 'Other',
    'OLA CABS': 'Transport',
    'UPI-ZOMATO': 'Food',
    'HOUSE RENT': 'Bills',
    'SHOPPERS STOP': 'Shopping',
  };
  for (const [text, expected] of Object.entries(cases)) assert.equal(inferCategory(text), expected, text);
});

test('the longest keyword wins', () => {
  assert.equal(inferCategory('AMAZON PRIME VIDEO'), 'Entertainment');
  assert.equal(inferCategory('AMAZON PAY ORDER'), 'Shopping');
});

test('payment mode', () => {
  assert.equal(inferPaymentMode('CASH DEPOSIT'), 'Cash');
  assert.equal(inferPaymentMode('POS 4521 DMART'), 'Card');
  assert.equal(inferPaymentMode('UPI-ZOMATO'), 'UPI');
});

test('dates are normalized and impossible ones rejected', () => {
  assert.equal(parseBankDate('24 Aug 26'), '2026-08-24');
  assert.equal(parseBankDate('24/08/2026 14:30:00'), '2026-08-24');
  assert.equal(parseBankDate('31/02/2026'), null);
});
