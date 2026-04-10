import { useState } from 'react';
import {
  LayoutDashboard, Receipt, CreditCard, CalendarDays,
  BarChart3, Lightbulb, DollarSign, Menu, X, TrendingDown
} from 'lucide-react';

type Page = 'dashboard' | 'bills' | 'spending' | 'calendar' | 'reports' | 'debt' | 'insights' | 'income';

interface Props {
  children: (page: Page) => React.ReactNode;
}

const NAV_ITEMS: { id: Page; label: string; icon: React.ReactNode }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
  { id: 'bills', label: 'Monthly Bills', icon: <Receipt size={20} /> },
  { id: 'spending', label: 'Transactions', icon: <CreditCard size={20} /> },
  { id: 'calendar', label: 'Calendar', icon: <CalendarDays size={20} /> },
  { id: 'reports', label: 'Reports', icon: <BarChart3 size={20} /> },
  { id: 'income', label: 'Income', icon: <DollarSign size={20} /> },
  { id: 'debt', label: 'Debt Tracker', icon: <TrendingDown size={20} /> },
  { id: 'insights', label: 'Insights', icon: <Lightbulb size={20} /> },
];

export default function Layout({ children }: Props) {
  const [page, setPage] = useState<Page>('dashboard');
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex h-screen bg-gray-900 text-white overflow-hidden">
      {/* Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 z-40 w-64 bg-gray-800 border-r border-gray-700
        flex flex-col transform transition-transform duration-200
        lg:static lg:translate-x-0
        ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="flex items-center gap-3 px-6 py-5 border-b border-gray-700">
          <div className="w-9 h-9 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
            <DollarSign size={20} className="text-white" />
          </div>
          <div>
            <div className="text-base font-bold text-white leading-tight">BudgetPro</div>
            <div className="text-xs text-gray-400">Finance Tracker</div>
          </div>
          <button onClick={() => setMobileOpen(false)} className="ml-auto lg:hidden text-gray-400">
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map(item => (
            <button
              key={item.id}
              onClick={() => { setPage(item.id); setMobileOpen(false); }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all
                ${page === item.id
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20'
                  : 'text-gray-400 hover:text-white hover:bg-gray-700'
                }`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </nav>

        <div className="px-4 py-4 border-t border-gray-700">
          <div className="text-xs text-gray-500 text-center">Data stored locally</div>
        </div>
      </aside>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={() => setMobileOpen(false)} />
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar (mobile) */}
        <header className="lg:hidden flex items-center gap-3 px-4 py-3 bg-gray-800 border-b border-gray-700">
          <button onClick={() => setMobileOpen(true)} className="text-gray-400">
            <Menu size={22} />
          </button>
          <span className="font-semibold text-white">
            {NAV_ITEMS.find(n => n.id === page)?.label}
          </span>
        </header>

        <main className="flex-1 overflow-y-auto">
          {children(page)}
        </main>
      </div>
    </div>
  );
}
