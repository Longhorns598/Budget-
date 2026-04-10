import { useState, useMemo } from 'react';
import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth, subDays, parseISO } from 'date-fns';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import type { Store } from '../../store/useStore';
import {
  getSpendingByCategory, getTransactionsForPeriod
} from '../../utils/calculations';
import { formatCurrency, CATEGORY_COLORS, CATEGORY_LABELS } from '../../utils/formatters';

interface Props { store: Store }

type Period = 'daily' | 'weekly' | 'monthly';

export default function Reports({ store }: Props) {
  const [period, setPeriod] = useState<Period>('monthly');
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));

  const { start, end, label } = useMemo(() => {
    const base = parseISO(selectedDate);
    switch (period) {
      case 'daily':
        return { start: base, end: base, label: format(base, 'MMM d, yyyy') };
      case 'weekly': {
        const s = startOfWeek(base, { weekStartsOn: 0 });
        const e = endOfWeek(base, { weekStartsOn: 0 });
        return { start: s, end: e, label: `${format(s, 'MMM d')} – ${format(e, 'MMM d, yyyy')}` };
      }
      case 'monthly': {
        const s = startOfMonth(base);
        const e = endOfMonth(base);
        return { start: s, end: e, label: format(base, 'MMMM yyyy') };
      }
    }
  }, [period, selectedDate]);

  const transactions = useMemo(() => getTransactionsForPeriod(store.transactions, start, end), [store.transactions, start, end]);
  const expenses = useMemo(() => transactions.filter(t => t.type === 'expense'), [transactions]);
  const incomeTotal = useMemo(() => transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0), [transactions]);
  const expenseTotal = useMemo(() => expenses.reduce((s, t) => s + t.amount, 0), [expenses]);

  const categoryBreakdown = useMemo(() => getSpendingByCategory(store.transactions, start, end), [store.transactions, start, end]);

  const dailyData = useMemo(() => {
    const map: Record<string, { date: string; amount: number }> = {};
    for (const tx of expenses) {
      if (!map[tx.date]) map[tx.date] = { date: format(parseISO(tx.date), 'MMM d'), amount: 0 };
      map[tx.date].amount += tx.amount;
    }
    return Object.values(map).sort((a, b) => a.date.localeCompare(b.date));
  }, [expenses]);

  // 7-day rolling for daily view in context
  const last7Days = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = subDays(new Date(), 6 - i);
      const key = format(d, 'yyyy-MM-dd');
      const dayExp = store.transactions
        .filter(t => t.type === 'expense' && t.date === key)
        .reduce((s, t) => s + t.amount, 0);
      return { date: format(d, 'EEE'), amount: dayExp };
    });
    return days;
  }, [store.transactions]);

  const topExpenses = useMemo(() => [...expenses].sort((a, b) => b.amount - a.amount).slice(0, 8), [expenses]);

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Reports</h1>
          <p className="text-gray-400 text-sm mt-1">{label}</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex rounded-xl border border-gray-700 overflow-hidden">
            {(['daily', 'weekly', 'monthly'] as Period[]).map(p => (
              <button key={p} onClick={() => setPeriod(p)}
                className={`px-3 py-2 text-xs font-medium capitalize transition-colors ${period === p ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:text-white'}`}>
                {p}
              </button>
            ))}
          </div>
          <input
            type={period === 'monthly' ? 'month' : 'date'}
            className="bg-gray-800 border border-gray-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
            value={period === 'monthly' ? selectedDate.substring(0, 7) : selectedDate}
            onChange={e => setSelectedDate(period === 'monthly' ? `${e.target.value}-01` : e.target.value)}
          />
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-gray-800 border border-gray-700 rounded-2xl p-4 text-center">
          <div className="text-xl font-bold text-green-400">{formatCurrency(incomeTotal)}</div>
          <div className="text-xs text-gray-400 mt-1">Income</div>
        </div>
        <div className="bg-gray-800 border border-gray-700 rounded-2xl p-4 text-center">
          <div className="text-xl font-bold text-red-400">{formatCurrency(expenseTotal)}</div>
          <div className="text-xs text-gray-400 mt-1">Expenses</div>
        </div>
        <div className="bg-gray-800 border border-gray-700 rounded-2xl p-4 text-center">
          <div className={`text-xl font-bold ${incomeTotal - expenseTotal >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {formatCurrency(incomeTotal - expenseTotal)}
          </div>
          <div className="text-xs text-gray-400 mt-1">Net {incomeTotal - expenseTotal >= 0 ? 'Saved' : 'Over'}</div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Spending Bar */}
        <div className="bg-gray-800 border border-gray-700 rounded-2xl p-5">
          <h3 className="font-semibold text-white mb-4">
            {period === 'daily' ? 'Last 7 Days' : 'Daily Spending'}
          </h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={period === 'daily' ? last7Days : dailyData} margin={{ top: 0, right: 5, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" vertical={false} />
              <XAxis dataKey="date" tick={{ fill: '#9ca3af', fontSize: 11 }} />
              <YAxis tick={{ fill: '#9ca3af', fontSize: 11 }} tickFormatter={v => `$${v}`} />
              <Tooltip
                contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '12px', color: '#fff' }}
                formatter={(v) => [formatCurrency(v as number), 'Spent']}
              />
              <Bar dataKey="amount" fill="#3b82f6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Category Pie */}
        <div className="bg-gray-800 border border-gray-700 rounded-2xl p-5">
          <h3 className="font-semibold text-white mb-4">Spending by Category</h3>
          {categoryBreakdown.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={categoryBreakdown} cx="50%" cy="50%" outerRadius={80} paddingAngle={2} dataKey="value">
                  {categoryBreakdown.map((entry, i) => (
                    <Cell key={entry.name} fill={CATEGORY_COLORS[entry.name] || `hsl(${i * 40}, 70%, 60%)`} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '12px', color: '#fff' }}
                  formatter={(v, name) => [formatCurrency(v as number), CATEGORY_LABELS[name as string] || (name as string)]}
                />
                <Legend formatter={v => CATEGORY_LABELS[v] || v} wrapperStyle={{ fontSize: '11px', color: '#9ca3af' }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-40 text-gray-500 text-sm">No expense data</div>
          )}
        </div>
      </div>

      {/* Category Breakdown Table */}
      {categoryBreakdown.length > 0 && (
        <div className="bg-gray-800 border border-gray-700 rounded-2xl p-5">
          <h3 className="font-semibold text-white mb-4">Category Breakdown</h3>
          <div className="space-y-3">
            {categoryBreakdown.map(cat => (
              <div key={cat.name}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-300">{CATEGORY_LABELS[cat.name] || cat.name}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-gray-400">{expenseTotal > 0 ? ((cat.value / expenseTotal) * 100).toFixed(0) : 0}%</span>
                    <span className="text-white font-medium">{formatCurrency(cat.value)}</span>
                  </div>
                </div>
                <div className="h-1.5 bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${expenseTotal > 0 ? (cat.value / expenseTotal) * 100 : 0}%`,
                      backgroundColor: CATEGORY_COLORS[cat.name] || '#3b82f6'
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Top Expenses */}
      {topExpenses.length > 0 && (
        <div className="bg-gray-800 border border-gray-700 rounded-2xl p-5">
          <h3 className="font-semibold text-white mb-4">Top Expenses</h3>
          <div className="divide-y divide-gray-700/50">
            {topExpenses.map(tx => (
              <div key={tx.id} className="flex items-center justify-between py-2.5">
                <div>
                  <div className="text-sm text-white">{tx.description}</div>
                  <div className="text-xs text-gray-500">{format(parseISO(tx.date), 'MMM d')} · {CATEGORY_LABELS[tx.category]}</div>
                </div>
                <span className="text-sm font-semibold text-white">{formatCurrency(tx.amount)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
