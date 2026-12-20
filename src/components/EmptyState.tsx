import type {LucideIcon} from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="mt-card flex flex-col items-center justify-center rounded-2xl px-6 py-12 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--mt-accent-soft)] text-[#0F8B8D] dark:text-[#22B0B2]">
        <Icon className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-[var(--mt-fg)]">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm text-[var(--mt-fg-muted)] leading-relaxed">
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 min-h-[44px] rounded-xl bg-[#0F8B8D] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0B6E70]"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
