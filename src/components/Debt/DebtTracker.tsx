import { useState, useMemo } from 'react';
import { Plus, Pencil, Trash2, TrendingDown, Zap, Snowflake, ChevronDown, ChevronUp } from 'lucide-react';
import type { Store } from '../../store/useStore';
import type { Debt, DebtType } from '../../types';
import Modal from '../shared/Modal';
import EmptyState from '../shared/EmptyState';
import {
  getTotalDebt, getCreditUtilization, avalancheStrategy, snowballStrategy,
  type PayoffPlan
} from '../../utils/calculations';
import { formatCurrency, DEBT_TYPE_LABELS, monthsToString } from '../../utils/formatters';

interface Props { store: Store }

const DEBT_TYPES: DebtType[] = ['credit_card', 'auto_loan', 'student_loan', 'personal_loan', 'mortgage', 'medical', 'other'];

const TYPE_ICONS: Record<string, string> = {
  credit_card: '💳',
  auto_loan: '🚗',
  student_loan: '🎓',
  personal_loan: '👤',
  mortgage: '🏠',
  medical: '🏥',
  other: '📄',
};

const emptyForm: Omit<Debt, 'id'> = {
  name: '', type: 'credit_card', balance: 0, originalBalance: 0,
  interestRate: 0, minimumPayment: 0, creditLimit: undefined,
};

type Strategy = 'avalanche' | 'snowball';

