import React from 'react';
import { AlertCircle } from 'lucide-react';
import Button from './Button';

/**
 * Standard inline error banner with optional retry action.
 */
export function ErrorMessage({
  title = 'Something went wrong',
  message = 'Unable to load this section right now.',
  onRetry,
}) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50/80 p-4 text-rose-900 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
        <div>
          <h3 className="text-sm font-semibold">{title}</h3>
          <p className="mt-0.5 text-sm text-rose-700">{message}</p>
        </div>
      </div>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  );
}

export default ErrorMessage;
