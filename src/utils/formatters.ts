export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
}

export function formatPercent(value: number, decimals = 1): string {
  return `${value.toFixed(decimals)}%`;
}

export const CATEGORY_COLORS: Record<string, string> = {
  food: '#f97316',
  groceries: '#22c55e',
  transportation: '#3b82f6',
  entertainment: '#a855f7',
  health: '#ec4899',
  shopping: '#f59e0b',
  dining: '#ef4444',
  education: '#06b6d4',
  personal: '#8b5cf6',
  bills: '#64748b',
  other: '#94a3b8',
  housing: '#1d4ed8',
  utilities: '#0891b2',
  insurance: '#7c3aed',
  subscriptions: '#db2777',
  loans: '#dc2626',
};

export const CATEGORY_LABELS: Record<string, string> = {
  food: 'Food',
  groceries: 'Groceries',
  transportation: 'Transportation',
  entertainment: 'Entertainment',
  health: 'Health',
  shopping: 'Shopping',
  dining: 'Dining Out',
  education: 'Education',
  personal: 'Personal',
  bills: 'Bills',
  other: 'Other',
  housing: 'Housing',
  utilities: 'Utilities',
  insurance: 'Insurance',
  subscriptions: 'Subscriptions',
  loans: 'Loans',
};

export const DEBT_TYPE_LABELS: Record<string, string> = {
  credit_card: 'Credit Card',
  auto_loan: 'Auto Loan',
  student_loan: 'Student Loan',
  personal_loan: 'Personal Loan',
  mortgage: 'Mortgage',
  medical: 'Medical',
  other: 'Other',
};

export function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

export function monthsToString(months: number): string {
  if (months >= 600) return 'Never (increase payment)';
  const y = Math.floor(months / 12);
  const m = months % 12;
  if (y === 0) return `${m}mo`;
  if (m === 0) return `${y}yr`;
  return `${y}yr ${m}mo`;
}
