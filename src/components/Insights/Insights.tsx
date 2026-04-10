import { useMemo } from 'react';
import {
  Lightbulb, TrendingUp, ShieldCheck, AlertTriangle, CheckCircle2,
  XCircle, Info, CreditCard, Target, Clock, Zap
} from 'lucide-react';
import type { Store } from '../../store/useStore';
import {
  getCreditUtilization, getTotalDebt, getMonthlyIncome,
  getMonthlyBillsTotal, getMonthlySpending, avalancheStrategy, snowballStrategy
} from '../../utils/calculations';
import { formatCurrency, formatPercent, monthsToString } from '../../utils/formatters';

interface Props { store: Store }

interface Insight {
  id: string;
  type: 'success' | 'warning' | 'danger' | 'info' | 'tip';
  category: string;
  title: string;
  description: string;
  action?: string;
  impact: 'high' | 'medium' | 'low';
}

const SCORE_FACTORS = [
  { label: 'Payment History', weight: 35, icon: <Clock size={16} />, color: 'blue' },
  { label: 'Credit Utilization', weight: 30, icon: <CreditCard size={16} />, color: 'purple' },
  { label: 'Credit History Length', weight: 15, icon: <Clock size={16} />, color: 'green' },
  { label: 'Credit Mix', weight: 10, icon: <Zap size={16} />, color: 'amber' },
  { label: 'New Credit', weight: 10, icon: <Target size={16} />, color: 'cyan' },
];

function scoreColor(score: number) {
  if (score >= 750) return 'text-green-400';
  if (score >= 670) return 'text-blue-400';
  if (score >= 580) return 'text-amber-400';
  return 'text-red-400';
}

function scoreLabel(score: number) {
  if (score >= 800) return 'Exceptional';
  if (score >= 750) return 'Very Good';
  if (score >= 670) return 'Good';
  if (score >= 580) return 'Fair';
  return 'Poor';
}

