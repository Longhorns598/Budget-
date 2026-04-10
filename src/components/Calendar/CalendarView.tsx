import { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  eachDayOfInterval, format, isSameMonth, isToday, parseISO
} from 'date-fns';
import type { Store } from '../../store/useStore';
import { getDailySpendingForMonth } from '../../utils/calculations';
import { formatCurrency } from '../../utils/formatters';

interface Props { store: Store }

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function getHeatColor(amount: number, max: number): string {
  if (amount === 0) return '';
  const ratio = Math.min(amount / max, 1);
  if (ratio < 0.25) return 'bg-green-900/60 border-green-700/40';
  if (ratio < 0.5) return 'bg-yellow-900/60 border-yellow-700/40';
  if (ratio < 0.75) return 'bg-orange-900/60 border-orange-700/40';
  return 'bg-red-900/60 border-red-700/40';
}

function getAmountColor(amount: number, max: number): string {
  if (amount === 0) return 'text-gray-600';
  const ratio = Math.min(amount / max, 1);
  if (ratio < 0.25) return 'text-green-400';
  if (ratio < 0.5) return 'text-yellow-400';
  if (ratio < 0.75) return 'text-orange-400';
  return 'text-red-400';
}

export default function CalendarView({ store }: Props) {
  const [current, setCurrent] = useState(new Date());
  const [selected, setSelected] = useState<string | null>(null);

  const year = current.getFullYear();
  const month = current.getMonth();

  const dailySpending = useMemo(() => getDailySpendingForMonth(store.transactions, year, month), [store.transactions, year, month]);

  const maxSpend = useMemo(() => Math.max(...Object.values(dailySpending), 1), [dailySpending]);

  const monthStart = startOfMonth(current);
  const monthEnd = endOfMonth(current);
  const calStart = startOfWeek(monthStart, { weekStartsOn: 0 });
  const calEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });
  const days = eachDayOfInterval({ start: calStart, end: calEnd });

  const monthTotal = useMemo(() => Object.values(dailySpending).reduce((s, v) => s + v, 0), [dailySpending]);
  const spendingDays = useMemo(() => Object.keys(dailySpending).length, [dailySpending]);
  const avgPerDay = spendingDays > 0 ? monthTotal / spendingDays : 0;

  const selectedTxs = useMemo(() => {
    if (!selected) return [];
    return store.transactions.filter(tx => tx.date === selected);
  }, [selected, store.transactions]);

  const prev = () => setCurrent(d => new Date(d.getFullYear(), d.getMonth() - 1, 1));
  const next = () => setCurrent(d => new Date(d.getFullYear(), d.getMonth() + 1, 1));

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Spending Calendar</h1>
          <p className="text-gray-400 text-sm mt-1">See where your money goes day by day</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={prev} className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-xl transition-colors">
            <ChevronLeft size={20} />
          </button>
          <span className="text-lg font-semibold text-white min-w-36 text-center">
            {format(current, 'MMMM yyyy')}
          </span>
          <button onClick={next} className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-xl transition-colors">
            <ChevronRight size={20} />
          </button>
        </div>
      </div>

      {/* Monthly Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-gray-800 border border-gray-700 rounded-2xl p-4 text-center">
          <div className="text-xl font-bold text-white">{formatCurrency(monthTotal)}</div>
          <div className="text-xs text-gray-400 mt-1">Total Spending</div>
        </div>
        <div className="bg-gray-800 border border-gray-700 rounded-2xl p-4 text-center">
          <div className="text-xl font-bold text-white">{formatCurrency(avgPerDay)}</div>
          <div className="text-xs text-gray-400 mt-1">Avg Per Spend Day</div>
        </div>
        <div className="bg-gray-800 border border-gray-700 rounded-2xl p-4 text-center">
          <div className="text-xl font-bold text-white">{spendingDays}</div>
          <div className="text-xs text-gray-400 mt-1">Days with Spending</div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 text-xs text-gray-400">
        <span>Spending heat:</span>
        <div className="flex items-center gap-1">
          <div className="w-4 h-4 rounded bg-green-900/60 border border-green-700/40" />
          <span>Low</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-4 h-4 rounded bg-yellow-900/60 border border-yellow-700/40" />
          <span>Medium</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-4 h-4 rounded bg-orange-900/60 border border-orange-700/40" />
          <span>High</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-4 h-4 rounded bg-red-900/60 border border-red-700/40" />
          <span>Very High</span>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="bg-gray-800 border border-gray-700 rounded-2xl overflow-hidden">
        <div className="grid grid-cols-7 border-b border-gray-700">
          {WEEKDAYS.map(d => (
            <div key={d} className="py-2.5 text-center text-xs font-semibold text-gray-400">{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {days.map(day => {
            const key = format(day, 'yyyy-MM-dd');
            const amount = dailySpending[key] || 0;
            const inMonth = isSameMonth(day, current);
            const today = isToday(day);
            const isSelected = selected === key;
            const heatClass = inMonth ? getHeatColor(amount, maxSpend) : '';

            return (
              <button
                key={key}
                onClick={() => setSelected(isSelected ? null : key)}
                className={`
                  min-h-16 p-2 border border-gray-700/30 text-left transition-all relative
                  ${!inMonth ? 'opacity-30' : 'hover:bg-gray-700/40 cursor-pointer'}
                  ${heatClass}
                  ${isSelected ? 'ring-2 ring-blue-500 ring-inset' : ''}
                  ${today ? 'ring-1 ring-blue-400 ring-inset' : ''}
                `}
                disabled={!inMonth}
              >
                <span className={`text-xs font-semibold ${today ? 'text-blue-400' : inMonth ? 'text-gray-300' : 'text-gray-600'}`}>
                  {format(day, 'd')}
                </span>
                {amount > 0 && inMonth && (
                  <div className={`text-xs font-medium mt-1 ${getAmountColor(amount, maxSpend)}`}>
                    {formatCurrency(amount)}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Day Detail */}
      {selected && (
        <div className="bg-gray-800 border border-gray-700 rounded-2xl p-5">
          <h3 className="font-semibold text-white mb-3">
            {format(parseISO(selected), 'EEEE, MMMM d, yyyy')}
          </h3>
          {selectedTxs.length === 0 ? (
            <p className="text-gray-500 text-sm">No transactions on this day.</p>
          ) : (
            <div className="space-y-2">
              {selectedTxs.map(tx => (
                <div key={tx.id} className="flex items-center justify-between py-2 border-b border-gray-700/50 last:border-0">
                  <div>
                    <div className="text-sm font-medium text-white">{tx.description}</div>
                    <div className="text-xs text-gray-400 capitalize">{tx.category}</div>
                  </div>
                  <span className={`text-sm font-semibold ${tx.type === 'income' ? 'text-green-400' : 'text-red-400'}`}>
                    {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
                  </span>
                </div>
              ))}
              <div className="flex justify-between pt-2">
                <span className="text-sm text-gray-400">Total Spent</span>
                <span className="text-sm font-bold text-white">
                  {formatCurrency(selectedTxs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0))}
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
