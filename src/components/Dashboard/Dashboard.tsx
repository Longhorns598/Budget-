import { useMemo } from 'react';
import { TrendingUp, TrendingDown, CreditCard, Receipt, AlertCircle } from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import type { Store } from '../../store/useStore';
import StatCard from '../shared/StatCard';
import {
  getMonthlyIncome, getMonthlyBillsTotal, getMonthlySpending,
  getMonthlyTransactionIncome, getSpendingTrend, getSpendingByCategory,
  getTotalDebt, getCreditUtilization
} from '../../utils/calculations';
import { formatCurrency, CATEGORY_COLORS, CATEGORY_LABELS } from '../../utils/formatters';
import { startOfMonth, endOfMonth } from 'date-fns';

interface Props { store: Store }

const CHART_COLORS = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#06b6d4'];

export default function Dashboard({ store }: Props) {
  const now = new Date();
  const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  const monthlyBillsPaid = store.bills.filter(b => b.isPaid && b.paidMonth === monthKey);
  const monthlyBillsUnpaid = store.bills.filter(b => !b.isPaid || b.paidMonth !== monthKey);

  const stats = useMemo(() => {
    const income = getMonthlyIncome(store.incomes);
    const bills = getMonthlyBillsTotal(store.bills);
    const spending = getMonthlySpending(store.transactions, now);
    const txIncome = getMonthlyTransactionIncome(store.transactions, now);
    const totalOut = bills + spending;
    const net = income + txIncome - totalOut;
    const totalDebt = getTotalDebt(store.debts);
    const utilization = getCreditUtilization(store.debts);
    return { income, bills, spending, txIncome, totalOut, net, totalDebt, utilization };
  }, [store.incomes, store.bills, store.transactions, store.debts]);

  const trend = useMemo(() => getSpendingTrend(store.transactions), [store.transactions]);

  const categoryData = useMemo(() => {
    const start = startOfMonth(now);
    const end = endOfMonth(now);
    return getSpendingByCategory(store.transactions, start, end).slice(0, 6);
  }, [store.transactions]);

  const upcomingBills = useMemo(() => {
    return [...monthlyBillsUnpaid]
      .sort((a, b) => a.dueDay - b.dueDay)
      .slice(0, 5);
  }, [monthlyBillsUnpaid]);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Dashboard</h1>
          <p className="text-gray-400 text-sm mt-1">
            {now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>
        <div className={`px-4 py-2 rounded-xl text-sm font-semibold ${stats.net >= 0 ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
          Monthly Net: {formatCurrency(stats.net)}
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Monthly Income"
          value={formatCurrency(stats.income + stats.txIncome)}
          subtitle={`${store.incomes.length} sources`}
          icon={<TrendingUp size={20} className="text-green-400" />}
          color="green"
        />
        <StatCard
          title="Monthly Bills"
          value={formatCurrency(stats.bills)}
          subtitle={`${monthlyBillsPaid.length}/${store.bills.length} paid`}
          icon={<Receipt size={20} className="text-blue-400" />}
          color="blue"
        />
        <StatCard
          title="Monthly Spending"
          value={formatCurrency(stats.spending)}
          subtitle="Transactions this month"
          icon={<CreditCard size={20} className="text-purple-400" />}
          color="purple"
        />
        <StatCard
          title="Total Debt"
          value={formatCurrency(stats.totalDebt)}
          subtitle={`${stats.utilization.toFixed(0)}% credit utilization`}
          icon={<TrendingDown size={20} className="text-red-400" />}
          color="red"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Spending Trend */}
        <div className="lg:col-span-2 bg-gray-800 border border-gray-700 rounded-2xl p-5">
          <h3 className="font-semibold text-white mb-4">Income vs. Spending Trend</h3>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={trend} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorSpend" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="month" tick={{ fill: '#9ca3af', fontSize: 11 }} />
              <YAxis tick={{ fill: '#9ca3af', fontSize: 11 }} tickFormatter={v => `$${(v / 1000).toFixed(0)}k`} />
              <Tooltip
                contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '12px', color: '#fff' }}
                formatter={(v) => formatCurrency(v as number)}
              />
              <Area type="monotone" dataKey="income" stroke="#10b981" fill="url(#colorIncome)" strokeWidth={2} name="Income" />
              <Area type="monotone" dataKey="spending" stroke="#ef4444" fill="url(#colorSpend)" strokeWidth={2} name="Spending" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Spending by Category */}
        <div className="bg-gray-800 border border-gray-700 rounded-2xl p-5">
          <h3 className="font-semibold text-white mb-4">Spending by Category</h3>
          {categoryData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={categoryData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
                  {categoryData.map((entry, i) => (
                    <Cell key={entry.name} fill={CATEGORY_COLORS[entry.name] || CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '12px', color: '#fff' }}
                  formatter={(v, name) => [formatCurrency(v as number), CATEGORY_LABELS[name as string] || (name as string)]}
                />
                <Legend formatter={(v) => CATEGORY_LABELS[v] || v} wrapperStyle={{ fontSize: '11px', color: '#9ca3af' }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-44 text-gray-500 text-sm">No spending this month</div>
          )}
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Bills */}
        <div className="bg-gray-800 border border-gray-700 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-white">Unpaid Bills This Month</h3>
            <span className="text-xs text-gray-400">{monthlyBillsUnpaid.length} remaining</span>
          </div>
          {upcomingBills.length === 0 ? (
            <div className="text-center py-8 text-gray-500 text-sm">All bills paid!</div>
          ) : (
            <div className="space-y-2">
              {upcomingBills.map(bill => (
                <div key={bill.id} className="flex items-center justify-between p-3 bg-gray-700/50 rounded-xl">
                  <div>
                    <div className="text-sm font-medium text-white">{bill.name}</div>
                    <div className="text-xs text-gray-400">Due on the {bill.dueDay}{['th','st','nd','rd'][(bill.dueDay % 10 > 3 || Math.floor((bill.dueDay % 100) / 10) === 1) ? 0 : bill.dueDay % 10] || 'th'}</div>
                  </div>
                  <div className="text-sm font-semibold text-red-400">{formatCurrency(bill.amount)}</div>
                </div>
              ))}
              {monthlyBillsUnpaid.length > 5 && (
                <p className="text-center text-xs text-gray-500 mt-2">+{monthlyBillsUnpaid.length - 5} more</p>
              )}
            </div>
          )}
        </div>

        {/* Budget Overview */}
        <div className="bg-gray-800 border border-gray-700 rounded-2xl p-5">
          <h3 className="font-semibold text-white mb-4">Monthly Budget Breakdown</h3>
          <div className="space-y-4">
            {[
              { label: 'Total Income', value: stats.income + stats.txIncome, color: 'text-green-400', bg: 'bg-green-500' },
              { label: 'Fixed Bills', value: stats.bills, color: 'text-blue-400', bg: 'bg-blue-500' },
              { label: 'Variable Spending', value: stats.spending, color: 'text-purple-400', bg: 'bg-purple-500' },
            ].map(item => {
              const total = stats.income + stats.txIncome;
              const pct = total > 0 ? Math.min((item.value / total) * 100, 100) : 0;
              return (
                <div key={item.label}>
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="text-gray-300">{item.label}</span>
                    <span className={item.color}>{formatCurrency(item.value)}</span>
                  </div>
                  <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                    <div className={`h-full ${item.bg} rounded-full transition-all`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
            <div className="pt-3 border-t border-gray-700 flex justify-between">
              <span className="text-sm text-gray-400">Available / Savings</span>
              <span className={`text-sm font-bold ${stats.net >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {formatCurrency(stats.net)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Credit Utilization Alert */}
      {stats.utilization > 30 && (
        <div className="flex items-start gap-3 p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl">
          <AlertCircle size={20} className="text-amber-400 mt-0.5 shrink-0" />
          <div>
            <div className="text-sm font-semibold text-amber-400">High Credit Utilization</div>
            <div className="text-xs text-gray-400 mt-0.5">
              Your credit utilization is {stats.utilization.toFixed(0)}%. Keeping it below 30% can significantly boost your credit score.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
