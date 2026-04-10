export type BillCategory =
  | 'housing'
  | 'utilities'
  | 'insurance'
  | 'subscriptions'
  | 'transportation'
  | 'loans'
  | 'other';

export type TransactionCategory =
  | 'food'
  | 'groceries'
  | 'transportation'
  | 'entertainment'
  | 'health'
  | 'shopping'
  | 'dining'
  | 'education'
  | 'personal'
  | 'bills'
  | 'other';

export type DebtType =
  | 'credit_card'
  | 'auto_loan'
  | 'student_loan'
  | 'personal_loan'
  | 'mortgage'
  | 'medical'
  | 'other';

export type IncomeFrequency = 'weekly' | 'biweekly' | 'monthly' | 'annual';

export interface Bill {
  id: string;
  name: string;
  amount: number;
  dueDay: number;
  category: BillCategory;
  isPaid: boolean;
  paidMonth?: string; // 'YYYY-MM'
  notes?: string;
}

export interface Transaction {
  id: string;
  date: string; // 'YYYY-MM-DD'
  amount: number;
  description: string;
  category: TransactionCategory;
  type: 'income' | 'expense';
}

export interface Debt {
  id: string;
  name: string;
  type: DebtType;
  balance: number;
  originalBalance: number;
  interestRate: number;
  minimumPayment: number;
  creditLimit?: number;
  dueDay?: number;
  notes?: string;
}

export interface Income {
  id: string;
  source: string;
  amount: number;
  frequency: IncomeFrequency;
}

export interface AppState {
  bills: Bill[];
  transactions: Transaction[];
  debts: Debt[];
  incomes: Income[];
}
