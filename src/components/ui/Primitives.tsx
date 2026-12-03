import React from 'react';
import { X } from 'lucide-react';

export const StatusBadge: React.FC<{
  tone: 'green' | 'amber' | 'red' | 'blue' | 'purple' | 'neutral';
  label: string;
}> = ({ tone, label }) => {
  const styles: Record<typeof tone, string> = {
    green:
      'bg-[var(--accent-green-soft)] text-[var(--accent-green)] border-transparent',
    amber:
      'bg-[var(--accent-amber-soft)] text-[var(--accent-amber)] border-transparent',
    red: 'bg-[var(--accent-red-soft)] text-[var(--accent-red)] border-transparent',
    blue: 'bg-[var(--accent-blue-soft)] text-[var(--accent-blue)] border-transparent',
    purple:
      'bg-[var(--accent-purple-soft)] text-[var(--accent-purple)] border-transparent',
    neutral:
      'bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] border-[var(--border-subtle)]',
  };

  const dotColors: Record<typeof tone, string> = {
    green: 'bg-[var(--accent-green)]',
    amber: 'bg-[var(--accent-amber)]',
    red: 'bg-[var(--accent-red)]',
    blue: 'bg-[var(--accent-blue)]',
    purple: 'bg-[var(--accent-purple)]',
    neutral: 'bg-[var(--text-muted)]',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-tight whitespace-nowrap ${styles[tone]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dotColors[tone]}`} />
      {label}
    </span>
  );
};

export const ServiceTag: React.FC<{ label: string }> = ({ label }) => {
  const lower = label.toLowerCase();
  let cls = 'bg-[var(--bg-surface-muted)] text-[var(--text-secondary)]';
  if (lower.includes('seo')) cls = 'bg-[var(--accent-green-soft)] text-[var(--accent-green)]';
  else if (lower.includes('social')) cls = 'bg-[var(--accent-blue-soft)] text-[var(--accent-blue)]';
  else if (lower.includes('ads')) cls = 'bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]';
  else if (lower.includes('web')) cls = 'bg-[var(--accent-purple-soft)] text-[var(--accent-purple)]';
  else if (lower.includes('vid')) cls = 'bg-[var(--accent-red-soft)] text-[var(--accent-red)]';
  else if (lower.includes('brand')) cls = 'bg-amber-500/10 text-amber-700 dark:text-amber-300';
  else if (lower.includes('email')) cls = 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300';
  else if (lower.includes('content')) cls = 'bg-orange-500/10 text-orange-700 dark:text-orange-300';

  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${cls}`}
    >
      {label}
    </span>
  );
};

export const KpiCard: React.FC<{
  label: string;
  value: string | number;
  sub?: React.ReactNode;
  accent?: 'green' | 'blue' | 'purple' | 'amber' | 'red';
  icon?: React.ReactNode;
  onClick?: () => void;
}> = ({ label, value, sub, accent = 'green', icon, onClick }) => {
  const bars: Record<NonNullable<typeof accent>, string> = {
    green: 'bg-[var(--accent-green)]',
    blue: 'bg-[var(--accent-blue)]',
    purple: 'bg-[var(--accent-purple)]',
    amber: 'bg-[var(--accent-amber)]',
    red: 'bg-[var(--accent-red)]',
  };

  return (
    <div
      onClick={onClick}
      className={`surface-card relative overflow-hidden p-5 transition-all duration-200 ${
        onClick
          ? 'cursor-pointer hover:-translate-y-0.5 hover:border-[var(--border-strong)]'
          : ''
      }`}
    >
      <div className={`absolute top-0 right-0 left-0 h-[3px] ${bars[accent]}`} />
      <div className="flex items-start justify-between gap-2">
        <span className="text-[10.5px] font-semibold tracking-[0.14em] text-[var(--text-muted)] uppercase">
          {label}
        </span>
        {icon && (
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--bg-surface-muted)] text-[var(--text-secondary)]">
            {icon}
          </span>
        )}
      </div>
      <div className="font-editorial mt-2.5 text-[30px] leading-none font-bold tracking-tight text-[var(--text-primary)]">
        {value}
      </div>
      {sub && (
        <div className="mt-2.5 flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
          {sub}
        </div>
      )}
    </div>
  );
};

