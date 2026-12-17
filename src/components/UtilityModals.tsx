import React, { useMemo, useState } from 'react';
import {
  X,
  ArrowDownUp,
  CreditCard,
  Gift,
  Copy,
  Check,
  Link2,
  Shield,
  Sparkles,
  Lock,
  ScanFace,
  ExternalLink,
} from 'lucide-react';
import {
  HistoryTx,
  NOVA_NETWORKS,
  NovaToken,
  formatTokenAmount,
  formatUsd,
} from '../data/novaRegistry';
import { NovaWalletProfile, hashPin } from '../crypto/novaKeyring';
import { ChainTokenIcon, HalvingDialGraphic } from './ChainIcons';

/* ---------------- SWAP MODAL ---------------- */
export const SwapModal: React.FC<{
  tokens: NovaToken[];
  initialPaySymbol?: string;
  watchOnly?: boolean;
  onSwap: (fromSymbol: string, toSymbol: string, payAmount: number, receiveAmount: number) => void;
  onClose: () => void;
}> = ({ tokens, initialPaySymbol, watchOnly = false, onSwap, onClose }) => {
  const swappable = useMemo(
    () => tokens.filter((t) => t.enabled && t.priceUsd > 0),
    [tokens]
  );
  const [paySymbol, setPaySymbol] = useState<string>(initialPaySymbol || 'DOT');
  const [receiveSymbol, setReceiveSymbol] = useState<string>(
    initialPaySymbol === 'KSM' ? 'DOT' : 'KSM'
  );
  const [payAmountInput, setPayAmountInput] = useState('');

  const payToken = swappable.find((t) => t.symbol === paySymbol) || swappable[0];
  const receiveToken =
    swappable.find((t) => t.symbol === receiveSymbol && t.symbol !== payToken?.symbol) ||
    swappable.find((t) => t.symbol !== payToken?.symbol) ||
    swappable[0];

  const available = payToken
    ? payToken.holdings.reduce((s, h) => s + Math.max(0, h.balance - h.locked), 0)
    : 0;
  const payAmount = parseFloat(payAmountInput) || 0;
  const receiveAmount =
    payToken && receiveToken && receiveToken.priceUsd > 0
      ? (payAmount * payToken.priceUsd * 0.997) / receiveToken.priceUsd
      : 0;

  const canSwap =
    !watchOnly &&
    payAmount > 0 &&
    payAmount <= available &&
    payToken?.symbol !== receiveToken?.symbol;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-md bg-[#11131B] border border-white/10 rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-[17px] font-bold text-white">Cross-Chain Swap</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2">
          {/* Pay Box */}
          <div className="bg-[#181B26] border border-white/10 rounded-2xl p-3.5 space-y-2">
            <div className="flex justify-between text-xs text-slate-400">
              <span>Pay</span>
              <button
                onClick={() => setPayAmountInput(available > 0 ? available.toString() : '0')}
                className="hover:text-white tabular-nums"
              >
                Max: {formatTokenAmount(available)} {payToken?.symbol}
              </button>
            </div>
            <div className="flex items-center justify-between gap-3">
              <select
                value={payToken?.symbol}
                onChange={(e) => setPaySymbol(e.target.value)}
                className="bg-[#0F1118] border border-white/10 rounded-xl px-3 py-2 text-sm font-bold text-white focus:outline-none"
              >
                {swappable.map((t) => (
                  <option key={t.symbol} value={t.symbol}>
                    {t.symbol}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min="0"
                step="any"
                value={payAmountInput}
                onChange={(e) => setPayAmountInput(e.target.value)}
                placeholder="0"
                className="w-full bg-transparent text-right text-xl font-bold text-white placeholder-slate-600 focus:outline-none tabular-nums"
              />
            </div>
          </div>

          <div className="flex justify-center -my-1 relative z-10">
            <button
              onClick={() => {
                const prevPay = payToken.symbol;
                setPaySymbol(receiveToken.symbol);
                setReceiveSymbol(prevPay);
              }}
              className="w-9 h-9 rounded-full bg-[#1F2436] border border-white/15 flex items-center justify-center text-[#38BDF8] hover:bg-[#283047]"
            >
              <ArrowDownUp className="w-4 h-4" />
            </button>
          </div>

          {/* Receive Box */}
          <div className="bg-[#181B26] border border-white/10 rounded-2xl p-3.5 space-y-2">
            <div className="flex justify-between text-xs text-slate-400">
              <span>Receive (est.)</span>
              <span>Route: Hydration Omnipool</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <select
                value={receiveToken?.symbol}
                onChange={(e) => setReceiveSymbol(e.target.value)}
                className="bg-[#0F1118] border border-white/10 rounded-xl px-3 py-2 text-sm font-bold text-white focus:outline-none"
              >
                {swappable
                  .filter((t) => t.symbol !== payToken?.symbol)
                  .map((t) => (
                    <option key={t.symbol} value={t.symbol}>
                      {t.symbol}
                    </option>
                  ))}
              </select>
              <div className="text-right text-xl font-bold text-white tabular-nums">
                {receiveAmount > 0 ? formatTokenAmount(receiveAmount) : '0'}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-400 px-1 tabular-nums">
          <span>Slippage tolerance · Fee</span>
          <span className="text-slate-200">0.5% · 0.30% LP</span>
        </div>

        <button
          disabled={!canSwap}
          onClick={() => {
            if (!canSwap || !payToken || !receiveToken) return;
            onSwap(payToken.symbol, receiveToken.symbol, payAmount, receiveAmount);
            onClose();
          }}
          className="w-full h-[50px] bg-[#1B76FF] hover:bg-[#1563DB] disabled:bg-[#1A1D28] disabled:text-slate-500 text-white font-semibold rounded-2xl text-sm transition-colors"
        >
          {watchOnly
            ? 'Watch-only wallet cannot sign'
            : payAmount > available
            ? 'Insufficient transferable balance'
            : payAmount <= 0
            ? 'Enter swap amount'
            : `Swap ${payToken?.symbol} to ${receiveToken?.symbol}`}
        </button>
      </div>
    </div>
  );
};

/* ---------------- UTILITY ACTION SHEETS (Buy/Sell, Gift, Debit Card, Halving) ---------------- */
export const UtilityActionModal: React.FC<{
  mode: 'buy' | 'gift' | 'debit' | 'halving';
  tokens: NovaToken[];
  watchOnly?: boolean;
  onClose: () => void;
  onSimulateBuy: (symbol: string, usdAmount: number) => void;
  onCreateGift: (symbol: string, amount: number) => void;
  onOpenStaking: () => void;
  onToast: (msg: string) => void;
}> = ({
  mode,
  tokens,
  watchOnly = false,
  onClose,
  onSimulateBuy,
  onCreateGift,
  onOpenStaking,
  onToast,
}) => {
  const [buyToken, setBuyToken] = useState('DOT');
  const [usdAmount, setUsdAmount] = useState('50');
  const [provider, setProvider] = useState('Banxa');

  const [giftToken, setGiftToken] = useState('DOT');
  const [giftAmount, setGiftAmount] = useState('');
  const [generatedGiftCode, setGeneratedGiftCode] = useState<string | null>(null);
  const [cardFrozen, setCardFrozen] = useState(false);

  if (mode === 'halving') {
    return (
      <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
        <div className="w-full max-w-md bg-[#11131B] border border-white/10 rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[17px] font-bold text-white">DOT&apos;s First Halving</h3>
            <button onClick={onClose} className="text-slate-400 hover:text-white p-1">
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="bg-[#181B26] border border-white/10 rounded-2xl p-4 flex items-center justify-between">
            <div className="text-xs text-slate-300 leading-relaxed pr-3">
              Polkadot OpenGov enacted a 53% reduction in annual DOT issuance, capping net inflation and dynamically adjusting staking pool APYs.
            </div>
            <HalvingDialGraphic />
          </div>
          <button
            onClick={() => {
              onClose();
              onOpenStaking();
            }}
            className="w-full h-[48px] bg-[#1B76FF] hover:bg-[#1563DB] text-white font-semibold rounded-2xl text-sm transition-colors"
          >
            View Updated Staking APYs
          </button>
        </div>
      </div>
    );
  }

  if (mode === 'debit') {
    return (
      <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
        <div className="w-full max-w-md bg-[#11131B] border border-white/10 rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[17px] font-bold text-white">Nova Debit Card</h3>
            <button onClick={onClose} className="text-slate-400 hover:text-white p-1">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div
            className={`rounded-2xl p-5 bg-gradient-to-br from-[#3B82F6] via-[#2563EB] to-[#1E1B4B] border border-white/20 shadow-xl space-y-6 transition-opacity ${
              cardFrozen ? 'opacity-50' : ''
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-white tracking-wide">NOVA CARD</span>
              <span className="text-xs font-mono text-white/80">
                {cardFrozen ? 'FROZEN' : 'ACTIVE'}
              </span>
            </div>
            <div className="font-mono text-lg tracking-widest text-white">
              5412 •••• •••• 8841
            </div>
            <div className="flex items-center justify-between text-xs text-white/80">
              <span>Funded via DOT / USDC</span>
              <span className="font-semibold">Mastercard</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={() => {
                setCardFrozen(!cardFrozen);
                onToast(cardFrozen ? 'Debit Card unfrozen' : 'Debit Card frozen');
              }}
              className="h-[46px] bg-white/[0.08] hover:bg-white/[0.14] text-white font-semibold rounded-2xl text-xs transition-colors"
            >
              {cardFrozen ? 'Unfreeze Card' : 'Freeze Card'}
            </button>
            <button
              onClick={() => {
                onToast('Top-up initiated from Polkadot Asset Hub');
                onClose();
              }}
              className="h-[46px] bg-[#1B76FF] hover:bg-[#1563DB] text-white font-semibold rounded-2xl text-xs transition-colors"
            >
              Top Up Card
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'gift') {
    const tok = tokens.find((t) => t.symbol === giftToken);
    const available = tok
      ? tok.holdings.reduce((s, h) => s + Math.max(0, h.balance - h.locked), 0)
      : 0;
    const amt = parseFloat(giftAmount) || 0;
    return (
      <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
        <div className="w-full max-w-md bg-[#11131B] border border-white/10 rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Gift className="w-5 h-5 text-[#38BDF8]" />
              <h3 className="text-[17px] font-bold text-white">Create Nova Gift</h3>
            </div>
            <button onClick={onClose} className="text-slate-400 hover:text-white p-1">
              <X className="w-5 h-5" />
            </button>
          </div>

          {generatedGiftCode ? (
            <div className="space-y-4">
              <p className="text-xs text-slate-300">
                Share this gift link with anyone — they can claim {amt} {giftToken} directly into Nova Wallet.
              </p>
              <div className="bg-[#181B26] border border-white/10 rounded-2xl p-3.5 font-mono text-xs text-[#38BDF8] break-all">
                {generatedGiftCode}
              </div>
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(generatedGiftCode).catch(() => {});
                  onToast('Gift link copied');
                }}
                className="w-full h-[48px] bg-[#1B76FF] hover:bg-[#1563DB] text-white font-semibold rounded-2xl text-sm flex items-center justify-center gap-2"
              >
                <Copy className="w-4 h-4" />
                <span>Copy Gift Link</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                {['DOT', 'KSM', 'MYTH'].map((sym) => (
                  <button
                    key={sym}
                    onClick={() => setGiftToken(sym)}
                    className={`flex-1 py-2.5 rounded-xl text-xs font-semibold border transition-colors ${
                      giftToken === sym
                        ? 'bg-[#1B76FF]/20 border-[#1B76FF] text-white'
                        : 'bg-[#181B26] border-white/[0.06] text-slate-400'
                    }`}
                  >
                    {sym}
                  </button>
                ))}
              </div>
              <div className="bg-[#181B26] border border-white/10 rounded-2xl p-3.5">
                <div className="flex justify-between text-xs text-slate-400 mb-1">
                  <span>Gift Amount</span>
                  <span className="tabular-nums">
                    Available: {formatTokenAmount(available)} {giftToken}
                  </span>
                </div>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={giftAmount}
                  onChange={(e) => setGiftAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full bg-transparent text-xl font-bold text-white placeholder-slate-600 focus:outline-none tabular-nums"
                />
              </div>
              <button
                disabled={watchOnly || amt <= 0 || amt > available}
                onClick={() => {
                  if (watchOnly) return;
                  onCreateGift(giftToken, amt);
                  setGeneratedGiftCode(
                    `https://novawallet.app/gift#token=${giftToken}&amt=${amt}&code=${Math.random()
                      .toString(36)
                      .slice(2, 10)
                      .toUpperCase()}`
                  );
                }}
                className="w-full h-[48px] bg-[#1B76FF] hover:bg-[#1563DB] disabled:bg-[#1A1D28] disabled:text-slate-500 text-white font-semibold rounded-2xl text-sm transition-colors"
              >
                {watchOnly ? 'Watch-only wallet cannot sign' : 'Wrap Gift Voucher'}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // mode === 'buy'
  const selectedTok = tokens.find((t) => t.symbol === buyToken);
  const parsedUsd = parseFloat(usdAmount) || 0;
  const estTokens = selectedTok && selectedTok.priceUsd > 0 ? parsedUsd / selectedTok.priceUsd : 0;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-md bg-[#11131B] border border-white/10 rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-[#38BDF8]" />
            <h3 className="text-[17px] font-bold text-white">Buy / Sell Crypto</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {['DOT', 'KSM', 'HDX'].map((sym) => (
            <button
              key={sym}
              onClick={() => setBuyToken(sym)}
              className={`py-2.5 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 ${
                buyToken === sym
                  ? 'bg-[#1B76FF]/20 border-[#1B76FF] text-white'
                  : 'bg-[#181B26] border-white/[0.06] text-slate-400'
              }`}
            >
              <ChainTokenIcon symbolOrId={sym} size={18} />
              <span>{sym}</span>
            </button>
          ))}
        </div>

        <div className="bg-[#181B26] border border-white/10 rounded-2xl p-3.5 space-y-1">
          <div className="flex justify-between text-xs text-slate-400">
            <span>Spend (USD)</span>
            <span className="tabular-nums">
              ≈ {formatTokenAmount(estTokens)} {buyToken}
            </span>
          </div>
          <input
            type="number"
            min="10"
            value={usdAmount}
            onChange={(e) => setUsdAmount(e.target.value)}
            className="w-full bg-transparent text-2xl font-bold text-white focus:outline-none tabular-nums"
          />
        </div>

        <div className="flex items-center gap-2">
          {['Banxa', 'MoonPay', 'Transak'].map((p) => (
            <button
              key={p}
              onClick={() => setProvider(p)}
              className={`flex-1 py-2 rounded-xl text-xs font-medium border ${
                provider === p
                  ? 'bg-white/15 border-white/25 text-white'
                  : 'bg-[#181B26] border-white/[0.06] text-slate-400'
              }`}
            >
              {p}
            </button>
          ))}
        </div>

        <button
          disabled={parsedUsd <= 0}
          onClick={() => {
            onSimulateBuy(buyToken, parsedUsd);
            onClose();
          }}
          className="w-full h-[50px] bg-[#1B76FF] hover:bg-[#1563DB] disabled:bg-[#1A1D28] text-white font-semibold rounded-2xl text-sm transition-colors"
        >
          Buy {buyToken} via {provider}
        </button>
      </div>
    </div>
  );
};

/* ---------------- WALLETCONNECT MODAL ---------------- */
export const WalletConnectModal: React.FC<{
  wallet: NovaWalletProfile;
  onClose: () => void;
  onToast: (msg: string) => void;
}> = ({ wallet, onClose, onToast }) => {
  const [wcUri, setWcUri] = useState('');
  const [sessions, setSessions] = useState<string[]>([
    'Hydration Omnipool · Polkadot & EVM',
  ]);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-md bg-[#11131B] border border-white/10 rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Link2 className="w-5 h-5 text-[#1B76FF]" />
            <h3 className="text-[17px] font-bold text-white">WalletConnect</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2">
          <label className="text-xs text-slate-400 block">
            Paste WalletConnect v2 pairing URI (wc:...)
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={wcUri}
              onChange={(e) => setWcUri(e.target.value)}
              placeholder="wc:7b94...2@2?relay-protocol=irn"
              className="flex-1 bg-[#181B26] border border-white/10 focus:border-[#1B76FF] rounded-xl px-3.5 py-2.5 text-xs font-mono text-white placeholder-slate-500 focus:outline-none"
            />
            <button
              disabled={!wcUri.trim().startsWith('wc:')}
              onClick={() => {
                setSessions((prev) => [`Custom dApp (${wcUri.slice(0, 14)}...)`, ...prev]);
                setWcUri('');
                onToast(`Paired ${wallet.name} via WalletConnect`);
              }}
              className="px-4 rounded-xl bg-[#1B76FF] disabled:bg-[#1A1D28] disabled:text-slate-500 text-white text-xs font-semibold"
            >
              Pair
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Active Sessions ({sessions.length})
          </div>
          {sessions.map((s) => (
            <div
              key={s}
              className="bg-[#181B26] border border-white/[0.06] rounded-xl px-3.5 py-2.5 flex items-center justify-between"
            >
              <div className="flex items-center gap-2 text-xs text-white">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                <span>{s}</span>
              </div>
              <button
                onClick={() => {
                  setSessions((prev) => prev.filter((item) => item !== s));
                  onToast('Session disconnected');
                }}
                className="text-xs text-rose-400 hover:text-rose-300"
              >
                Disconnect
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ---------------- TX DETAIL MODAL ---------------- */
export const TxDetailModal: React.FC<{
  tx: HistoryTx;
  onClose: () => void;
  onToast: (msg: string) => void;
}> = ({ tx, onClose, onToast }) => {
  const [copied, setCopied] = useState(false);
  const net = NOVA_NETWORKS.find((n) => n.id === tx.networkId);
  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-md bg-[#11131B] border border-white/10 rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-[17px] font-bold text-white">Extrinsic Details</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="bg-[#181B26] border border-white/[0.07] rounded-2xl p-4 text-center space-y-1">
          <div className="text-xs text-emerald-400 font-semibold uppercase tracking-wider">
            Finalized · {tx.type}
          </div>
          <div className="text-2xl font-bold text-white tabular-nums">
            {tx.direction === 'in' ? '+' : '-'}
            {formatTokenAmount(tx.amount)} {tx.symbol}
          </div>
          <div className="text-xs text-slate-400 tabular-nums">
            {formatUsd(tx.usdValue)} · {tx.dateGroup} at {tx.time}
          </div>
        </div>

        <div className="bg-[#181B26] border border-white/[0.06] rounded-2xl p-3.5 space-y-2.5 text-xs">
          <div className="flex justify-between">
            <span className="text-slate-400">Network</span>
            <span className="text-white font-semibold">{net?.name || tx.networkId}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-slate-400 shrink-0">
              {tx.direction === 'in' ? 'From' : 'To'}
            </span>
            <span className="text-slate-200 font-mono truncate">{tx.counterparty}</span>
          </div>
          <div className="flex justify-between items-center gap-4">
            <span className="text-slate-400 shrink-0">Extrinsic Hash</span>
            <button
              onClick={() => {
                navigator.clipboard?.writeText(tx.extrinsicHash).catch(() => {});
                setCopied(true);
                onToast('Extrinsic hash copied');
                setTimeout(() => setCopied(false), 1600);
              }}
              className="inline-flex items-center gap-1 font-mono text-[#38BDF8] truncate"
            >
              <span className="truncate">{tx.extrinsicHash}</span>
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        <button
          onClick={() => {
            onToast(`Viewing ${net?.name || 'Subscan'} explorer record`);
            onClose();
          }}
          className="w-full h-[46px] bg-white/[0.08] hover:bg-white/[0.14] text-white font-semibold rounded-2xl text-xs flex items-center justify-center gap-1.5"
        >
          <ExternalLink className="w-4 h-4" />
          <span>Inspect on Subscan</span>
        </button>
      </div>
    </div>
  );
};

/* ---------------- PIN LOCK / SET MODAL ---------------- */
export const PinModal: React.FC<{
  mode: 'set' | 'unlock';
  expectedPinHash: string | null;
  biometricEnabled: boolean;
  onSetPin: (hash: string) => void;
  onUnlock: () => void;
  onClose?: () => void;
}> = ({ mode, expectedPinHash, biometricEnabled, onSetPin, onUnlock, onClose }) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const handleDigit = async (digit: string) => {
    setError('');
    const next = (pin + digit).slice(0, 4);
    setPin(next);
    if (next.length === 4) {
      const hashed = await hashPin(next);
      if (mode === 'set') {
        onSetPin(hashed);
        onClose?.();
      } else {
        if (!expectedPinHash || hashed === expectedPinHash) {
          onUnlock();
        } else {
          setError('Incorrect PIN code');
          setPin('');
        }
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#090A0F]/98 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-xs bg-[#11131B] border border-white/10 rounded-3xl p-6 text-center space-y-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="w-6" />
          <div className="w-11 h-11 rounded-2xl bg-[#1B76FF]/15 flex items-center justify-center text-[#38BDF8]">
            {mode === 'set' ? <Shield className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
          </div>
          {onClose ? (
            <button onClick={onClose} className="text-slate-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
          ) : (
            <div className="w-6" />
          )}
        </div>

        <div>
          <h3 className="text-lg font-bold text-white">
            {mode === 'set' ? 'Set 4-Digit PIN' : 'Unlock NovaWallet'}
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            {mode === 'set'
              ? 'Protect extrinsic signing and app access'
              : 'Enter your 4-digit security PIN'}
          </p>
        </div>

        <div className="flex justify-center gap-3">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className={`w-3.5 h-3.5 rounded-full border transition-colors ${
                pin.length > i
                  ? 'bg-[#1B76FF] border-[#1B76FF]'
                  : 'border-slate-600 bg-transparent'
              }`}
            />
          ))}
        </div>

        {error && <div className="text-xs text-rose-400">{error}</div>}

        <div className="grid grid-cols-3 gap-2.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
            <button
              key={d}
              onClick={() => handleDigit(d)}
              className="h-12 rounded-2xl bg-white/[0.06] hover:bg-white/[0.12] text-lg font-semibold text-white tabular-nums"
            >
              {d}
            </button>
          ))}
          {mode === 'unlock' && biometricEnabled ? (
            <button
              onClick={onUnlock}
              title="Biometric Unlock"
              className="h-12 rounded-2xl bg-[#1B76FF]/15 hover:bg-[#1B76FF]/25 flex items-center justify-center text-[#38BDF8]"
            >
              <ScanFace className="w-5 h-5" />
            </button>
          ) : (
            <div />
          )}
          <button
            onClick={() => handleDigit('0')}
            className="h-12 rounded-2xl bg-white/[0.06] hover:bg-white/[0.12] text-lg font-semibold text-white tabular-nums"
          >
            0
          </button>
          <button
            onClick={() => setPin((p) => p.slice(0, -1))}
            className="h-12 rounded-2xl bg-white/[0.04] hover:bg-white/[0.09] text-xs font-semibold text-slate-300"
          >
            Del
          </button>
        </div>
      </div>
    </div>
  );
};
