import React from 'react';
import { ToastProvider } from './Toast';
import { ErrorBoundary } from './ErrorBoundary';

/**
 * Higher-order component that wraps a React island with
 * ToastProvider + ErrorBoundary. Required because Astro
 * hydrates each `client:load` component as an independent tree.
 */
export function withProviders<P extends object>(
  WrappedComponent: React.ComponentType<P>
): React.FC<P> {
  const WithProviders: React.FC<P> = (props) => (
    <ToastProvider>
      <ErrorBoundary>
        <WrappedComponent {...props} />
      </ErrorBoundary>
    </ToastProvider>
  );

  WithProviders.displayName = `WithProviders(${WrappedComponent.displayName || WrappedComponent.name || 'Component'})`;

  return WithProviders;
}
