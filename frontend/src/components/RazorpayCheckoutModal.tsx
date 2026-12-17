import { useState } from 'react';
import { CreditCard, ShieldCheck, XCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { PaymentRecord } from '../types/api';

export interface OrderInfo {
  razorpayOrderId: string;
  razorpayKeyId: string;
  amountPaise: number;
  amountInr: number;
  currency: string;
  receiptNumber: string;
  teamCode: string;
  teamName: string;
  leaderName: string;
  leaderEmail: string;
  leaderMobile: string;
  mockMode: boolean;
}

interface Props {
  order: OrderInfo;
  onSuccess: (payment: PaymentRecord) => void;
  onFailure: (message: string) => void;
  onClose: () => void;
}

export function RazorpayCheckoutModal({ order, onSuccess, onFailure, onClose }: Props) {
  const [busy, setBusy] = useState(false);

  const handleMockAction = async (succeed: boolean) => {
    setBusy(true);
    try {
      const record = await apiRequest<PaymentRecord>('/payments/mock-complete', {
        method: 'POST',
        body: JSON.stringify({
          razorpayOrderId: order.razorpayOrderId,
          succeed,
          failureReason: succeed ? undefined : 'User simulated card/UPI decline in Test Mode',
        }),
      });
      if (succeed) {
        onSuccess(record);
      } else {
        onFailure(record.failureReason || 'Payment failed');
      }
    } catch (err: any) {
      onFailure(err.message || 'Payment verification failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="glass-panel crimson-gold-border w-full max-w-md rounded-2xl p-6 shadow-crimson-glow">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-doom-500/40 bg-[#050a08] p-1">
              <img src="/crest.png" alt="Crest" className="h-full w-full object-contain" />
            </div>
            <div>
              <h3 className="font-display text-sm font-bold tracking-wider text-white">
                RAZORPAY TEST CHECKOUT
              </h3>
              <p className="text-xs text-zinc-400">Order: {order.razorpayOrderId}</p>
            </div>
          </div>
          <span className="rounded-full border border-gold-500/40 bg-gold-500/10 px-2.5 py-0.5 text-[10px] font-bold tracking-widest text-gold-400">
            TEST MODE
          </span>
        </div>

        <div className="my-5 space-y-2 rounded-xl border border-zinc-800 bg-zinc-950/80 p-4 text-sm">
          <div className="flex justify-between">
            <span className="text-zinc-400">Team</span>
            <span className="font-semibold text-white">
              {order.teamName} ({order.teamCode})
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-400">Receipt</span>
            <span className="font-mono text-xs text-zinc-300">{order.receiptNumber}</span>
          </div>
          <div className="flex justify-between border-t border-zinc-800 pt-2 text-base">
            <span className="font-semibold text-zinc-300">Payable Total</span>
            <span className="font-display font-bold text-gold-400">
              {order.currency} {order.amountInr}.00
            </span>
          </div>
        </div>

        <p className="mb-4 text-xs text-zinc-400">
          Running in local Razorpay Test Sandbox. Signatures are generated &amp; verified server-side via HMAC-SHA256.
        </p>

        <div className="space-y-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={() => handleMockAction(true)}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-doom-600 via-emerald-500 to-gold-500 px-4 py-3 text-sm font-extrabold text-black shadow-doom-glow transition hover:brightness-110 disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
            Simulate Successful Payment ({order.currency} {order.amountInr})
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => handleMockAction(false)}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-crimson-600/50 bg-crimson-950/30 px-4 py-2.5 text-sm font-semibold text-crimson-300 transition hover:bg-crimson-900/40 disabled:opacity-50"
          >
            <XCircle className="h-4 w-4" />
            Simulate Payment Failure
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="w-full rounded-xl py-2 text-xs font-medium text-zinc-400 hover:text-zinc-200"
          >
            Cancel &amp; Pay Later from Dashboard
          </button>
        </div>

        <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-zinc-500">
          <ShieldCheck className="h-3.5 w-3.5 text-gold-500" />
          <span>256-bit TLS • Server-Side Signature Verification</span>
        </div>
      </div>
    </div>
  );
}
