import { useState } from 'react';
import { Plus, Pencil, Trash2, DollarSign } from 'lucide-react';
import type { Store } from '../../store/useStore';
import type { Income as IncomeType, IncomeFrequency } from '../../types';
import Modal from '../shared/Modal';
import EmptyState from '../shared/EmptyState';
import { formatCurrency } from '../../utils/formatters';
import { getMonthlyIncome as calcMonthlyIncome } from '../../utils/calculations';

interface Props { store: Store }

const FREQUENCIES: { value: IncomeFrequency; label: string }[] = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'biweekly', label: 'Bi-Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'annual', label: 'Annual' },
];

function toMonthly(amount: number, freq: IncomeFrequency): number {
  switch (freq) {
    case 'weekly': return amount * 52 / 12;
    case 'biweekly': return amount * 26 / 12;
    case 'monthly': return amount;
    case 'annual': return amount / 12;
  }
}

const emptyForm: Omit<IncomeType, 'id'> = { source: '', amount: 0, frequency: 'monthly' };

export default function Income({ store }: Props) {
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<IncomeType | null>(null);
  const [form, setForm] = useState<Omit<IncomeType, 'id'>>(emptyForm);

  const monthlyTotal = calcMonthlyIncome(store.incomes);
  const annualTotal = monthlyTotal * 12;

  const openAdd = () => { setEditing(null); setForm(emptyForm); setShowModal(true); };
  const openEdit = (inc: IncomeType) => {
    setEditing(inc);
    setForm({ source: inc.source, amount: inc.amount, frequency: inc.frequency });
    setShowModal(true);
  };

  const handleSave = () => {
    if (!form.source || form.amount <= 0) return;
    if (editing) store.updateIncome({ ...editing, ...form });
    else store.addIncome(form);
    setShowModal(false);
  };

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-5">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Income Sources</h1>
          <p className="text-gray-400 text-sm mt-1">Track all your income streams</p>
        </div>
        <button onClick={openAdd} className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-medium transition-colors">
          <Plus size={18} /> Add Income
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-gray-800 border border-gray-700 rounded-2xl p-4 text-center">
          <div className="text-xl font-bold text-green-400">{formatCurrency(monthlyTotal)}</div>
          <div className="text-xs text-gray-400 mt-1">Monthly Total</div>
        </div>
        <div className="bg-gray-800 border border-gray-700 rounded-2xl p-4 text-center">
          <div className="text-xl font-bold text-green-400">{formatCurrency(annualTotal)}</div>
          <div className="text-xs text-gray-400 mt-1">Annual Total</div>
        </div>
      </div>

      {store.incomes.length === 0 ? (
        <EmptyState
          icon={<DollarSign size={48} />}
          title="No income sources added"
          description="Add your income sources to track your total earnings and savings potential."
          action={<button onClick={openAdd} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm">Add Income Source</button>}
        />
      ) : (
        <div className="bg-gray-800 border border-gray-700 rounded-2xl divide-y divide-gray-700/50">
          {store.incomes.map(inc => {
            const monthly = toMonthly(inc.amount, inc.frequency);
            return (
              <div key={inc.id} className="flex items-center gap-4 px-5 py-4 hover:bg-gray-700/30 transition-colors">
                <div className="w-10 h-10 rounded-xl bg-green-500/20 flex items-center justify-center shrink-0">
                  <DollarSign size={18} className="text-green-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-white">{inc.source}</div>
                  <div className="text-xs text-gray-400 mt-0.5">
                    {formatCurrency(inc.amount)} {FREQUENCIES.find(f => f.value === inc.frequency)?.label.toLowerCase()}
                    {inc.frequency !== 'monthly' && ` (${formatCurrency(monthly)}/mo)`}
                  </div>
                </div>
                <div className="text-base font-semibold text-green-400 shrink-0">
                  {formatCurrency(monthly)}<span className="text-xs text-gray-500 font-normal">/mo</span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button onClick={() => openEdit(inc)} className="p-1.5 text-gray-500 hover:text-blue-400 rounded-lg transition-colors">
                    <Pencil size={15} />
                  </button>
                  <button onClick={() => store.deleteIncome(inc.id)} className="p-1.5 text-gray-500 hover:text-red-400 rounded-lg transition-colors">
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
          <div className="px-5 py-3 flex justify-between text-sm">
            <span className="text-gray-400">Total Monthly Income</span>
            <span className="font-bold text-green-400">{formatCurrency(monthlyTotal)}</span>
          </div>
        </div>
      )}

      {showModal && (
        <Modal title={editing ? 'Edit Income Source' : 'Add Income Source'} onClose={() => setShowModal(false)}>
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-gray-300 mb-1.5">Source Name</label>
              <input
                className="w-full bg-gray-700 border border-gray-600 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500"
                placeholder="e.g. Primary Job, Freelance, Side Hustle"
                value={form.source}
                onChange={e => setForm(f => ({ ...f, source: e.target.value }))}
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
                <label className="block text-sm text-gray-300 mb-1.5">Frequency</label>
                <select
                  className="w-full bg-gray-700 border border-gray-600 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500"
                  value={form.frequency}
                  onChange={e => setForm(f => ({ ...f, frequency: e.target.value as IncomeFrequency }))}
                >
                  {FREQUENCIES.map(freq => <option key={freq.value} value={freq.value}>{freq.label}</option>)}
                </select>
              </div>
            </div>
            {form.amount > 0 && (
              <div className="p-3 bg-green-500/10 border border-green-500/20 rounded-xl text-sm text-green-400">
                Monthly equivalent: <strong>{formatCurrency(toMonthly(form.amount, form.frequency))}</strong>
              </div>
            )}
            <div className="flex gap-3 pt-2">
              <button onClick={() => setShowModal(false)} className="flex-1 py-2.5 bg-gray-700 hover:bg-gray-600 text-white rounded-xl text-sm transition-colors">Cancel</button>
              <button onClick={handleSave} className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-medium transition-colors">
                {editing ? 'Save Changes' : 'Add Income'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
