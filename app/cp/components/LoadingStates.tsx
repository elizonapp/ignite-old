interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  color?: 'primary' | 'white' | 'gray';
}

export function LoadingSpinner({ size = 'md', color = 'primary' }: LoadingSpinnerProps) {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
  };

  const colorClasses = {
    primary: 'text-indigo-400',
    white: 'text-white',
    gray: 'text-gray-400',
  };

  return (
    <div className="flex justify-center items-center">
      <div className={`animate-spin rounded-full border-2 border-transparent border-t-current ${sizeClasses[size]} ${colorClasses[color]}`}>
        <span className="sr-only">Wird geladen...</span>
      </div>
    </div>
  );
}

interface LoadingStateProps {
  message?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function LoadingState({ message = 'Wird geladen...', size = 'lg' }: LoadingStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-12 space-y-4">
      <LoadingSpinner size={size} />
      <p className="text-gray-400 text-sm">{message}</p>
    </div>
  );
}

interface ErrorStateProps {
  error: string;
  onRetry?: () => void;
  retryCount?: number;
  maxRetries?: number;
}

export function ErrorState({ 
  error, 
  onRetry, 
  retryCount = 0, 
  maxRetries = 3
}: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-12 space-y-4">
      <div className="text-red-400 text-center">
        <svg className="w-12 h-12 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <h3 className="text-lg font-semibold mb-2">Fehler</h3>
        <p className="text-sm text-gray-400 mb-4">{error}</p>
        
        {/* Retry Status */}
        {retryCount > 0 && (
          <div className="mb-4 text-xs text-gray-500">
            Wiederholungsversuch {retryCount} von {maxRetries}
          </div>
        )}
        
        {/* Manual retry button */}
        {onRetry && (
          <button
            onClick={onRetry}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition-colors"
          >
            Erneut versuchen
          </button>
        )}
        
        {/* Reached max retries */}
        {retryCount >= maxRetries && onRetry && (
          <div className="space-y-2 mt-4">
            <div className="text-xs text-gray-500 mb-2">
              Maximale Wiederholungsversuche erreicht
            </div>
            <button
              onClick={onRetry}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition-colors"
            >
              Manuell erneut versuchen
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  description: string;
  actionText?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
}

export function EmptyState({ title, description, actionText, onAction, icon }: EmptyStateProps) {
  const defaultIcon = (
    <svg className="w-12 h-12 mx-auto mb-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-3m-13 0h3m-3 0l3-3m0 0l3 3M9 21V10a1 1 0 011-1h4a1 1 0 011 1v11" />
    </svg>
  );

  return (
    <div className="flex flex-col items-center justify-center py-12 space-y-4">
      <div className="text-gray-400 text-center">
        {icon || defaultIcon}
        <h3 className="text-lg font-semibold mb-2 text-gray-200">{title}</h3>
        <p className="text-sm text-gray-400 mb-4 max-w-md">{description}</p>
        {actionText && onAction && (
          <button
            onClick={onAction}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition-colors"
          >
            {actionText}
          </button>
        )}
      </div>
    </div>
  );
}