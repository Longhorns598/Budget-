import { useState, useCallback } from 'react';
import type { AppState, Bill, Transaction, Debt, Income } from '../types';

const STORAGE_KEY = 'budget_tracker_data';

const DEMO_DATA: AppState = {
  bills: [
    { id: 'b1', name: 'Rent', amount: 1200, dueDay: 1, category: 'housing', isPaid: false },
    { id: 'b2', name: 'Electric', amount: 85, dueDay: 15, category: 'utilities', isPaid: false },
    { id: 'b3', name: 'Internet', amount: 60, dueDay: 10, category: 'utilities', isPaid: true, paidMonth: '2026-04' },
    { id: 'b4', name: 'Car Insurance', amount: 120, dueDay: 5, category: 'insurance', isPaid: false },
    { id: 'b5', name: 'Netflix', amount: 15.99, dueDay: 22, category: 'subscriptions', isPaid: true, paidMonth: '2026-04' },
    { id: 'b6', name: 'Gym', amount: 40, dueDay: 18, category: 'subscriptions', isPaid: false },
  ],
  transactions: [
    { id: 't1', date: '2026-04-09', amount: 12.50, description: 'Coffee & Snack', category: 'dining', type: 'expense' },
    { id: 't2', date: '2026-04-09', amount: 3500, description: 'Paycheck', category: 'other', type: 'income' },
    { id: 't3', date: '2026-04-08', amount: 67.23, description: 'Grocery Run', category: 'groceries', type: 'expense' },
    { id: 't4', date: '2026-04-08', amount: 45.00, description: 'Gas', category: 'transportation', type: 'expense' },
    { id: 't5', date: '2026-04-07', amount: 32.00, description: 'Restaurant', category: 'dining', type: 'expense' },
    { id: 't6', date: '2026-04-06', amount: 120.00, description: 'Clothing', category: 'shopping', type: 'expense' },
    { id: 't7', date: '2026-04-05', amount: 15.00, description: 'Movie Tickets', category: 'entertainment', type: 'expense' },
    { id: 't8', date: '2026-04-04', amount: 24.50, description: 'Lunch', category: 'dining', type: 'expense' },
    { id: 't9', date: '2026-04-03', amount: 89.99, description: 'Amazon Order', category: 'shopping', type: 'expense' },
    { id: 't10', date: '2026-04-02', amount: 500, description: 'Freelance Payment', category: 'other', type: 'income' },
    { id: 't11', date: '2026-04-01', amount: 55.00, description: 'Groceries', category: 'groceries', type: 'expense' },
    { id: 't12', date: '2026-03-31', amount: 18.00, description: 'Coffee Shop', category: 'dining', type: 'expense' },
    { id: 't13', date: '2026-03-30', amount: 200.00, description: 'Doctor Visit', category: 'health', type: 'expense' },
    { id: 't14', date: '2026-03-29', amount: 3500, description: 'Paycheck', category: 'other', type: 'income' },
    { id: 't15', date: '2026-03-28', amount: 75.00, description: 'Gas', category: 'transportation', type: 'expense' },
  ],
  debts: [
    { id: 'd1', name: 'Chase Sapphire Card', type: 'credit_card', balance: 3200, originalBalance: 4000, interestRate: 22.99, minimumPayment: 80, creditLimit: 5000 },
    { id: 'd2', name: 'Capital One Card', type: 'credit_card', balance: 1450, originalBalance: 1800, interestRate: 19.99, minimumPayment: 35, creditLimit: 2000 },
    { id: 'd3', name: 'Car Loan', type: 'auto_loan', balance: 12500, originalBalance: 18000, interestRate: 6.9, minimumPayment: 320 },
    { id: 'd4', name: 'Student Loan', type: 'student_loan', balance: 28000, originalBalance: 35000, interestRate: 5.5, minimumPayment: 300 },
  ],
  incomes: [
    { id: 'i1', source: 'Primary Job', amount: 3500, frequency: 'biweekly' },
    { id: 'i2', source: 'Freelance', amount: 500, frequency: 'monthly' },
  ],
};

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as AppState;
  } catch {}
  return DEMO_DATA;
}

function saveState(state: AppState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function useStore() {
  const [state, setState] = useState<AppState>(loadState);

  const update = useCallback((updater: (s: AppState) => AppState) => {
    setState(prev => {
      const next = updater(prev);
      saveState(next);
      return next;
    });
  }, []);

  // Bills
  const addBill = useCallback((bill: Omit<Bill, 'id'>) => {
    update(s => ({ ...s, bills: [...s.bills, { ...bill, id: `b${Date.now()}` }] }));
  }, [update]);

  const updateBill = useCallback((bill: Bill) => {
    update(s => ({ ...s, bills: s.bills.map(b => b.id === bill.id ? bill : b) }));
  }, [update]);

  const deleteBill = useCallback((id: string) => {
    update(s => ({ ...s, bills: s.bills.filter(b => b.id !== id) }));
  }, [update]);

  const toggleBillPaid = useCallback((id: string, month: string) => {
    update(s => ({
      ...s,
      bills: s.bills.map(b => {
        if (b.id !== id) return b;
        if (b.isPaid && b.paidMonth === month) {
          return { ...b, isPaid: false, paidMonth: undefined };
        }
        return { ...b, isPaid: true, paidMonth: month };
      }),
    }));
  }, [update]);

  // Transactions
  const addTransaction = useCallback((tx: Omit<Transaction, 'id'>) => {
    update(s => ({ ...s, transactions: [{ ...tx, id: `t${Date.now()}` }, ...s.transactions] }));
  }, [update]);

  const updateTransaction = useCallback((tx: Transaction) => {
    update(s => ({ ...s, transactions: s.transactions.map(t => t.id === tx.id ? tx : t) }));
  }, [update]);

  const deleteTransaction = useCallback((id: string) => {
    update(s => ({ ...s, transactions: s.transactions.filter(t => t.id !== id) }));
  }, [update]);

  // Debts
  const addDebt = useCallback((debt: Omit<Debt, 'id'>) => {
    update(s => ({ ...s, debts: [...s.debts, { ...debt, id: `d${Date.now()}` }] }));
  }, [update]);

  const updateDebt = useCallback((debt: Debt) => {
    update(s => ({ ...s, debts: s.debts.map(d => d.id === debt.id ? debt : d) }));
  }, [update]);

  const deleteDebt = useCallback((id: string) => {
    update(s => ({ ...s, debts: s.debts.filter(d => d.id !== id) }));
  }, [update]);

  // Incomes
  const addIncome = useCallback((income: Omit<Income, 'id'>) => {
    update(s => ({ ...s, incomes: [...s.incomes, { ...income, id: `i${Date.now()}` }] }));
  }, [update]);

  const updateIncome = useCallback((income: Income) => {
    update(s => ({ ...s, incomes: s.incomes.map(i => i.id === income.id ? income : i) }));
  }, [update]);

  const deleteIncome = useCallback((id: string) => {
    update(s => ({ ...s, incomes: s.incomes.filter(i => i.id !== id) }));
  }, [update]);

  return {
    ...state,
    addBill, updateBill, deleteBill, toggleBillPaid,
    addTransaction, updateTransaction, deleteTransaction,
    addDebt, updateDebt, deleteDebt,
    addIncome, updateIncome, deleteIncome,
  };
}

export type Store = ReturnType<typeof useStore>;
