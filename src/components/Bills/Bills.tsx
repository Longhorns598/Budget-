import { useState } from 'react';
import { Plus, CheckCircle2, Circle, Pencil, Trash2, Receipt } from 'lucide-react';
import type { Store } from '../../store/useStore';
import type { Bill, BillCategory } from '../../types';
import Modal from '../shared/Modal';
import EmptyState from '../shared/EmptyState';
import { formatCurrency, CATEGORY_LABELS, CATEGORY_COLORS, ordinal } from '../../utils/formatters';
import { getMonthlyBillsTotal } from '../../utils/calculations';

interface Props { store: Store }

const BILL_CATEGORIES: BillCategory[] = [
  'housing', 'utilities', 'insurance', 'subscriptions', 'transportation', 'loans', 'other'
];

const emptyForm: Omit<Bill, 'id'> = {
  name: '', amount: 0, dueDay: 1, category: 'housing', isPaid: false,
};

export default function Bills({ store }: Props) {
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Bill | null>(null);
  const [form, setForm] = useState<Omit<Bill, 'id'>>(emptyForm);

  const now = new Date();
  const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  const totalBills = getMonthlyBillsTotal(store.bills);
  const paidTotal = store.bills.filter(b => b.isPaid && b.paidMonth === monthKey)
    .reduce((s, b) => s + b.amount, 0);

  const openAdd = () => { setEditing(null); setForm(emptyForm); setShowModal(true); };
  const openEdit = (bill: Bill) => {
    setEditing(bill);
    setForm({ name: bill.name, amount: bill.amount, dueDay: bill.dueDay, category: bill.category, isPaid: bill.isPaid, paidMonth: bill.paidMonth, notes: bill.notes });
    setShowModal(true);
  };

  const handleSave = () => {
    if (!form.name || form.amount <= 0) return;
    if (editing) {
      store.updateBill({ ...editing, ...form });
    } else {
      store.addBill(form);
    }
    setShowModal(false);
  };

  const grouped = store.bills.reduce((acc, bill) => {
    if (!acc[bill.category]) acc[bill.category] = [];
    acc[bill.category].push(bill);
    return acc;
  }, {} as Record<string, Bill[]>);

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Monthly Bills</h1>
          <p className="text-gray-400 text-sm mt-1">Track your fixed recurring expenses</p>
        </div>
        <button onClick={openAdd} className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-medium transition-colors">
          <Plus size={18} /> Add Bill
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-gray-800 border border-gray-700 rounded-2xl p-4 text-center">
          <div className="text-xl font-bold text-white">{formatCurrency(totalBills)}</div>
          <div className="text-xs text-gray-400 mt-1">Total Monthly</div>
        </div>
        <div className="bg-gray-800 border border-gray-700 rounded-2xl p-4 text-center">
          <div className="text-xl font-bold text-green-400">{formatCurrency(paidTotal)}</div>
          <div className="text-xs text-gray-400 mt-1">Paid This Month</div>
        </div>
        <div className="bg-gray-800 border border-gray-700 rounded-2xl p-4 text-center">
          <div className="text-xl font-bold text-red-400">{formatCurrency(totalBills - paidTotal)}</div>
          <div className="text-xs text-gray-400 mt-1">Remaining</div>
        </div>
      </div>

      {store.bills.length === 0 ? (
        <EmptyState
          icon={<Receipt size={48} />}
          title="No bills added yet"
          description="Add your recurring monthly bills to track what's due each month."
          action={<button onClick={openAdd} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm">Add Your First Bill</button>}
        />
      ) : (
        <div className="space-y-4">
          {BILL_CATEGORIES.filter(cat => grouped[cat]?.length).map(cat => (
            <div key={cat} className="bg-gray-800 border border-gray-700 rounded-2xl overflow-hidden">
              <div className="flex items-center gap-2 px-5 py-3 border-b border-gray-700 bg-gray-800/80">
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: CATEGORY_COLORS[cat] }} />
                <span className="text-sm font-semibold text-gray-300 capitalize">{CATEGORY_LABELS[cat]}</span>
                <span className="ml-auto text-sm text-gray-400">
                  {formatCurrency(grouped[cat].reduce((s, b) => s + b.amount, 0))} / mo
                </span>
              </div>
              <div className="divide-y divide-gray-700/50">
                {grouped[cat].map(bill => {
                  const isPaid = bill.isPaid && bill.paidMonth === monthKey;
                  return (
                    <div key={bill.id} className="flex items-center gap-4 px-5 py-3.5 hover:bg-gray-700/30 transition-colors">
                      <button onClick={() => store.toggleBillPaid(bill.id, monthKey)} className="shrink-0">
                        {isPaid
                          ? <CheckCircle2 size={22} className="text-green-400" />
                          : <Circle size={22} className="text-gray-600" />
                        }
                      </button>
                      <div className="flex-1 min-w-0">
                        <div className={`text-sm font-medium ${isPaid ? 'line-through text-gray-500' : 'text-white'}`}>{bill.name}</div>
                        <div className="text-xs text-gray-400 mt-0.5">Due {ordinal(bill.dueDay)} of each month</div>
                      </div>
                      <div className={`text-base font-semibold ${isPaid ? 'text-gray-500' : 'text-white'}`}>
                        {formatCurrency(bill.amount)}
                      </div>
                      <div className="flex items-center gap-1">
                        <button onClick={() => openEdit(bill)} className="p-1.5 text-gray-500 hover:text-blue-400 rounded-lg transition-colors">
                          <Pencil size={15} />
                        </button>
                        <button onClick={() => store.deleteBill(bill.id)} className="p-1.5 text-gray-500 hover:text-red-400 rounded-lg transition-colors">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      {showModal && (
        <Modal title={editing ? 'Edit Bill' : 'Add Monthly Bill'} onClose={() => setShowModal(false)}>
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-gray-300 mb-1.5">Bill Name</label>
              <input
                className="w-full bg-gray-700 border border-gray-600 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500"
                placeholder="e.g. Rent, Electric, Netflix"
                value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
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
                <label className="block text-sm text-gray-300 mb-1.5">Due Day</label>
                <input
                  type="number" min="1" max="31"
                  className="w-full bg-gray-700 border border-gray-600 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500"
                  value={form.dueDay}
                  onChange={e => setForm(f => ({ ...f, dueDay: parseInt(e.target.value) || 1 }))}
                />
              </div>
            </div>
            <div>
              <label className="block text-sm text-gray-300 mb-1.5">Category</label>
              <select
                className="w-full bg-gray-700 border border-gray-600 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500"
                value={form.category}
                onChange={e => setForm(f => ({ ...f, category: e.target.value as BillCategory }))}
              >
                {BILL_CATEGORIES.map(c => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-300 mb-1.5">Notes (optional)</label>
              <input
                className="w-full bg-gray-700 border border-gray-600 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500"
                placeholder="Any notes..."
                value={form.notes || ''}
                onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
              />
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={() => setShowModal(false)} className="flex-1 py-2.5 bg-gray-700 hover:bg-gray-600 text-white rounded-xl text-sm transition-colors">Cancel</button>
              <button onClick={handleSave} className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-medium transition-colors">
                {editing ? 'Save Changes' : 'Add Bill'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