export const Card: React.FC<{
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  noPadding?: boolean;
  className?: string;
}> = ({ title, subtitle, action, children, noPadding = false, className = '' }) => (
  <section className={`surface-card overflow-hidden ${className}`}>
    {(title || action) && (
      <header className="hairline-b flex items-center justify-between gap-4 px-5 py-4">
        <div>
          {title && (
            <h3 className="text-[14px] font-semibold tracking-tight text-[var(--text-primary)]">
              {title}
            </h3>
          )}
          {subtitle && (
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">{subtitle}</p>
          )}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </header>
    )}
    <div className={noPadding ? '' : 'p-5'}>{children}</div>
  </section>
);

export const Button: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: 'primary' | 'outline' | 'ghost' | 'danger';
    size?: 'sm' | 'md';
  }
> = ({ variant = 'primary', size = 'md', className = '', children, ...props }) => {
  const variants = {
    primary:
      'bg-[var(--bg-invert)] text-[var(--text-invert)] hover:opacity-90 border border-transparent',
    outline:
      'bg-transparent text-[var(--text-primary)] border border-[var(--border-subtle)] hover:bg-[var(--bg-surface-hover)] hover:border-[var(--border-strong)]',
    ghost:
      'bg-transparent text-[var(--text-secondary)] border border-transparent hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]',
    danger:
      'bg-[var(--accent-red-soft)] text-[var(--accent-red)] border border-transparent hover:opacity-90',
  };

  const sizes = {
    sm: 'px-2.5 py-1.5 text-xs rounded-lg',
    md: 'px-4 py-2 text-[13px] rounded-xl',
  };

  return (
    <button
      {...props}
      className={`inline-flex cursor-pointer items-center justify-center gap-1.5 font-medium transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-45 ${variants[variant]} ${sizes[size]} ${className}`}
    >
      {children}
    </button>
  );
};

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  wide?: boolean;
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, wide = false, children }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`surface-card animate-view max-h-[88vh] w-full overflow-y-auto p-6 ${
          wide ? 'max-w-2xl' : 'max-w-lg'
        }`}
        style={{ boxShadow: 'var(--shadow-elevated)' }}
      >
        <div className="hairline-b mb-5 flex items-start justify-between gap-4 pb-4">
          <div>
            <h2 className="font-editorial text-xl font-bold text-[var(--text-primary)]">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-1 text-xs text-[var(--text-muted)]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] transition hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};

export const Drawer: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, children }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="animate-drawer hairline-l flex h-full w-full max-w-xl flex-col bg-[var(--bg-surface)]"
        style={{ boxShadow: 'var(--shadow-elevated)' }}
      >
        <header className="hairline-b flex items-start justify-between gap-4 px-6 py-5">
          <div>
            <h2 className="font-editorial text-xl font-bold text-[var(--text-primary)]">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] transition hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  );
};

export const FormField: React.FC<{
  label: string;
  children: React.ReactNode;
}> = ({ label, children }) => (
  <div className="space-y-1.5">
    <label className="block text-[10.5px] font-semibold tracking-[0.12em] text-[var(--text-muted)] uppercase">
      {label}
    </label>
    {children}
  </div>
);

export const inputCls =
  'w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition focus:border-[var(--text-primary)]';

export const ProgressBar: React.FC<{
  value: number;
  tone?: 'dark' | 'green' | 'blue' | 'amber' | 'red' | 'purple';
}> = ({ value, tone = 'dark' }) => {
  const clamped = Math.max(0, Math.min(100, value));
  const colors = {
    dark: 'bg-[var(--bg-invert)]',
    green: 'bg-[var(--accent-green)]',
    blue: 'bg-[var(--accent-blue)]',
    amber: 'bg-[var(--accent-amber)]',
    red: 'bg-[var(--accent-red)]',
    purple: 'bg-[var(--accent-purple)]',
  };
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-muted)]">
      <div
        className={`h-full rounded-full transition-all duration-500 ${colors[tone]}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
};

export const EmptyState: React.FC<{
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center py-10 text-center">
    {icon && (
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--bg-surface-muted)] text-[var(--text-muted)]">
        {icon}
      </div>
    )}
    <p className="text-sm font-semibold text-[var(--text-primary)]">{title}</p>
    {description && (
      <p className="mt-1 max-w-sm text-xs text-[var(--text-muted)]">{description}</p>
    )}
    {action && <div className="mt-4">{action}</div>}
  </div>
);
