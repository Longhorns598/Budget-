interface Props {
  title: string;
  value: string;
  subtitle?: string;
  icon: React.ReactNode;
  color: 'green' | 'red' | 'blue' | 'purple' | 'amber' | 'cyan';
  trend?: { value: string; positive: boolean };
}

const colorMap = {
  green: 'bg-green-500/10 text-green-400 border-green-500/20',
  red: 'bg-red-500/10 text-red-400 border-red-500/20',
  blue: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  purple: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
  amber: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  cyan: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
};

const iconBg = {
  green: 'bg-green-500/20',
  red: 'bg-red-500/20',
  blue: 'bg-blue-500/20',
  purple: 'bg-purple-500/20',
  amber: 'bg-amber-500/20',
  cyan: 'bg-cyan-500/20',
};

export default function StatCard({ title, value, subtitle, icon, color, trend }: Props) {
  return (
    <div className={`rounded-2xl border p-5 ${colorMap[color]} bg-opacity-10`}>
      <div className="flex items-start justify-between mb-3">
        <div className={`p-2.5 rounded-xl ${iconBg[color]}`}>{icon}</div>
        {trend && (
          <span className={`text-xs font-medium px-2 py-1 rounded-full ${trend.positive ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
            {trend.positive ? '↑' : '↓'} {trend.value}
          </span>
        )}
      </div>
      <div className="text-2xl font-bold text-white mb-1">{value}</div>
      <div className="text-sm text-gray-400">{title}</div>
      {subtitle && <div className="text-xs text-gray-500 mt-1">{subtitle}</div>}
    </div>
  );
}
