import { useState, useMemo } from 'react';
import { Plus, Pencil, Trash2, CreditCard, TrendingUp, TrendingDown, Search } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import type { Store } from '../../store/useStore';
import type { Transaction, TransactionCategory } from '../../types';
import Modal from '../shared/Modal';
import EmptyState from '../shared/EmptyState';
import { formatCurrency, CATEGORY_LABELS, CATEGORY_COLORS } from '../../utils/formatters';

interface Props { store: Store }

const TX_CATEGORIES: TransactionCategory[] = [
  'food', 'groceries', 'transportation', 'entertainment', 'health',
  'shopping', 'dining', 'education', 'personal', 'bills', 'other'
];

const emptyForm: Omit<Transaction, 'id'> = {
  date: format(new Date(), 'yyyy-MM-dd'),
  amount: 0, description: '', category: 'other', type: 'expense',
};

export default function Spending({ store }: Props) {
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [form, setForm] = useState<Omit<Transaction, 'id'>>(emptyForm);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense'>('all');
  const [filterMonth, setFilterMonth] = useState(format(new Date(), 'yyyy-MM'));

  const openAdd = () => {
    setEditing(null);
    setForm({ ...emptyForm, date: format(new Date(), 'yyyy-MM-dd') });
    setShowModal(true);
  };
  const openEdit = (tx: Transaction) => {
    setEditing(tx);
    setForm({ date: tx.date, amount: tx.amount, description: tx.description, category: tx.category, type: tx.type });
    setShowModal(true);
  };

  const handleSave = () => {
    if (!form.description || form.amount <= 0) return;
    if (editing) {
      store.updateTransaction({ ...editing, ...form });
    } else {
      store.addTransaction(form);
    }
    setShowModal(false);
  };

  const filtered = useMemo(() => {
    return store.transactions.filter(tx => {
      if (filterType !== 'all' && tx.type !== filterType) return false;
      if (!tx.date.startsWith(filterMonth)) return false;
      if (search && !tx.description.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [store.transactions, filterType, filterMonth, search]);

  const grouped = useMemo(() => {
    const map: Record<string, Transaction[]> = {};
    for (const tx of filtered) {
      if (!map[tx.date]) map[tx.date] = [];
      map[tx.date].push(tx);
    }
    return Object.entries(map).sort(([a], [b]) => b.localeCompare(a));
  }, [filtered]);

  const totals = useMemo(() => {
    const income = filtered.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense = filtered.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    return { income, expense, net: income - expense };
  }, [filtered]);

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-5">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Transactions</h1>
          <p className="text-gray-400 text-sm mt-1">Log and manage your daily spending</p>
        </div>
        <button onClick={openAdd} className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-medium transition-colors">
          <Plus size={18} /> Add Transaction
        </button>
      </div>

      {/* Totals */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-gray-800 border border-gray-700 rounded-2xl p-4 text-center">
          <div className="text-lg font-bold text-green-400">{formatCurrency(totals.income)}</div>
          <div className="text-xs text-gray-400 mt-1">Income</div>
        </div>
        <div className="bg-gray-800 border border-gray-700 rounded-2xl p-4 text-center">
          <div className="text-lg font-bold text-red-400">{formatCurrency(totals.expense)}</div>
          <div className="text-xs text-gray-400 mt-1">Expenses</div>
        </div>
        <div className="bg-gray-800 border border-gray-700 rounded-2xl p-4 text-center">
          <div className={`text-lg font-bold ${totals.net >= 0 ? 'text-green-400' : 'text-red-400'}`}>{formatCurrency(totals.net)}</div>
          <div className="text-xs text-gray-400 mt-1">Net</div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-40">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            className="w-full bg-gray-800 border border-gray-700 rounded-xl pl-9 pr-3 py-2 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-blue-500"
            placeholder="Search..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <input
          type="month"
          className="bg-gray-800 border border-gray-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
          value={filterMonth}
          onChange={e => setFilterMonth(e.target.value)}
        />
        <div className="flex rounded-xl border border-gray-700 overflow-hidden">
          {(['all', 'income', 'expense'] as const).map(t => (
            <button key={t} onClick={() => setFilterType(t)}
              className={`px-3 py-2 text-xs font-medium capitalize transition-colors ${filterType === t ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:text-white'}`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Transaction List */}
      {store.transactions.length === 0 ? (
        <EmptyState
          icon={<CreditCard size={48} />}
          title="No transactions yet"
          description="Start logging your daily income and expenses."
          action={<button onClick={openAdd} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm">Add Transaction</button>}
        />
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-gray-500 text-sm">No transactions match your filters</div>
      ) : (
        <div className="space-y-4">
          {grouped.map(([date, txs]) => (
            <div key={date} className="bg-gray-800 border border-gray-700 rounded-2xl overflow-hidden">
              <div className="flex items-center justify-between px-5 py-2.5 bg-gray-700/50 border-b border-gray-700">
                <span className="text-sm font-semibold text-gray-300">
                  {format(parseISO(date), 'EEEE, MMM d, yyyy')}
                </span>
                <span className={`text-xs font-medium ${
                  txs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0) >
                  txs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0)
                    ? 'text-red-400' : 'text-green-400'
                }`}>
                  {formatCurrency(
                    txs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
                  )} spent
                </span>
              </div>
              <div className="divide-y divide-gray-700/50">
                {txs.map(tx => (
                  <div key={tx.id} className="flex items-center gap-3 px-5 py-3 hover:bg-gray-700/30 transition-colors">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${CATEGORY_COLORS[tx.category]}20`, color: CATEGORY_COLORS[tx.category] }}>
                      {tx.type === 'income' ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-white truncate">{tx.description}</div>
                      <div className="text-xs text-gray-500 mt-0.5">{CATEGORY_LABELS[tx.category] || tx.category}</div>
                    </div>
                    <div className={`text-sm font-semibold shrink-0 ${tx.type === 'income' ? 'text-green-400' : 'text-white'}`}>
                      {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button onClick={() => openEdit(tx)} className="p-1.5 text-gray-500 hover:text-blue-400 rounded-lg transition-colors">
                        <Pencil size={14} />
                      </button>
                      <button onClick={() => store.deleteTransaction(tx.id)} className="p-1.5 text-gray-500 hover:text-red-400 rounded-lg transition-colors">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <Modal title={editing ? 'Edit Transaction' : 'Add Transaction'} onClose={() => setShowModal(false)}>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setForm(f => ({ ...f, type: 'expense' }))}
                className={`py-2.5 rounded-xl text-sm font-medium border transition-colors ${form.type === 'expense' ? 'bg-red-600/20 border-red-500 text-red-400' : 'bg-gray-700 border-gray-600 text-gray-400'}`}
              >
                Expense
              </button>
              <button
                onClick={() => setForm(f => ({ ...f, type: 'income' }))}
                className={`py-2.5 rounded-xl text-sm font-medium border transition-colors ${form.type === 'income' ? 'bg-green-600/20 border-green-500 text-green-400' : 'bg-gray-700 border-gray-600 text-gray-400'}`}
              >
                Income
              </button>
            </div>
            <div>
              <label className="block text-sm text-gray-300 mb-1.5">Description</label>
              <input
                className="w-full bg-gray-700 border border-gray-600 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500"
                placeholder="What was this for?"
                value={form.description}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm text-gray-300 mb-1.5">Amount ($)</label>
                <input
                  type="number" min="0" step="0.01"
                  className="w-full bg-gray-700 border border-gray-600 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500"
                  placeholder="0.00"
                  value={form.amount || ''}
                  onChange={e => setForm(f => ({ ...f, amount: parseFloat(e.target.value) || 0 }))}
                />
              </div>
              <div>
                <label className="block text-sm text-gray-300 mb-1.5">Date</label>
                <input
                  type="date"
                  className="w-full bg-gray-700 border border-gray-600 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500"
                  value={form.date}
                  onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                />
              </div>
            </div>
            <div>
              <label className="block text-sm text-gray-300 mb-1.5">Category</label>
              <select
                className="w-full bg-gray-700 border border-gray-600 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500"
                value={form.category}
                onChange={e => setForm(f => ({ ...f, category: e.target.value as TransactionCategory }))}
              >
                {TX_CATEGORIES.map(c => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
              </select>
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={() => setShowModal(false)} className="flex-1 py-2.5 bg-gray-700 hover:bg-gray-600 text-white rounded-xl text-sm transition-colors">Cancel</button>
              <button onClick={handleSave} className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-medium transition-colors">
                {editing ? 'Save Changes' : 'Add'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
