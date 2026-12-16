import {FormEvent, useEffect, useState} from 'react';
import {PlusCircle, X} from 'lucide-react';
import {
  convertToUsd,
  CurrencyCode,
  formatUsd,
  SUPPORTED_CURRENCIES,
} from '../protocol/escrowEngine';

interface AddFundsModalProps {
  open: boolean;
  currentBalanceUsd: number;
  onAddFunds: (amount: number, currency: CurrencyCode) => void;
  onClose: () => void;
}

export function AddFundsModal({
  open,
  currentBalanceUsd,
  onAddFunds,
  onClose,
}: AddFundsModalProps) {
  const [amountInput, setAmountInput] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>('USD');

  useEffect(() => {
    if (!open) return;
    setAmountInput('');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const parsed = Number(amountInput);
  const usdEquivalent = Number.isFinite(parsed) && parsed > 0 ? convertToUsd(parsed, currency) : 0;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    onAddFunds(parsed, currency);
    setAmountInput('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#000000]/85 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-funds-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-lg border border-[#4AD258]/70 bg-[#070B07] p-6 shadow-[0_0_32px_-6px_rgba(74,210,88,0.4)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#18381B] pb-4">
          <div className="flex items-center gap-2.5">
            <PlusCircle className="h-5 w-5 text-[#4AD258] shrink-0" aria-hidden="true" />
            <h3 id="add-funds-title" className="text-base font-semibold text-[#4AD258]">
              Add Funds to Client Account
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close add funds modal"
            className="rounded p-1 text-[#7FB884] hover:text-[#4AD258]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 flex items-center justify-between rounded-md border border-[#18381B] bg-[#020502] px-4 py-3 text-xs">
          <span className="text-[#7FB884]">Current Client Balance</span>
          <span className="font-mono text-sm font-semibold text-emerald-400 tabular-nums">
            {formatUsd(currentBalanceUsd)}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="deposit-amount" className="block text-xs font-medium text-[#9EE4A3]">
                Amount
              </label>
              <input
                id="deposit-amount"
                type="number"
                step="0.01"
                min="0.01"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="e.g. 2500"
                className="mt-1.5 w-full rounded-md border border-[#18381B] bg-[#020502] px-3 py-2 font-mono text-sm text-[#E4F7E5] placeholder:text-[#518456] tabular-nums focus:border-[#4AD258] focus:outline-none"
                required
              />
            </div>

            <div>
              <label htmlFor="deposit-currency" className="block text-xs font-medium text-[#9EE4A3]">
                Currency
              </label>
              <select
                id="deposit-currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="mt-1.5 w-full rounded-md border border-[#18381B] bg-[#020502] px-3 py-2 font-mono text-sm text-[#E4F7E5] focus:border-[#4AD258] focus:outline-none"
              >
                {SUPPORTED_CURRENCIES.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-md border border-[#18381B] bg-[#020502] px-4 py-2.5 text-xs">
            <span className="text-[#7FB884]">USD Credit</span>
            <span className="font-mono font-semibold text-sky-400 tabular-nums">
              +{formatUsd(usdEquivalent)}
            </span>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-[#1E4722] bg-[#020502] px-4 py-2 text-xs font-medium text-[#9EE4A3] hover:border-[#4AD258]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-md bg-[#4AD258] px-4 py-2 text-xs font-semibold text-[#000000] hover:bg-[#5CE068] shadow-[0_0_16px_-4px_rgba(74,210,88,0.55)]"
            >
              <PlusCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Deposit Funds</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
