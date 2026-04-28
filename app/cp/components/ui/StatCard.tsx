import React from 'react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: React.ComponentType<{ className?: string }>;
  trend?: {
    value: number;
    label: string;
    positive?: boolean;
  };
  loading?: boolean;
  error?: boolean;
  onClick?: () => void;
  color?: 'blue' | 'green' | 'yellow' | 'red' | 'purple' | 'indigo';
}

export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  loading = false,
  error = false,
  onClick,
  color = 'blue'
}: StatCardProps) {
  const colorClasses = {
    blue: 'from-blue-400 to-blue-600',
    green: 'from-green-400 to-green-600',
    yellow: 'from-yellow-400 to-yellow-600',
    red: 'from-red-400 to-red-600',
    purple: 'from-purple-400 to-purple-600',
    indigo: 'from-indigo-400 to-indigo-600'
  };

  const textColorClasses = {
    blue: 'text-blue-400',
    green: 'text-green-400',
    yellow: 'text-yellow-400',
    red: 'text-red-400',
    purple: 'text-purple-400',
    indigo: 'text-indigo-400'
  };

  return (
    <div 
      className={`
        bg-gray-800/50 backdrop-blur-lg rounded-2xl border border-gray-700/50 shadow-xl p-6
        ${onClick ? 'cursor-pointer hover:bg-gray-800/70 hover:border-gray-600/70 transition-all duration-200' : ''}
        ${error ? 'border-red-500/50 bg-red-900/10' : ''}
        relative h-36
      `}
      onClick={onClick}
    >
      {/* Title - Top Left with more space */}
      <h3 className="text-sm font-medium text-gray-400 absolute top-4 left-4 right-20">{title}</h3>
      
      {/* Icon - Top Right */}
      {Icon && (
        <div className={`absolute top-4 right-4 p-4 rounded-xl bg-gradient-to-br ${colorClasses[color]}/20`}>
          <Icon className={`w-6 h-6 ${textColorClasses[color]}`} />
        </div>
      )}
      
      {/* Value - Centered under icon */}
      <div className="absolute top-20 right-4 left-4 flex justify-center">
        {loading ? (
          <div className="animate-pulse">
            <div className="h-8 bg-gray-700 rounded w-16"></div>
          </div>
        ) : error ? (
          <div className="text-red-400 text-2xl font-bold">Error</div>
        ) : (
          <div className={`text-2xl font-bold ${textColorClasses[color]}`}>
            {value}
          </div>
        )}
      </div>
      
      {/* Subtitle - Bottom center, smaller and darker */}
      {subtitle && !loading && !error && (
        <p className="text-xs text-gray-500 absolute bottom-3 left-4 right-4 text-center">{subtitle}</p>
      )}

      {/* Trend - Bottom Left */}
      {trend && (
        <div className="absolute bottom-3 left-4">
          <div className="flex items-center gap-2">
            <span className={`text-xs font-medium ${
              trend.positive ? 'text-green-400' : 'text-red-400'
            }`}>
              {trend.positive ? '+' : ''}{trend.value}%
            </span>
            <span className="text-xs text-gray-500">{trend.label}</span>
          </div>
        </div>
      )}
    </div>
  );
}