export default function Insights({ store }: Props) {
  const now = new Date();

  const utilization = getCreditUtilization(store.debts);
  const totalDebt = getTotalDebt(store.debts);
  const monthlyIncome = getMonthlyIncome(store.incomes);
  const monthlyBills = getMonthlyBillsTotal(store.bills);
  const monthlySpend = getMonthlySpending(store.transactions, now);
  const totalExpenses = monthlyBills + monthlySpend;
  const debtToIncome = monthlyIncome > 0 ? (totalDebt / (monthlyIncome * 12)) * 100 : 0;
  const expenseRatio = monthlyIncome > 0 ? (totalExpenses / monthlyIncome) * 100 : 0;
  const savingsRate = monthlyIncome > 0 ? ((monthlyIncome - totalExpenses) / monthlyIncome) * 100 : 0;

  // Credit utilization impacts score heavily — estimate a rough score
  const estimatedScore = useMemo(() => {
    let base = 720;
    if (utilization > 90) base -= 150;
    else if (utilization > 60) base -= 100;
    else if (utilization > 30) base -= 50;
    else if (utilization <= 10) base += 30;

    if (debtToIncome > 50) base -= 40;
    else if (debtToIncome > 35) base -= 20;

    const ccDebts = store.debts.filter(d => d.type === 'credit_card');
    if (ccDebts.length >= 2) base += 10; // credit mix
    if (store.debts.some(d => d.type === 'student_loan' || d.type === 'auto_loan')) base += 10;

    return Math.min(Math.max(base, 300), 850);
  }, [utilization, debtToIncome, store.debts]);

  const avPlan = useMemo(() => avalancheStrategy(store.debts, 0), [store.debts]);
  const sbPlan = useMemo(() => snowballStrategy(store.debts, 0), [store.debts]);

  const insights: Insight[] = useMemo(() => {
    const list: Insight[] = [];

    // Credit utilization
    if (utilization > 90) {
      list.push({
        id: 'util-critical', type: 'danger', category: 'Credit Score',
        title: 'Critical: Credit utilization is extremely high',
        description: `Your utilization is ${utilization.toFixed(0)}%. This is severely hurting your credit score. Lenders see this as a major risk signal.`,
        action: 'Pay down credit card balances immediately. Even getting below 90% will help.',
        impact: 'high',
      });
    } else if (utilization > 30) {
      list.push({
        id: 'util-high', type: 'warning', category: 'Credit Score',
        title: `Credit utilization is ${utilization.toFixed(0)}% — above the ideal 30%`,
        description: 'High utilization is the #2 factor in your credit score (30% weight). Keeping it below 30% is good; below 10% is ideal.',
        action: `Pay down $${Math.ceil(store.debts.filter(d => d.type === 'credit_card').reduce((s, d) => s + d.balance - ((d.creditLimit || d.balance) * 0.3), 0)).toLocaleString()} to reach 30% utilization.`,
        impact: 'high',
      });
    } else if (utilization > 0) {
      list.push({
        id: 'util-good', type: 'success', category: 'Credit Score',
        title: `Great! Credit utilization is only ${utilization.toFixed(0)}%`,
        description: 'You\'re well below the 30% threshold. Try to maintain this — it positively impacts your credit score.',
        impact: 'high',
      });
    }

    // Payment history reminder
    list.push({
      id: 'payment-history', type: 'info', category: 'Credit Score',
      title: 'Payment history is 35% of your credit score',
      description: 'Never miss a payment. Even one 30-day late payment can drop your score by 60–110 points.',
      action: 'Set up autopay for at least the minimum payment on every account.',
      impact: 'high',
    });

    // Debt-to-income
    if (debtToIncome > 50) {
      list.push({
        id: 'dti-high', type: 'danger', category: 'Financial Health',
        title: `Debt-to-income ratio is very high (${debtToIncome.toFixed(0)}%)`,
        description: 'Lenders prefer DTI under 36%. High DTI makes it harder to qualify for loans and good interest rates.',
        action: 'Focus on paying down debt aggressively. Avoid taking on new debt.',
        impact: 'high',
      });
    } else if (debtToIncome > 36) {
      list.push({
        id: 'dti-moderate', type: 'warning', category: 'Financial Health',
        title: `Debt-to-income ratio is ${debtToIncome.toFixed(0)}% — slightly high`,
        description: 'The recommended maximum is 36%. Reducing your debt will improve loan eligibility and lower financial stress.',
        impact: 'medium',
      });
    } else if (monthlyIncome > 0) {
      list.push({
        id: 'dti-good', type: 'success', category: 'Financial Health',
        title: `Healthy debt-to-income ratio (${debtToIncome.toFixed(0)}%)`,
        description: 'Your DTI is below 36%, which lenders consider healthy. This improves your chances of loan approval at better rates.',
        impact: 'medium',
      });
    }

    // Savings rate
    if (monthlyIncome > 0) {
      if (savingsRate < 0) {
        list.push({
          id: 'savings-neg', type: 'danger', category: 'Cash Flow',
          title: 'You\'re spending more than you earn',
          description: `You're over budget by ${formatCurrency(Math.abs(monthlyIncome - totalExpenses))}/month. This will lead to increased debt.`,
          action: 'Review variable spending and find areas to cut back immediately.',
          impact: 'high',
        });
      } else if (savingsRate < 10) {
        list.push({
          id: 'savings-low', type: 'warning', category: 'Cash Flow',
          title: `Low savings rate (${savingsRate.toFixed(0)}%)`,
          description: 'Financial experts recommend saving at least 20% of income. A low savings rate limits your ability to build an emergency fund and invest.',
          action: 'Try the 50/30/20 rule: 50% needs, 30% wants, 20% savings/debt.',
          impact: 'medium',
        });
      } else {
        list.push({
          id: 'savings-good', type: 'success', category: 'Cash Flow',
          title: `Good savings rate (${savingsRate.toFixed(0)}%)`,
          description: 'You\'re saving a healthy portion of your income. Consider directing extra savings toward high-interest debt first.',
          impact: 'medium',
        });
      }
    }

    // Expense ratio
    if (expenseRatio > 80 && monthlyIncome > 0) {
      list.push({
        id: 'expense-ratio', type: 'warning', category: 'Cash Flow',
        title: `High expense ratio — ${expenseRatio.toFixed(0)}% of income spent`,
        description: 'Your bills and spending consume most of your income, leaving little room for savings or debt payoff.',
        action: 'Look for recurring subscriptions to cancel and variable spending to reduce.',
        impact: 'medium',
      });
    }

    // High-interest debt alert
    const highInterestDebts = store.debts.filter(d => d.interestRate > 20);
    if (highInterestDebts.length > 0) {
      list.push({
        id: 'high-interest', type: 'danger', category: 'Debt Strategy',
        title: `${highInterestDebts.length} high-interest debt${highInterestDebts.length > 1 ? 's' : ''} above 20% APR`,
        description: `${highInterestDebts.map(d => d.name).join(', ')} — these are costing you the most in interest. High-rate debt grows quickly.`,
        action: 'Use the Avalanche strategy to target these first and minimize total interest paid.',
        impact: 'high',
      });
    }

    // Credit mix tip
    const debtTypes = new Set(store.debts.map(d => d.type));
    if (debtTypes.size <= 1 && store.debts.length > 0) {
      list.push({
        id: 'credit-mix', type: 'tip', category: 'Credit Score',
        title: 'Diversify your credit mix for a small score boost',
        description: 'Credit mix accounts for 10% of your score. Having both revolving credit (cards) and installment loans (auto, student) can help.',
        action: 'Don\'t open new accounts just for mix — only when you genuinely need them.',
        impact: 'low',
      });
    }

    // Emergency fund
    const monthsExpenses = totalExpenses > 0 ? 3 : 0;
    if (monthsExpenses > 0) {
      list.push({
        id: 'emergency-fund', type: 'tip', category: 'Financial Health',
        title: 'Build a 3-6 month emergency fund',
        description: `You need ${formatCurrency(totalExpenses * 3)}–${formatCurrency(totalExpenses * 6)} as an emergency fund. Without it, unexpected expenses force you into more debt.`,
        action: 'Open a high-yield savings account and automate a monthly transfer.',
        impact: 'high',
      });
    }

    // Autopay tip
    list.push({
      id: 'autopay', type: 'tip', category: 'Credit Score',
      title: 'Set up autopay to never miss a payment',
      description: 'Payment history is the single biggest factor in your credit score. Even one missed payment can hurt you for years.',
      action: 'Enable autopay for the minimum payment on every account. Pay extra manually.',
      impact: 'high',
    });

    // Don't close old accounts
    list.push({
      id: 'old-accounts', type: 'tip', category: 'Credit Score',
      title: 'Keep old credit accounts open',
      description: 'Credit history length accounts for 15% of your score. Closing old cards shortens your average credit age and can reduce your score.',
      action: 'Keep your oldest accounts open, even if you rarely use them. Make a small purchase every few months.',
      impact: 'medium',
    });

    // Hard inquiries
    list.push({
      id: 'hard-inquiries', type: 'info', category: 'Credit Score',
      title: 'Limit new credit applications',
      description: 'Each hard inquiry can drop your score by 5–10 points. Multiple applications in a short period signals financial distress to lenders.',
      action: 'Only apply for new credit when necessary. Rate shopping for mortgages/auto loans within 14-45 days counts as one inquiry.',
      impact: 'low',
    });

    return list;
  }, [utilization, totalDebt, monthlyIncome, totalExpenses, debtToIncome, savingsRate, expenseRatio, store.debts]);

  const typeConfig = {
    success: { icon: <CheckCircle2 size={18} />, border: 'border-green-500/30', bg: 'bg-green-500/8', iconColor: 'text-green-400', badge: 'bg-green-500/20 text-green-400' },
    warning: { icon: <AlertTriangle size={18} />, border: 'border-amber-500/30', bg: 'bg-amber-500/8', iconColor: 'text-amber-400', badge: 'bg-amber-500/20 text-amber-400' },
    danger: { icon: <XCircle size={18} />, border: 'border-red-500/30', bg: 'bg-red-500/8', iconColor: 'text-red-400', badge: 'bg-red-500/20 text-red-400' },
    info: { icon: <Info size={18} />, border: 'border-blue-500/30', bg: 'bg-blue-500/8', iconColor: 'text-blue-400', badge: 'bg-blue-500/20 text-blue-400' },
    tip: { icon: <Lightbulb size={18} />, border: 'border-purple-500/30', bg: 'bg-purple-500/8', iconColor: 'text-purple-400', badge: 'bg-purple-500/20 text-purple-400' },
  };

  const impactOrder = { high: 0, medium: 1, low: 2 };
  const sorted = [...insights].sort((a, b) => impactOrder[a.impact] - impactOrder[b.impact]);

  const highCount = insights.filter(i => i.type === 'danger' || i.type === 'warning').length;
  const successCount = insights.filter(i => i.type === 'success').length;

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Insights & Credit Tips</h1>
        <p className="text-gray-400 text-sm mt-1">Personalized recommendations to improve your finances and credit score</p>
      </div>

      {/* Credit Score Estimate + Factors */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Estimated Score */}
        <div className="bg-gray-800 border border-gray-700 rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <ShieldCheck size={18} className="text-blue-400" />
            <h3 className="font-semibold text-white">Estimated Credit Score</h3>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative w-28 h-28 shrink-0">
              <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                <circle cx="50" cy="50" r="40" fill="none" stroke="#374151" strokeWidth="10" />
                <circle cx="50" cy="50" r="40" fill="none"
                  stroke={estimatedScore >= 750 ? '#22c55e' : estimatedScore >= 670 ? '#3b82f6' : estimatedScore >= 580 ? '#f59e0b' : '#ef4444'}
                  strokeWidth="10"
                  strokeDasharray={`${((estimatedScore - 300) / 550) * 251} 251`}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className={`text-2xl font-bold ${scoreColor(estimatedScore)}`}>{estimatedScore}</span>
                <span className="text-xs text-gray-400">/850</span>
              </div>
            </div>
            <div>
              <div className={`text-lg font-semibold ${scoreColor(estimatedScore)}`}>{scoreLabel(estimatedScore)}</div>
              <p className="text-xs text-gray-400 mt-1">
                Based on your current debt and utilization data. Your actual score may differ.
              </p>
              <div className="mt-3 flex gap-2 flex-wrap">
                {highCount > 0 && (
                  <span className="text-xs px-2 py-1 bg-red-500/20 text-red-400 rounded-full">{highCount} issue{highCount > 1 ? 's' : ''}</span>
                )}
                {successCount > 0 && (
                  <span className="text-xs px-2 py-1 bg-green-500/20 text-green-400 rounded-full">{successCount} positive</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Score Factors */}
        <div className="bg-gray-800 border border-gray-700 rounded-2xl p-5">
          <h3 className="font-semibold text-white mb-4">Score Breakdown</h3>
          <div className="space-y-3">
            {SCORE_FACTORS.map(f => (
              <div key={f.label}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-gray-300">{f.label}</span>
                  <span className="text-gray-400">{f.weight}%</span>
                </div>
                <div className="h-1.5 bg-gray-700 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-500 rounded-full" style={{ width: `${f.weight}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-gray-800 border border-gray-700 rounded-xl p-3 text-center">
          <div className={`text-base font-bold ${utilization > 30 ? 'text-red-400' : 'text-green-400'}`}>{formatPercent(utilization)}</div>
          <div className="text-xs text-gray-400 mt-0.5">Utilization</div>
          <div className="text-xs text-gray-500">Target: &lt;30%</div>
        </div>
        <div className="bg-gray-800 border border-gray-700 rounded-xl p-3 text-center">
          <div className={`text-base font-bold ${debtToIncome > 36 ? 'text-amber-400' : 'text-green-400'}`}>{formatPercent(debtToIncome)}</div>
          <div className="text-xs text-gray-400 mt-0.5">Debt-to-Income</div>
          <div className="text-xs text-gray-500">Target: &lt;36%</div>
        </div>
        <div className="bg-gray-800 border border-gray-700 rounded-xl p-3 text-center">
          <div className={`text-base font-bold ${savingsRate < 10 ? 'text-red-400' : savingsRate < 20 ? 'text-amber-400' : 'text-green-400'}`}>{formatPercent(savingsRate)}</div>
          <div className="text-xs text-gray-400 mt-0.5">Savings Rate</div>
          <div className="text-xs text-gray-500">Target: &gt;20%</div>
        </div>
        <div className="bg-gray-800 border border-gray-700 rounded-xl p-3 text-center">
          <div className={`text-base font-bold ${expenseRatio > 80 ? 'text-red-400' : 'text-green-400'}`}>{formatPercent(expenseRatio)}</div>
          <div className="text-xs text-gray-400 mt-0.5">Expense Ratio</div>
          <div className="text-xs text-gray-500">Target: &lt;80%</div>
        </div>
      </div>

      {/* Debt Payoff Comparison */}
      {store.debts.length > 0 && (
        <div className="bg-gray-800 border border-gray-700 rounded-2xl p-5">
          <h3 className="font-semibold text-white mb-4">Debt Payoff Strategy Comparison</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <Zap size={16} className="text-blue-400" />
                <span className="text-sm font-semibold text-blue-400">Avalanche (Best for savings)</span>
              </div>
              <div className="text-xs text-gray-300 space-y-1">
                <div>Total interest: <strong className="text-amber-400">{formatCurrency(avPlan.reduce((s, p) => s + p.totalInterest, 0))}</strong></div>
                <div>Time to debt-free: <strong className="text-white">{monthsToString(Math.max(...avPlan.map(p => p.monthsToPayoff), 0))}</strong></div>
                <div className="text-gray-400 pt-1">Pay highest interest rate first</div>
              </div>
            </div>
            <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <Target size={16} className="text-purple-400" />
                <span className="text-sm font-semibold text-purple-400">Snowball (Best for motivation)</span>
              </div>
              <div className="text-xs text-gray-300 space-y-1">
                <div>Total interest: <strong className="text-amber-400">{formatCurrency(sbPlan.reduce((s, p) => s + p.totalInterest, 0))}</strong></div>
                <div>Time to debt-free: <strong className="text-white">{monthsToString(Math.max(...sbPlan.map(p => p.monthsToPayoff), 0))}</strong></div>
                <div className="text-gray-400 pt-1">Pay smallest balance first</div>
              </div>
            </div>
          </div>
          {avPlan.length > 0 && sbPlan.length > 0 && (
            <div className="mt-3 text-xs text-gray-400 text-center">
              Avalanche saves you <span className="text-green-400 font-semibold">{formatCurrency(sbPlan.reduce((s, p) => s + p.totalInterest, 0) - avPlan.reduce((s, p) => s + p.totalInterest, 0))}</span> in interest vs. Snowball
            </div>
          )}
        </div>
      )}

      {/* Insights List */}
      <div>
        <h3 className="font-semibold text-white mb-3 flex items-center gap-2">
          <Lightbulb size={18} className="text-amber-400" />
          Personalized Recommendations ({insights.length})
        </h3>
        <div className="space-y-3">
          {sorted.map(insight => {
            const cfg = typeConfig[insight.type];
            return (
              <div key={insight.id} className={`rounded-xl border p-4 ${cfg.border} ${cfg.bg}`}>
                <div className="flex items-start gap-3">
                  <div className={`mt-0.5 shrink-0 ${cfg.iconColor}`}>{cfg.icon}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 flex-wrap mb-1">
                      <span className="text-sm font-semibold text-white">{insight.title}</span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className={`text-xs px-2 py-0.5 rounded-full ${cfg.badge}`}>{insight.category}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${
                          insight.impact === 'high' ? 'bg-red-500/20 text-red-400' :
                          insight.impact === 'medium' ? 'bg-amber-500/20 text-amber-400' :
                          'bg-gray-600/50 text-gray-400'
                        }`}>{insight.impact} impact</span>
                      </div>
                    </div>
                    <p className="text-xs text-gray-400 leading-relaxed">{insight.description}</p>
                    {insight.action && (
                      <div className="mt-2 flex items-start gap-1.5">
                        <TrendingUp size={13} className="text-blue-400 mt-0.5 shrink-0" />
                        <p className="text-xs text-blue-300">{insight.action}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
