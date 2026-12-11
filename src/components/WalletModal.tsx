import { useEffect, useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import { formatInr } from '../lib/format';
import type { WalletState } from '../types/trading';

interface WalletModalProps {
  isOpen: boolean;
  wallet: WalletState;
  investedMargin: number;
  onClose: () => void;
  onDeposit: (amount: number) => { ok: boolean; message?: string; error?: string };
  onWithdraw: (amount: number) => { ok: boolean; message?: string; error?: string };
  onResetAccount: () => void;
}

export function WalletModal({
  isOpen,
  wallet,
  investedMargin,
  onClose,
  onDeposit,
  onWithdraw,
  onResetAccount,
}: WalletModalProps) {
  const [amountInput, setAmountInput] = useState<string>('500');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  function handleDeposit(amount: number) {
    const res = onDeposit(amount);
    if (res.ok) {
      setFeedback({ type: 'success', text: res.message ?? 'Funds added.' });
    } else {
      setFeedback({ type: 'error', text: res.error ?? 'Invalid deposit amount.' });
    }
  }

  function handleWithdraw() {
    const parsed = parseFloat(amountInput);
    const res = onWithdraw(parsed);
    if (res.ok) {
      setFeedback({ type: 'success', text: res.message ?? 'Withdrawal completed.' });
    } else {
      setFeedback({ type: 'error', text: res.error ?? 'Invalid withdrawal amount.' });
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wallet-modal-title"
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-200 rounded-2xl w-full max-w-md overflow-hidden shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 id="wallet-modal-title" className="font-display text-lg font-bold text-slate-950">
            Trading Wallet
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close wallet dialog"
            className="p-2 -mr-2 text-slate-500 hover:text-slate-900 rounded-lg min-h-[40px] min-w-[40px] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Balance Summary */}
          <div className="grid grid-cols-2 gap-4 pb-4 border-b border-slate-100">
            <div>
              <p className="text-xs text-slate-500">Available to Trade</p>
              <p
                data-testid="wallet-available-balance"
                className="font-mono tabular-nums text-2xl font-bold text-slate-950 mt-0.5"
              >
                {formatInr(wallet.availableBalance)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-500">In Positions &amp; Orders</p>
              <p className="font-mono tabular-nums text-lg font-semibold text-slate-700 mt-1">
                {formatInr(investedMargin + wallet.reservedBalance)}
              </p>
            </div>
          </div>

          {/* Quick Deposit Presets */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-700">Quick Recharge</p>
            <div className="grid grid-cols-3 gap-2">
              {[500, 1000, 5000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleDeposit(preset)}
                  className="min-h-[42px] px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-900 hover:text-white hover:border-slate-900 font-mono tabular-nums text-sm font-semibold text-slate-900 transition-colors"
                >
                  +₹{preset.toLocaleString('en-IN')}
                </button>
              ))}
            </div>
          </div>

          {/* Custom Deposit / Withdraw */}
          <div className="space-y-2">
            <label htmlFor="wallet-amount-input" className="block text-xs font-semibold text-slate-700">
              Custom Amount (₹)
            </label>
            <input
              id="wallet-amount-input"
              type="number"
              min={10}
              max={100000}
              value={amountInput}
              onChange={(e) => {
                setAmountInput(e.target.value);
                setFeedback(null);
              }}
              className="w-full h-11 px-3 font-mono tabular-nums text-base font-semibold bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
            />
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => handleDeposit(parseFloat(amountInput))}
                className="min-h-[44px] px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold rounded-lg transition-colors"
              >
                Add Funds
              </button>
              <button
                type="button"
                onClick={handleWithdraw}
                className="min-h-[44px] px-4 py-2 border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-sm font-semibold rounded-lg transition-colors"
              >
                Withdraw
              </button>
            </div>
          </div>

          {feedback && (
            <div
              role="status"
              className={`px-3 py-2.5 rounded-lg text-xs font-medium ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-rose-50 text-rose-800 border border-rose-200'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {/* Demo Account Reset */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Start fresh with ₹2,500.00</span>
            <button
              type="button"
              onClick={() => {
                onResetAccount();
                setFeedback({ type: 'success', text: 'Demo account reset to ₹2,500.00.' });
              }}
              className="inline-flex items-center gap-1.5 font-semibold text-slate-700 hover:text-slate-950 py-1 px-2 rounded hover:bg-slate-100 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Reset Account
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
