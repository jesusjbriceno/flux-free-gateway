import React, { useState, useEffect, useCallback, createContext, useContext } from 'react';
import { X, CheckCircle2, AlertTriangle, Info, XCircle } from 'lucide-react';

/* ────────────────────────────── Types ────────────────────────────── */

type ToastType = 'success' | 'error' | 'warning' | 'info';

interface ToastData {
  id: string;
  type: ToastType;
  message: string;
  duration?: number;
}

interface ToastContextValue {
  toast: (type: ToastType, message: string, duration?: number) => void;
  success: (message: string, duration?: number) => void;
  error: (message: string, duration?: number) => void;
  warning: (message: string, duration?: number) => void;
  info: (message: string, duration?: number) => void;
}

/* ────────────────────────────── Context ────────────────────────────── */

const ToastContext = createContext<ToastContextValue | null>(null);

export const useToast = (): ToastContextValue => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within <ToastProvider>');
  return ctx;
};

/* ────────────────────────────── Visual config ────────────────────────────── */

const iconMap: Record<ToastType, React.ReactNode> = {
  success: <CheckCircle2 size={20} strokeWidth={2.5} />,
  error:   <XCircle size={20} strokeWidth={2.5} />,
  warning: <AlertTriangle size={20} strokeWidth={2.5} />,
  info:    <Info size={20} strokeWidth={2.5} />,
};

const styleMap: Record<ToastType, string> = {
  success: 'border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400',
  error:   'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400',
  warning: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400',
  info:    'border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400',
};

const DEFAULT_DURATION = 4000;

/* ────────────────────────────── Single toast ────────────────────────────── */

const ToastItem = ({ toast: t, onDismiss }: { toast: ToastData; onDismiss: (id: string) => void }) => {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const duration = t.duration ?? DEFAULT_DURATION;
    const timer = setTimeout(() => {
      setExiting(true);
      setTimeout(() => onDismiss(t.id), 300);
    }, duration);
    return () => clearTimeout(timer);
  }, [t, onDismiss]);

  return (
    <div
      role="alert"
      className={`
        flex items-center gap-3 px-5 py-4 rounded-2xl border backdrop-blur-xl shadow-xl
        font-semibold text-sm max-w-md w-full
        transition-all duration-300 ease-out
        ${exiting ? 'opacity-0 translate-x-8 scale-95' : 'opacity-100 translate-x-0 scale-100'}
        ${styleMap[t.type]}
      `}
    >
      <span className="shrink-0">{iconMap[t.type]}</span>
      <span className="flex-1 leading-snug">{t.message}</span>
      <button
        onClick={() => {
          setExiting(true);
          setTimeout(() => onDismiss(t.id), 300);
        }}
        className="shrink-0 p-1 rounded-lg opacity-60 hover:opacity-100 transition-opacity"
        aria-label="Dismiss"
      >
        <X size={16} />
      </button>
    </div>
  );
};

/* ────────────────────────────── Provider ────────────────────────────── */

export const ToastProvider = ({ children }: { children: React.ReactNode }) => {
  const [toasts, setToasts] = useState<ToastData[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const toast = useCallback((type: ToastType, message: string, duration?: number) => {
    const id = crypto.randomUUID();
    setToasts(prev => [...prev, { id, type, message, duration }]);
  }, []);

  const value: ToastContextValue = {
    toast,
    success: (msg, dur) => toast('success', msg, dur),
    error:   (msg, dur) => toast('error', msg, dur),
    warning: (msg, dur) => toast('warning', msg, dur),
    info:    (msg, dur) => toast('info', msg, dur),
  };

  return (
    <ToastContext.Provider value={value}>
      {children}

      {/* Toast container — bottom-right, stacked */}
      <div className="fixed bottom-6 right-6 z-[9999] flex flex-col-reverse gap-3 pointer-events-auto">
        {toasts.map(t => (
          <ToastItem key={t.id} toast={t} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
};
