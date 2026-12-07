import React from 'react';
import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const ToastContainer: React.FC = () => {
  const { toasts } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div className="no-print fixed right-5 bottom-5 z-[999] flex flex-col gap-2">
      {toasts.map((t) => {
        const icon =
          t.tone === 'success' ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          ) : t.tone === 'warning' ? (
            <AlertTriangle className="h-4 w-4 text-amber-400" />
          ) : t.tone === 'error' ? (
            <XCircle className="h-4 w-4 text-rose-400" />
          ) : (
            <Info className="h-4 w-4 text-sky-400" />
          );

        return (
          <div
            key={t.id}
            className="animate-view flex items-center gap-2.5 rounded-xl bg-[#0e1015] px-4 py-3 text-[13px] font-medium text-[#fafafa] shadow-xl ring-1 ring-white/10"
          >
            {icon}
            <span>{t.message}</span>
          </div>
        );
      })}
    </div>
  );
};
