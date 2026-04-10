import type { Transaction, Income, Debt, Bill } from '../types';
import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth, parseISO, isWithinInterval } from 'date-fns';

export function getMonthlyIncome(incomes: Income[]): number {
  return incomes.reduce((sum, inc) => {
    switch (inc.frequency) {
      case 'weekly': return sum + inc.amount * 52 / 12;
      case 'biweekly': return sum + inc.amount * 26 / 12;
      case 'monthly': return sum + inc.amount;
      case 'annual': return sum + inc.amount / 12;
      default: return sum;
    }
  }, 0);
}

export function getMonthlyBillsTotal(bills: Bill[]): number {
  return bills.reduce((sum, b) => sum + b.amount, 0);
}

export function getTransactionsForPeriod(transactions: Transaction[], start: Date, end: Date) {
  return transactions.filter(tx => {
    const d = parseISO(tx.date);
    return isWithinInterval(d, { start, end });
  });
}

export function getDailySpending(transactions: Transaction[], date: Date): number {
  const key = format(date, 'yyyy-MM-dd');
  return transactions
    .filter(tx => tx.date === key && tx.type === 'expense')
    .reduce((sum, tx) => sum + tx.amount, 0);
}

export function getWeeklySpending(transactions: Transaction[], date: Date): number {
  const start = startOfWeek(date, { weekStartsOn: 0 });
  const end = endOfWeek(date, { weekStartsOn: 0 });
  return getTransactionsForPeriod(transactions, start, end)
    .filter(tx => tx.type === 'expense')
    .reduce((sum, tx) => sum + tx.amount, 0);
}

export function getMonthlySpending(transactions: Transaction[], date: Date): number {
  const start = startOfMonth(date);
  const end = endOfMonth(date);
  return getTransactionsForPeriod(transactions, start, end)
    .filter(tx => tx.type === 'expense')
    .reduce((sum, tx) => sum + tx.amount, 0);
}

export function getMonthlyTransactionIncome(transactions: Transaction[], date: Date): number {
  const start = startOfMonth(date);
  const end = endOfMonth(date);
  return getTransactionsForPeriod(transactions, start, end)
    .filter(tx => tx.type === 'income')
    .reduce((sum, tx) => sum + tx.amount, 0);
}

export function getSpendingByCategory(transactions: Transaction[], start: Date, end: Date) {
  const filtered = getTransactionsForPeriod(transactions, start, end).filter(tx => tx.type === 'expense');
  const map: Record<string, number> = {};
  for (const tx of filtered) {
    map[tx.category] = (map[tx.category] || 0) + tx.amount;
  }
  return Object.entries(map).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
}

export function getTotalDebt(debts: Debt[]): number {
  return debts.reduce((sum, d) => sum + d.balance, 0);
}

export function getTotalCreditLimit(debts: Debt[]): number {
  return debts.filter(d => d.type === 'credit_card').reduce((sum, d) => sum + (d.creditLimit || 0), 0);
}

export function getCreditCardBalance(debts: Debt[]): number {
  return debts.filter(d => d.type === 'credit_card').reduce((sum, d) => sum + d.balance, 0);
}

export function getCreditUtilization(debts: Debt[]): number {
  const limit = getTotalCreditLimit(debts);
  if (limit === 0) return 0;
  return (getCreditCardBalance(debts) / limit) * 100;
}

export interface PayoffPlan {
  debt: Debt;
  monthsToPayoff: number;
  totalInterest: number;
  payoffOrder: number;
}

export function avalancheStrategy(debts: Debt[], extraPayment: number = 0): PayoffPlan[] {
  const sorted = [...debts].sort((a, b) => b.interestRate - a.interestRate);
  return calcPayoffPlans(sorted, extraPayment);
}

export function snowballStrategy(debts: Debt[], extraPayment: number = 0): PayoffPlan[] {
  const sorted = [...debts].sort((a, b) => a.balance - b.balance);
  return calcPayoffPlans(sorted, extraPayment);
}

function calcPayoffPlans(sorted: Debt[], extraPayment: number): PayoffPlan[] {
  const plans: PayoffPlan[] = [];
  let freed = 0;

  sorted.forEach((debt, index) => {
    const payment = index === 0 ? debt.minimumPayment + extraPayment + freed : debt.minimumPayment;
    const { months, interest } = calcPayoff(debt.balance, debt.interestRate, payment);
    freed += debt.minimumPayment;
    plans.push({ debt, monthsToPayoff: months, totalInterest: interest, payoffOrder: index + 1 });
  });

  return plans;
}

function calcPayoff(balance: number, annualRate: number, monthlyPayment: number): { months: number; interest: number } {
  if (monthlyPayment <= 0) return { months: 999, interest: 999999 };
  const rate = annualRate / 100 / 12;
  if (rate === 0) {
    const months = Math.ceil(balance / monthlyPayment);
    return { months, interest: 0 };
  }

  let remaining = balance;
  let months = 0;
  let totalInterest = 0;

  while (remaining > 0 && months < 600) {
    const interest = remaining * rate;
    totalInterest += interest;
    remaining = remaining + interest - monthlyPayment;
    months++;
    if (remaining < 0) remaining = 0;
  }

  return { months, interest: totalInterest };
}

export function getSpendingTrend(transactions: Transaction[]): { month: string; spending: number; income: number }[] {
  const map: Record<string, { spending: number; income: number }> = {};

  for (const tx of transactions) {
    const month = tx.date.substring(0, 7); // 'YYYY-MM'
    if (!map[month]) map[month] = { spending: 0, income: 0 };
    if (tx.type === 'expense') map[month].spending += tx.amount;
    else map[month].income += tx.amount;
  }

  return Object.entries(map)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, data]) => ({ month, ...data }));
}

export function getDailySpendingForMonth(transactions: Transaction[], year: number, month: number): Record<string, number> {
  const result: Record<string, number> = {};
  for (const tx of transactions) {
    if (tx.type !== 'expense') continue;
    const d = parseISO(tx.date);
    if (d.getFullYear() === year && d.getMonth() === month) {
      result[tx.date] = (result[tx.date] || 0) + tx.amount;
    }
  }
  return result;
}
