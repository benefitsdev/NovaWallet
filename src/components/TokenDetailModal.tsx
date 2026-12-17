import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  ArrowLeftRight,
  CreditCard,
  ChevronDown,
  SlidersHorizontal,
} from 'lucide-react';
import {
  HistoryTx,
  NOVA_NETWORKS,
  NovaToken,
  formatPrice,
  formatTokenAmount,
  formatUsd,
} from '../data/novaRegistry';
import { ChainTokenIcon } from './ChainIcons';

interface TokenDetailModalProps {
  token: NovaToken;
  history: HistoryTx[];
  hideBalances: boolean;
  onClose: () => void;
  onSend: (tokenSymbol: string) => void;
  onReceive: (tokenSymbol: string) => void;
  onSwap: (tokenSymbol: string) => void;
  onBuySell: () => void;
  onSelectTx: (tx: HistoryTx) => void;
}

const TIMEFRAMES: ('1D' | '7D' | '30D' | '1Y' | 'All')[] = ['1D', '7D', '30D', '1Y', 'All'];

export const TokenDetailModal: React.FC<TokenDetailModalProps> = ({
  token,
  history,
  hideBalances,
  onClose,
  onSend,
  onReceive,
  onSwap,
  onBuySell,
  onSelectTx,
}) => {
  const [timeframe, setTimeframe] = useState<'1D' | '7D' | '30D' | '1Y' | 'All'>('1D');
  const [showBreakdown, setShowBreakdown] = useState(false);

  const primaryHolding = token.holdings.find((h) => h.balance > 0) || token.holdings[0];
  const primaryNetwork = NOVA_NETWORKS.find((n) => n.id === primaryHolding?.networkId);

  const totalBalance = token.holdings.reduce((s, h) => s + h.balance, 0);
  const totalLocked = token.holdings.reduce((s, h) => s + h.locked, 0);
  const transferable = Math.max(0, totalBalance - totalLocked);
  const totalUsd = totalBalance * token.priceUsd;

  const series = useMemo(() => {
    if (token.chartSeries?.[timeframe]) return token.chartSeries[timeframe];
    if (token.priceUsd <= 0) {
      return [0, 0, 0, 0, 0, 0, 0];
    }
    const p = token.priceUsd;
    const multipliers =
      timeframe === '1D'
        ? [0.985, 0.982, 0.991, 0.988, 0.996, 1.004, 0.997, 1.0]
        : timeframe === '7D'
        ? [0.94, 0.96, 0.95, 0.98, 0.97, 0.99, 1.0]
        : [0.85, 0.9, 0.88, 0.95, 1.02, 0.98, 1.0];
    return multipliers.map((m) => p * m);
  }, [token, timeframe]);

  const { svgPath, ticks } = useMemo(() => {
    const min = Math.min(...series);
    const max = Math.max(...series);
    const width = 300;
    const height = 110;
    if (max === 0 && min === 0) {
      const midY = (height / 2).toFixed(1);
      return {
        svgPath: `M 0,${midY} L ${width},${midY}`,
        ticks: [0, 0, 0, 0],
      };
    }
    const span = max - min || max * 0.05 || 1;
    const pts = series.map((v, i) => {
      const x = (i / Math.max(1, series.length - 1)) * width;
      const y = height - ((v - min) / span) * (height - 16) - 8;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    const path = `M ${pts.join(' L ')}`;
    const t = [max, min + span * 0.66, min + span * 0.33, min];
    return { svgPath: path, ticks: t };
  }, [series]);

  const filteredHistory = useMemo(() => {
    return history.filter((tx) => tx.symbol === token.symbol);
  }, [history, token.symbol]);

  const groupedHistory = useMemo(() => {
    const groups: Record<string, HistoryTx[]> = {};
    for (const tx of filteredHistory) {
      if (!groups[tx.dateGroup]) groups[tx.dateGroup] = [];
      groups[tx.dateGroup].push(tx);
    }
    return Object.entries(groups);
  }, [filteredHistory]);

  const priceDeltaDollar = (token.priceUsd * (token.change24h / 100)).toFixed(4);
  const isPositive = token.change24h >= 0;

  return (
    <div className="fixed inset-0 z-50 bg-[#090A0F]/95 backdrop-blur-md flex justify-center overflow-y-auto">
      <div className="w-full max-w-lg min-h-screen nova-ambient-bg flex flex-col">
        {/* Top Bar */}
        <div className="flex items-center justify-between px-4 py-3.5 sticky top-0 z-20 bg-[#0D1228]/80 backdrop-blur-md border-b border-white/[0.06]">
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center text-white transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <ChainTokenIcon symbolOrId={token.symbol} size={24} />
            <span className="text-[16px] font-bold text-white">{token.symbol}</span>
          </div>
          <div className="w-10" />
        </div>

        <div className="px-4 py-4 space-y-4 flex-1">
          {/* Primary Balance Card */}
          <div className="bg-[#131726]/90 border border-white/[0.08] rounded-2xl p-4">
            <div className="inline-flex items-center gap-1.5 bg-white/[0.06] border border-white/10 rounded-lg px-2 py-1 mb-3">
              <ChainTokenIcon
                symbolOrId={primaryNetwork?.id || token.symbol}
                size={16}
              />
              <span className="text-[11px] font-semibold tracking-wider text-slate-200 uppercase">
                {primaryNetwork?.shortName || token.name}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <div className="text-[26px] font-bold text-white tabular-nums leading-tight">
                  {hideBalances
                    ? '••••••'
                    : `${formatTokenAmount(totalBalance)} ${token.symbol}`}
                </div>
                <div className="text-[13px] text-slate-400 tabular-nums mt-0.5">
                  {hideBalances ? '••••' : formatUsd(totalUsd)}
                </div>
              </div>
              <button
                onClick={() => setShowBreakdown(!showBreakdown)}
                className="w-9 h-9 rounded-full bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-slate-300 transition-colors"
              >
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${
                    showBreakdown ? 'rotate-180' : ''
                  }`}
                />
              </button>
            </div>

            {showBreakdown && (
              <div className="mt-3 pt-3 border-t border-white/[0.07] space-y-1.5 text-xs tabular-nums">
                <div className="flex justify-between text-slate-300">
                  <span>Transferable</span>
                  <span>
                    {hideBalances
                      ? '••••'
                      : `${formatTokenAmount(transferable)} ${token.symbol}`}
                  </span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Locked (Staking / Vesting)</span>
                  <span>
                    {hideBalances
                      ? '••••'
                      : `${formatTokenAmount(totalLocked)} ${token.symbol}`}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* 4-Action Strip */}
          <div className="bg-[#131726]/90 border border-white/[0.08] rounded-2xl grid grid-cols-4 py-2.5 px-1">
            {[
              { label: 'Send', icon: ArrowUp, onClick: () => onSend(token.symbol) },
              { label: 'Receive', icon: ArrowDown, onClick: () => onReceive(token.symbol) },
              { label: 'Swap', icon: ArrowLeftRight, onClick: () => onSwap(token.symbol) },
              { label: 'Buy/Sell', icon: CreditCard, onClick: onBuySell },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  onClick={item.onClick}
                  className="flex flex-col items-center justify-center gap-1.5 py-1.5 rounded-xl hover:bg-white/5 transition-colors min-h-[44px]"
                >
                  <Icon className="w-[18px] h-[18px] text-white" />
                  <span className="text-[11px] font-medium text-white/90">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Price Chart Card */}
          <div className="bg-[#131726]/90 border border-white/[0.08] rounded-2xl p-4">
            <div className="text-[13px] text-slate-400 font-medium">
              {token.symbol} Price
            </div>
            <div className="text-[26px] font-bold text-white tabular-nums mt-0.5">
              {formatPrice(token.priceUsd)}
            </div>
            <div className="flex items-center gap-2 text-[12px] tabular-nums mt-0.5">
              <span className={isPositive ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
                {isPositive ? '↑' : '↓'} ${priceDeltaDollar} ({Math.abs(token.change24h)}%)
              </span>
              <span className="text-slate-400">Today</span>
            </div>

            {/* Chart Area */}
            <div className="mt-4 flex items-stretch gap-2">
              <div className="flex-1 relative">
                <svg viewBox="0 0 300 110" className="w-full h-36 overflow-visible">
                  {[22, 48, 74, 100].map((y) => (
                    <line
                      key={y}
                      x1="0"
                      y1={y}
                      x2="300"
                      y2={y}
                      stroke="rgba(255,255,255,0.08)"
                      strokeDasharray="3 3"
                    />
                  ))}
                  <path
                    d={svgPath}
                    fill="none"
                    stroke={isPositive ? '#22C55E' : '#EF4444'}
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <div className="flex flex-col justify-between text-[11px] text-slate-400 tabular-nums py-1 text-right">
                {ticks.map((v, idx) => (
                  <span key={idx}>
                    {token.priceUsd === 0 ? '$0' : formatPrice(v)}
                  </span>
                ))}
              </div>
            </div>

            {/* Timeframe Selector */}
            <div className="grid grid-cols-5 gap-1.5 mt-4">
              {TIMEFRAMES.map((tf) => (
                <button
                  key={tf}
                  onClick={() => setTimeframe(tf)}
                  className={`py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    timeframe === tf
                      ? 'bg-white/[0.14] text-white'
                      : 'text-slate-400 hover:text-white hover:bg-white/[0.05]'
                  }`}
                >
                  {tf}
                </button>
              ))}
            </div>
          </div>

          {/* History Drawer */}
          <div className="bg-[#0B0D14] border border-white/[0.08] rounded-t-3xl p-4 -mx-4 px-5 flex-1">
            <div className="w-10 h-1 rounded-full bg-white/15 mx-auto mb-3" />
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[16px] font-bold text-white">History</h3>
              <span className="text-slate-400">
                <SlidersHorizontal className="w-4 h-4" />
              </span>
            </div>

            {groupedHistory.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500">
                No {token.symbol} transfers recorded yet.
              </div>
            ) : (
              <div className="space-y-4">
                {groupedHistory.map(([dateLabel, items]) => (
                  <div key={dateLabel} className="space-y-2">
                    <div className="text-[11px] font-semibold tracking-wider text-slate-500">
                      {dateLabel}
                    </div>
                    {items.map((tx) => (
                      <button
                        key={tx.id}
                        onClick={() => onSelectTx(tx)}
                        className="w-full py-2 flex items-center justify-between hover:bg-white/[0.03] rounded-xl px-1 transition-colors text-left"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-full bg-white/[0.07] flex items-center justify-center text-slate-300 shrink-0">
                            <ArrowUp
                              className={`w-4 h-4 ${
                                tx.direction === 'in' ? 'rotate-180 text-emerald-400' : ''
                              }`}
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="text-[14px] font-semibold text-white">
                              {tx.type}
                            </div>
                            <div className="text-[12px] text-slate-400 font-mono truncate">
                              {tx.direction === 'in' ? 'From: ' : 'To: '}
                              {tx.counterparty}
                            </div>
                          </div>
                        </div>
                        <div className="text-right tabular-nums shrink-0 pl-2">
                          <div className="text-[14px] font-semibold text-white">
                            {tx.direction === 'in' ? '+' : '-'}
                            {formatTokenAmount(tx.amount)} {tx.symbol}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {formatUsd(tx.usdValue)} at {tx.time}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