export default function DebtTracker({ store }: Props) {
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Debt | null>(null);
  const [form, setForm] = useState<Omit<Debt, 'id'>>(emptyForm);
  const [strategy, setStrategy] = useState<Strategy>('avalanche');
  const [extraPayment, setExtraPayment] = useState(0);
  const [showPayoff, setShowPayoff] = useState(true);

  const totalDebt = getTotalDebt(store.debts);
  const utilization = getCreditUtilization(store.debts);
  const minPayments = store.debts.reduce((s, d) => s + d.minimumPayment, 0);

  const plans: PayoffPlan[] = useMemo(() => {
    if (store.debts.length === 0) return [];
    return strategy === 'avalanche'
      ? avalancheStrategy(store.debts, extraPayment)
      : snowballStrategy(store.debts, extraPayment);
  }, [store.debts, strategy, extraPayment]);

  const totalInterest = plans.reduce((s, p) => s + p.totalInterest, 0);
  const maxMonths = Math.max(...plans.map(p => p.monthsToPayoff), 0);

  const openAdd = () => { setEditing(null); setForm(emptyForm); setShowModal(true); };
  const openEdit = (debt: Debt) => {
    setEditing(debt);
    setForm({ name: debt.name, type: debt.type, balance: debt.balance, originalBalance: debt.originalBalance, interestRate: debt.interestRate, minimumPayment: debt.minimumPayment, creditLimit: debt.creditLimit, notes: debt.notes });
    setShowModal(true);
  };

  const handleSave = () => {
    if (!form.name || form.balance <= 0) return;
    if (editing) store.updateDebt({ ...editing, ...form });
    else store.addDebt({ ...form, originalBalance: form.originalBalance || form.balance });
    setShowModal(false);
  };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Debt Tracker</h1>
          <p className="text-gray-400 text-sm mt-1">Track and crush your debt with smart strategies</p>
        </div>
        <button onClick={openAdd} className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-medium transition-colors">
          <Plus size={18} /> Add Debt
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gray-800 border border-gray-700 rounded-2xl p-4 text-center">
          <div className="text-xl font-bold text-red-400">{formatCurrency(totalDebt)}</div>
          <div className="text-xs text-gray-400 mt-1">Total Debt</div>
        </div>
        <div className="bg-gray-800 border border-gray-700 rounded-2xl p-4 text-center">
          <div className="text-xl font-bold text-amber-400">{formatCurrency(minPayments)}</div>
          <div className="text-xs text-gray-400 mt-1">Min. Payments/Mo</div>
        </div>
        <div className="bg-gray-800 border border-gray-700 rounded-2xl p-4 text-center">
          <div className={`text-xl font-bold ${utilization > 30 ? 'text-red-400' : utilization > 10 ? 'text-amber-400' : 'text-green-400'}`}>
            {utilization.toFixed(0)}%
          </div>
          <div className="text-xs text-gray-400 mt-1">Credit Utilization</div>
        </div>
        <div className="bg-gray-800 border border-gray-700 rounded-2xl p-4 text-center">
          <div className="text-xl font-bold text-purple-400">{formatCurrency(totalInterest)}</div>
          <div className="text-xs text-gray-400 mt-1">Total Interest (est.)</div>
        </div>
      </div>

      {/* Debt Cards */}
      {store.debts.length === 0 ? (
        <EmptyState
          icon={<TrendingDown size={48} />}
          title="No debts tracked"
          description="Add your debts to see payoff strategies and projections."
          action={<button onClick={openAdd} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm">Add Your First Debt</button>}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {store.debts.map(debt => {
              const pctPaid = debt.originalBalance > 0 ? ((debt.originalBalance - debt.balance) / debt.originalBalance) * 100 : 0;
              const plan = plans.find(p => p.debt.id === debt.id);
              return (
                <div key={debt.id} className="bg-gray-800 border border-gray-700 rounded-2xl p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{TYPE_ICONS[debt.type]}</span>
                      <div>
                        <div className="text-sm font-semibold text-white">{debt.name}</div>
                        <div className="text-xs text-gray-400">{DEBT_TYPE_LABELS[debt.type]}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button onClick={() => openEdit(debt)} className="p-1.5 text-gray-500 hover:text-blue-400 rounded-lg transition-colors">
                        <Pencil size={15} />
                      </button>
                      <button onClick={() => store.deleteDebt(debt.id)} className="p-1.5 text-gray-500 hover:text-red-400 rounded-lg transition-colors">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-end justify-between mb-2">
                    <div className="text-2xl font-bold text-white">{formatCurrency(debt.balance)}</div>
                    <div className="text-right text-xs text-gray-400">
                      <div>APR: <span className="text-amber-400">{debt.interestRate}%</span></div>
                      <div>Min: {formatCurrency(debt.minimumPayment)}/mo</div>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="mb-2">
                    <div className="flex justify-between text-xs text-gray-400 mb-1">
                      <span>{pctPaid.toFixed(0)}% paid off</span>
                      <span>of {formatCurrency(debt.originalBalance)}</span>
                    </div>
                    <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                      <div className="h-full bg-green-500 rounded-full transition-all" style={{ width: `${pctPaid}%` }} />
                    </div>
                  </div>

                  {debt.type === 'credit_card' && debt.creditLimit && (
                    <div className="mt-2 text-xs text-gray-400">
                      Utilization: {((debt.balance / debt.creditLimit) * 100).toFixed(0)}% of {formatCurrency(debt.creditLimit)} limit
                    </div>
                  )}

                  {plan && (
                    <div className="mt-3 pt-3 border-t border-gray-700 grid grid-cols-2 gap-2 text-xs">
                      <div className="bg-gray-700/50 rounded-lg p-2 text-center">
                        <div className="text-gray-400">Payoff in</div>
                        <div className="text-white font-semibold">{monthsToString(plan.monthsToPayoff)}</div>
                      </div>
                      <div className="bg-gray-700/50 rounded-lg p-2 text-center">
                        <div className="text-gray-400">Interest</div>
                        <div className="text-amber-400 font-semibold">{formatCurrency(plan.totalInterest)}</div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Payoff Strategy */}
          <div className="bg-gray-800 border border-gray-700 rounded-2xl p-5">
            <button
              onClick={() => setShowPayoff(v => !v)}
              className="w-full flex items-center justify-between text-left"
            >
              <h3 className="font-semibold text-white">Payoff Strategy</h3>
              {showPayoff ? <ChevronUp size={18} className="text-gray-400" /> : <ChevronDown size={18} className="text-gray-400" />}
            </button>

            {showPayoff && (
              <div className="mt-4 space-y-4">
                {/* Strategy selector */}
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setStrategy('avalanche')}
                    className={`p-4 rounded-xl border text-left transition-all ${strategy === 'avalanche' ? 'border-blue-500 bg-blue-500/10' : 'border-gray-700 bg-gray-700/30 hover:border-gray-600'}`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <Zap size={16} className="text-blue-400" />
                      <span className="text-sm font-semibold text-white">Avalanche</span>
                    </div>
                    <p className="text-xs text-gray-400">Pay highest interest first. Saves the most money.</p>
                  </button>
                  <button
                    onClick={() => setStrategy('snowball')}
                    className={`p-4 rounded-xl border text-left transition-all ${strategy === 'snowball' ? 'border-purple-500 bg-purple-500/10' : 'border-gray-700 bg-gray-700/30 hover:border-gray-600'}`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <Snowflake size={16} className="text-purple-400" />
                      <span className="text-sm font-semibold text-white">Snowball</span>
                    </div>
                    <p className="text-xs text-gray-400">Pay smallest balance first. Builds momentum.</p>
                  </button>
                </div>

                {/* Extra Payment */}
                <div className="flex items-center gap-3">
                  <label className="text-sm text-gray-300 whitespace-nowrap">Extra Payment/Month:</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
                    <input
                      type="number" min="0" step="10"
                      className="bg-gray-700 border border-gray-600 rounded-xl pl-7 pr-3 py-2 text-white text-sm w-32 focus:outline-none focus:border-blue-500"
                      value={extraPayment || ''}
                      placeholder="0"
                      onChange={e => setExtraPayment(parseFloat(e.target.value) || 0)}
                    />
                  </div>
                  <span className="text-xs text-gray-400">Total: {formatCurrency(minPayments + extraPayment)}/mo</span>
                </div>

                {/* Payoff order */}
                <div>
                  <h4 className="text-sm font-medium text-gray-300 mb-2">Payoff Order & Timeline</h4>
                  <div className="space-y-2">
                    {plans.map(plan => (
                      <div key={plan.debt.id} className="flex items-center gap-3 p-3 bg-gray-700/40 rounded-xl">
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                          plan.payoffOrder === 1 ? 'bg-blue-600 text-white' : 'bg-gray-600 text-gray-300'
                        }`}>
                          {plan.payoffOrder}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm text-white font-medium">{plan.debt.name}</div>
                          <div className="text-xs text-gray-400">{formatCurrency(plan.debt.balance)} remaining</div>
                        </div>
                        <div className="text-right text-xs shrink-0">
                          <div className="text-white font-medium">{monthsToString(plan.monthsToPayoff)}</div>
                          <div className="text-amber-400">{formatCurrency(plan.totalInterest)} interest</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-gray-700">
                  <div className="text-center">
                    <div className="text-lg font-bold text-white">{monthsToString(maxMonths)}</div>
                    <div className="text-xs text-gray-400">Debt-Free Timeline</div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-bold text-amber-400">{formatCurrency(totalInterest)}</div>
                    <div className="text-xs text-gray-400">Total Interest</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* Modal */}
      {showModal && (
        <Modal title={editing ? 'Edit Debt' : 'Add Debt'} onClose={() => setShowModal(false)}>
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-gray-300 mb-1.5">Debt Name</label>
              <input
                className="w-full bg-gray-700 border border-gray-600 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500"
                placeholder="e.g. Chase Credit Card, Car Loan"
                value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div>
              <label className="block text-sm text-gray-300 mb-1.5">Type</label>
              <select
                className="w-full bg-gray-700 border border-gray-600 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500"
                value={form.type}
                onChange={e => setForm(f => ({ ...f, type: e.target.value as DebtType }))}
              >
                {DEBT_TYPES.map(t => <option key={t} value={t}>{TYPE_ICONS[t]} {DEBT_TYPE_LABELS[t]}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm text-gray-300 mb-1.5">Current Balance ($)</label>
                <input
                  type="number" min="0" step="0.01"
                  className="w-full bg-gray-700 border border-gray-600 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500"
                  placeholder="0.00"
                  value={form.balance || ''}
                  onChange={e => setForm(f => ({ ...f, balance: parseFloat(e.target.value) || 0 }))}
                />
              </div>
              <div>
                <label className="block text-sm text-gray-300 mb-1.5">Original Balance ($)</label>
                <input
                  type="number" min="0" step="0.01"
                  className="w-full bg-gray-700 border border-gray-600 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500"
                  placeholder="0.00"
                  value={form.originalBalance || ''}
                  onChange={e => setForm(f => ({ ...f, originalBalance: parseFloat(e.target.value) || 0 }))}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm text-gray-300 mb-1.5">Interest Rate (%)</label>
                <input
                  type="number" min="0" step="0.01"
                  className="w-full bg-gray-700 border border-gray-600 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500"
                  placeholder="e.g. 22.99"
                  value={form.interestRate || ''}
                  onChange={e => setForm(f => ({ ...f, interestRate: parseFloat(e.target.value) || 0 }))}
                />
              </div>
              <div>
                <label className="block text-sm text-gray-300 mb-1.5">Min. Payment ($)</label>
                <input
                  type="number" min="0" step="0.01"
                  className="w-full bg-gray-700 border border-gray-600 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500"
                  placeholder="0.00"
                  value={form.minimumPayment || ''}
                  onChange={e => setForm(f => ({ ...f, minimumPayment: parseFloat(e.target.value) || 0 }))}
                />
              </div>
            </div>
            {form.type === 'credit_card' && (
              <div>
                <label className="block text-sm text-gray-300 mb-1.5">Credit Limit ($)</label>
                <input
                  type="number" min="0" step="0.01"
                  className="w-full bg-gray-700 border border-gray-600 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500"
                  placeholder="0.00"
                  value={form.creditLimit || ''}
                  onChange={e => setForm(f => ({ ...f, creditLimit: parseFloat(e.target.value) || undefined }))}
                />
              </div>
            )}
            <div className="flex gap-3 pt-2">
              <button onClick={() => setShowModal(false)} className="flex-1 py-2.5 bg-gray-700 hover:bg-gray-600 text-white rounded-xl text-sm transition-colors">Cancel</button>
              <button onClick={handleSave} className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-medium transition-colors">
                {editing ? 'Save Changes' : 'Add Debt'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
