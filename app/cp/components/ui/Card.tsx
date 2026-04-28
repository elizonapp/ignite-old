import React, { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  padding?: 'sm' | 'md' | 'lg';
  variant?: 'default' | 'elevated' | 'outlined';
  hover?: boolean;
}

export default function Card({
  children,
  className = '',
  padding = 'md',
  variant = 'default',
  hover = false
}: CardProps) {
  const paddingClasses = {
    sm: 'p-4',
    md: 'p-6',
    lg: 'p-8'
  };

  const variantClasses = {
    default: 'bg-gray-800/50 border border-gray-700/50',
    elevated: 'bg-gray-800/70 border border-gray-700/70 shadow-2xl',
    outlined: 'bg-transparent border-2 border-gray-600/50'
  };

  const hoverClasses = hover ? 'hover:bg-gray-800/70 hover:border-gray-600/70 transition-all duration-200' : '';

  return (
    <div 
      className={`
        ${variantClasses[variant]}
        ${paddingClasses[padding]}
        ${hoverClasses}
        backdrop-blur-lg rounded-2xl shadow-xl
        ${className}
      `}
    >
      {children}
    </div>
  );
}
