import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Info,
  ShieldAlert,
  X,
} from 'lucide-react';
import {useEffect} from 'react';

export interface PopupAction {
  label: string;
  onClick: () => void;
  primary?: boolean;
}

export interface ActionPopupData {
  severity: 'success' | 'warning' | 'error' | 'info';
  title: string;
  message: string;
  unlockedUrl?: string | null;
  actions?: PopupAction[];
}

interface ActionPopupModalProps {
  popup: ActionPopupData | null;
  onClose: () => void;
}

export function ActionPopupModal({popup, onClose}: ActionPopupModalProps) {
  useEffect(() => {
    if (!popup) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [popup, onClose]);

  if (!popup) return null;

  const renderIcon = () => {
    switch (popup.severity) {
      case 'success':
        return <CheckCircle2 className="h-5 w-5 text-[#4AD258] shrink-0" aria-hidden="true" />;
      case 'warning':
        return <AlertTriangle className="h-5 w-5 text-amber-300 shrink-0" aria-hidden="true" />;
      case 'error':
        return <ShieldAlert className="h-5 w-5 text-rose-400 shrink-0" aria-hidden="true" />;
      case 'info':
        return <Info className="h-5 w-5 text-[#4AD258] shrink-0" aria-hidden="true" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#000000]/85 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="action-popup-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-lg border border-[#4AD258]/70 bg-[#070B07] p-6 shadow-[0_0_32px_-6px_rgba(74,210,88,0.4)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {renderIcon()}
            <h3 id="action-popup-title" className="text-base font-semibold text-[#4AD258]">
              {popup.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close popup"
            className="rounded p-1 text-[#7FB884] hover:text-[#4AD258]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-[#C8ECC9]">{popup.message}</p>

        {popup.unlockedUrl && (
          <div className="mt-4 rounded-md border border-[#18381B] bg-[#020502] p-3">
            <div className="text-xs font-medium text-[#7FB884]">Unlocked Final File</div>
            <a
              href={popup.unlockedUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-1 inline-flex max-w-full items-center gap-1.5 font-mono text-xs text-[#4AD258] hover:underline"
            >
              <span className="truncate">{popup.unlockedUrl}</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </a>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5 border-t border-[#18381B] pt-4">
          {popup.actions?.map((act, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                onClose();
                act.onClick();
              }}
              className={
                act.primary
                  ? 'inline-flex items-center gap-1.5 rounded-md bg-[#4AD258] px-4 py-2 text-xs font-semibold text-[#000000] transition-colors hover:bg-[#5CE068] shadow-[0_0_16px_-4px_rgba(74,210,88,0.55)] whitespace-nowrap'
                  : 'inline-flex items-center gap-1.5 rounded-md border border-[#1E4722] bg-[#020502] px-3.5 py-2 text-xs font-medium text-[#9EE4A3] transition-colors hover:border-[#4AD258] whitespace-nowrap'
              }
            >
              <span>{act.label}</span>
              {act.primary && <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
            </button>
          ))}
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center rounded-md border border-[#1E4722] bg-[#020502] px-3.5 py-2 text-xs font-medium text-[#9EE4A3] hover:border-[#4AD258] whitespace-nowrap"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
