import React from 'react';
import Badge from './Badge';

interface StatusIndicatorProps {
  status: string;
  className?: string;
}

export default function StatusIndicator({ status, className = '' }: StatusIndicatorProps) {
  const getStatusConfig = (status: string) => {
    const normalizedStatus = status.toLowerCase();
    
    switch (normalizedStatus) {
      case 'active':
      case 'aktiv':
      case 'online':
      case 'running':
        return {
          label: 'Aktiv',
          variant: 'success' as const,
          dotColor: 'bg-green-400'
        };
      
      case 'pending':
      case 'ausstehend':
      case 'waiting':
      case 'processing':
        return {
          label: 'Ausstehend',
          variant: 'warning' as const,
          dotColor: 'bg-yellow-400'
        };
      
      case 'suspended':
      case 'gesperrt':
      case 'offline':
      case 'stopped':
        return {
          label: 'Gesperrt',
          variant: 'danger' as const,
          dotColor: 'bg-red-400'
        };
      
      case 'cancelled':
      case 'storniert':
      case 'cancelled':
        return {
          label: 'Storniert',
          variant: 'default' as const,
          dotColor: 'bg-gray-400'
        };
      
      case 'expired':
      case 'abgelaufen':
      case 'expired':
        return {
          label: 'Abgelaufen',
          variant: 'danger' as const,
          dotColor: 'bg-red-500'
        };
      
      case 'verified':
      case 'verifiziert':
        return {
          label: 'Verifiziert',
          variant: 'success' as const,
          dotColor: 'bg-green-400'
        };
      
      case 'unverified':
      case 'nicht verifiziert':
        return {
          label: 'Nicht verifiziert',
          variant: 'warning' as const,
          dotColor: 'bg-yellow-400'
        };
      
      default:
        return {
          label: status,
          variant: 'default' as const,
          dotColor: 'bg-gray-400'
        };
    }
  };

  const config = getStatusConfig(status);

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <div className={`w-2 h-2 rounded-full ${config.dotColor} animate-pulse`}></div>
      <Badge variant={config.variant} size="sm">
        {config.label}
      </Badge>
    </div>
  );
}
