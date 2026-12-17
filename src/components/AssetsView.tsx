import React, { useMemo, useState } from 'react';
import {
  ArrowUp,
  ArrowDown,
  ArrowLeftRight,
  CreditCard,
  Gift,
  Eye,
  EyeOff,
  Lock,
  Info,
  Search,
  SlidersHorizontal,
  ChevronRight,
  X,
  ScanLine,
} from 'lucide-react';
import {
  NOVA_NETWORKS,
  NovaToken,
  formatPrice,
  formatTokenAmount,
  formatUsd,
} from '../data/novaRegistry';
import { NovaWalletProfile } from '../crypto/novaKeyring';
import { ChainTokenIcon, HalvingDialGraphic, NovaAvatarBadge } from './ChainIcons';

interface AssetsViewProps {
  wallet: NovaWalletProfile;
  tokens: NovaToken[];
  hideBalances: boolean;
  onToggleHideBalances: () => void;
  groupByNetworks: boolean;
  onToggleGroupByNetworks: () => void;
  onOpenWalletSwitcher: () => void;
  onOpenWalletConnect: () => void;
  onOpenSend: (tokenSymbol?: string) => void;
  onOpenReceive: (tokenSymbol?: string) => void;
  onOpenSwap: () => void;
  onOpenBuySell: () => void;
  onOpenGift: () => void;
  onOpenDebitCard: () => void;
  onOpenTokenDetail: (token: NovaToken) => void;
  onOpenManageTokens: () => void;
  onOpenHalvingLearnMore: () => void;
  onSyncMainnet?: () => void;
  isSyncingMainnet?: boolean;
}

export const AssetsView: React.FC<AssetsViewProps> = ({
  wallet,
  tokens,
  hideBalances,
  onToggleHideBalances,
  groupByNetworks,
  onToggleGroupByNetworks,
  onOpenWalletSwitcher,
  onOpenWalletConnect,
  onOpenSend,
  onOpenReceive,
  onOpenSwap,
  onOpenBuySell,
  onOpenGift,
  onOpenDebitCard,
  onOpenTokenDetail,
  onOpenManageTokens,
  onOpenHalvingLearnMore,
  onSyncMainnet,
  isSyncingMainnet = false,
}) => {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showBanner, setShowBanner] = useState(true);
  const [showLockedInfo, setShowLockedInfo] = useState(false);

  const enabledTokens = useMemo(() => tokens.filter((t) => t.enabled), [tokens]);

  const { totalUsd, lockedUsd } = useMemo(() => {
    let total = 0;
    let locked = 0;
    for (const token of enabledTokens) {
      const sumBal = token.holdings.reduce((acc, h) => acc + h.balance, 0);
      const sumLocked = token.holdings.reduce((acc, h) => acc + h.locked, 0);
      total += sumBal * token.priceUsd;
      locked += sumLocked * token.priceUsd;
    }
    return { totalUsd: total, lockedUsd: locked };
  }, [enabledTokens]);

  const filteredTokens = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enabledTokens.filter(
      (t) =>
        !q ||
        t.symbol.toLowerCase().includes(q) ||
        t.name.toLowerCase().includes(q)
    );
  }, [enabledTokens, searchQuery]);

  const groupedByNetwork = useMemo(() => {
    const groups: Record<
      string,
      {
        networkName: string;
        networkId: string;
        totalUsd: number;
        items: { token: NovaToken; balance: number; usd: number; label?: string }[];
      }
    > = {};

    for (const token of filteredTokens) {
      for (const h of token.holdings) {
        const net = NOVA_NETWORKS.find((n) => n.id === h.networkId);
        if (!net) continue;
        // In Networks view, show networks that have active holdings or key ecosystem networks
        if (h.balance === 0 && !['hydration', 'kusama', 'polkadot', 'mythos'].includes(net.id)) {
          continue;
        }
        if (!groups[net.id]) {
          groups[net.id] = {
            networkId: net.id,
            networkName: net.shortName,
            totalUsd: 0,
            items: [],
          };
        }
        const usd = h.balance * token.priceUsd;
        groups[net.id].totalUsd += usd;
        groups[net.id].items.push({
          token,
          balance: h.balance,
          usd,
          label: h.variantLabel,
        });
      }
    }

    return Object.values(groups).sort((a, b) => b.totalUsd - a.totalUsd);
  }, [filteredTokens]);

  const wholePart = Math.floor(totalUsd).toLocaleString('en-US');
  const centPart = (totalUsd % 1).toFixed(2).slice(1); // ".14"

  return (
    <div className="space-y-4 pb-6">
      {/* Top Wallet Header */}
      <div className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-2">
          <button
            onClick={onOpenWalletConnect}
            title="WalletConnect"
            className="w-10 h-10 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 flex items-center justify-center text-[#93A3C4] hover:text-white transition-colors"
          >
            <ScanLine className="w-4 h-4" />
          </button>
          {onSyncMainnet && (
            <button
              disabled={isSyncingMainnet}
              onClick={onSyncMainnet}
              className="px-3 py-2 rounded-xl bg-[#1B76FF]/15 hover:bg-[#1B76FF]/25 border border-[#1B76FF]/30 text-xs font-semibold text-[#38BDF8] disabled:opacity-50 transition-colors"
            >
              {isSyncingMainnet ? 'Syncing Mainnet...' : 'Sync Mainnet'}
            </button>
          )}
        </div>

        <button
          onClick={onOpenWalletSwitcher}
          className="px-3 py-1.5 rounded-xl hover:bg-white/5 transition-colors flex items-center gap-1.5"
        >
          <span className="text-[17px] font-bold tracking-tight text-white">
            {wallet.name}
          </span>
          {wallet.watchOnly && (
            <span className="text-[10px] font-medium text-amber-300 border border-amber-400/30 px-1.5 py-0.5 rounded">
              Watch
            </span>
          )}
        </button>

        <button
          onClick={onOpenWalletSwitcher}
          title="Switch or Manage Wallets"
          className="rounded-full hover:scale-105 transition-transform"
        >
          <NovaAvatarBadge size={36} />
        </button>
      </div>

      {/* Hero Total Balance Card */}
      <div className="nova-hero-card rounded-[22px] p-5 border border-white/10 shadow-xl relative overflow-hidden">
        {/* Subtle decorative curve accent */}
        <svg
          viewBox="0 0 320 140"
          className="absolute right-0 top-0 h-full w-3/4 opacity-25 pointer-events-none"
          fill="none"
        >
          <path
            d="M40 130 C 120 110, 150 40, 260 15"
            stroke="url(#heroWave)"
            strokeWidth="2"
          />
          <path
            d="M80 140 C 165 100, 200 60, 310 35"
            stroke="url(#heroWave)"
            strokeWidth="1.5"
          />
          <defs>
            <linearGradient id="heroWave" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#818CF8" stopOpacity="0" />
              <stop offset="100%" stopColor="#60A5FA" stopOpacity="0.9" />
            </linearGradient>
          </defs>
        </svg>

        <div className="relative z-10">
          <div className="flex items-center justify-between">
            <button
              onClick={onToggleHideBalances}
              className="flex items-center gap-2 text-[14px] font-medium text-white/75 hover:text-white transition-colors"
            >
              <span>Total balance</span>
              {hideBalances ? (
                <EyeOff className="w-4 h-4 text-white/60" />
              ) : (
                <Eye className="w-4 h-4 text-white/60" />
              )}
            </button>

            <button
              onClick={() => setShowLockedInfo(!showLockedInfo)}
              className="flex items-center gap-1.5 bg-white/[0.08] hover:bg-white/[0.14] border border-white/10 rounded-full px-2.5 py-1 text-xs font-medium text-white/90 transition-colors tabular-nums"
            >
              <Lock className="w-3 h-3 text-white/70" />
              <span>{hideBalances ? '••••' : formatUsd(lockedUsd)}</span>
              <Info className="w-3 h-3 text-white/50" />
            </button>
          </div>

          {showLockedInfo && (
            <div className="mt-2 bg-[#0B0E1A]/90 border border-white/10 rounded-xl px-3 py-2 text-xs text-slate-300 flex items-center justify-between">
              <span>Locked in Hydration staking & Kusama vesting/deposits</span>
              <button
                onClick={() => setShowLockedInfo(false)}
                className="text-slate-400 hover:text-white ml-2"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="mt-2 mb-5">
            {hideBalances ? (
              <div className="text-[36px] font-bold tracking-tight text-white tabular-nums leading-none">
                ••••••
              </div>
            ) : (
              <div className="flex items-baseline tabular-nums leading-none">
                <span className="text-[38px] font-bold tracking-tight text-white">
                  ${wholePart}
                </span>
                <span className="text-[24px] font-semibold text-white/65">
                  {centPart}
                </span>
              </div>
            )}
          </div>

          {/* 5 Action Buttons inside glass strip */}
          <div className="bg-black/25 backdrop-blur-sm border border-white/[0.07] rounded-2xl grid grid-cols-5 py-2.5 px-1">
            {[
              { label: 'Send', icon: ArrowUp, action: () => onOpenSend() },
              { label: 'Receive', icon: ArrowDown, action: () => onOpenReceive() },
              { label: 'Swap', icon: ArrowLeftRight, action: onOpenSwap },
              { label: 'Buy/Sell', icon: CreditCard, action: onOpenBuySell },
              { label: 'Gift', icon: Gift, action: onOpenGift },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  onClick={item.action}
                  className="flex flex-col items-center justify-center gap-1.5 py-1.5 rounded-xl hover:bg-white/[0.08] transition-colors min-h-[44px]"
                >
                  <Icon className="w-[18px] h-[18px] text-white" />
                  <span className="text-[11px] font-medium text-white/90 whitespace-nowrap">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Manage Debit Card Row */}
      <button
        onClick={onOpenDebitCard}
        className="w-full bg-[#131726]/90 hover:bg-[#191F33] border border-white/[0.07] rounded-2xl px-4 py-3.5 flex items-center justify-between transition-colors"
      >
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-7 rounded-md bg-gradient-to-br from-[#5B7CFA] via-[#3B5BDB] to-[#1E3A8A] p-1 flex flex-col justify-between shadow-sm">
            <div className="w-1.5 h-1.5 rounded-full bg-white/80" />
            <div className="flex justify-end">
              <div className="flex -space-x-1">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500/90" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400/90" />
              </div>
            </div>
          </div>
          <span className="text-[15px] font-medium text-white">
            Manage Debit Card
          </span>
        </div>
        <ChevronRight className="w-4 h-4 text-slate-400" />
      </button>

      {/* Dismissible DOT Halving Banner */}
      {showBanner && (
        <div className="relative bg-gradient-to-r from-[#1A1C24] via-[#20232C] to-[#262933] border border-white/10 rounded-2xl p-4 flex items-center justify-between overflow-hidden">
          <button
            onClick={() => setShowBanner(false)}
            aria-label="Dismiss banner"
            className="absolute top-2.5 right-2.5 text-slate-400 hover:text-white p-1"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="pr-3 max-w-[68%]">
            <h3 className="text-[15px] font-bold text-white leading-snug">
              DOT&apos;s First Halving
            </h3>
            <p className="text-[12px] text-slate-300 mt-1 leading-relaxed">
              Annual issuance has been cut by ~53%. Staking rewards will adjust accordingly.
            </p>
            <button
              onClick={onOpenHalvingLearnMore}
              className="mt-2 text-[12px] font-semibold text-white hover:text-[#38BDF8] inline-flex items-center gap-1 transition-colors"
            >
              <span>Learn more</span>
              <span>→</span>
            </button>
          </div>
          <HalvingDialGraphic />
        </div>
      )}

      {/* Tokens / Networks Header & Controls */}
      <div className="pt-1">
        <div className="flex items-center justify-between mb-3">
          <button
            onClick={onToggleGroupByNetworks}
            className="flex items-center gap-2.5 group"
            title="Switch between Tokens and Networks grouping"
          >
            <div className="flex flex-col gap-1">
              <span
                className={`w-1.5 h-1.5 rounded-xs transition-colors ${
                  !groupByNetworks ? 'bg-white' : 'bg-white/35'
                }`}
              />
              <span
                className={`w-1.5 h-1.5 rounded-full transition-colors ${
                  groupByNetworks ? 'bg-white' : 'bg-white/35'
                }`}
              />
            </div>
            <span className="text-[18px] font-bold text-white tracking-tight">
              {groupByNetworks ? 'Networks' : 'Tokens'}
            </span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setSearchOpen(!searchOpen);
                if (searchOpen) setSearchQuery('');
              }}
              aria-label="Search tokens"
              className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
                searchOpen
                  ? 'bg-[#1B76FF]/20 text-[#38BDF8]'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Search className="w-[18px] h-[18px]" />
            </button>
            <button
              onClick={onOpenManageTokens}
              aria-label="Manage tokens"
              className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-300 hover:bg-white/5 hover:text-white transition-colors"
            >
              <SlidersHorizontal className="w-[18px] h-[18px]" />
            </button>
          </div>
        </div>

        {searchOpen && (
          <div className="mb-3 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search KSM, DOT, HDX, MYTH..."
              className="w-full bg-[#131726] border border-white/10 focus:border-[#1B76FF] rounded-xl pl-10 pr-9 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )}

        {/* View 1: Flat Tokens List */}
        {!groupByNetworks && (
          <div className="space-y-2">
            {filteredTokens.length === 0 ? (
              <div className="bg-[#131726]/85 border border-white/[0.06] rounded-2xl p-6 text-center space-y-2">
                <div className="text-sm text-slate-300">
                  No tokens matching &ldquo;{searchQuery}&rdquo;
                </div>
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="text-xs font-semibold text-[#38BDF8] hover:text-white"
                  >
                    Clear search
                  </button>
                )}
              </div>
            ) : (
              filteredTokens.map((token) => {
                const totalBal = token.holdings.reduce((s, h) => s + h.balance, 0);
                const totalVal = totalBal * token.priceUsd;
                const isPos = token.change24h >= 0;
                return (
                  <button
                    key={token.symbol}
                    onClick={() => onOpenTokenDetail(token)}
                    className="w-full bg-[#131726]/85 hover:bg-[#191F33] border border-white/[0.06] rounded-2xl px-3.5 py-3 flex items-center justify-between transition-colors text-left"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <ChainTokenIcon symbolOrId={token.symbol} size={38} />
                      <div className="min-w-0">
                        <div className="text-[15px] font-semibold text-white truncate">
                          {token.symbol}
                        </div>
                        <div className="flex items-center gap-1.5 text-[12px] tabular-nums">
                          <span className="text-slate-400">
                            {formatPrice(token.priceUsd)}
                          </span>
                          <span
                            className={
                              isPos ? 'text-emerald-400 font-medium' : 'text-rose-400 font-medium'
                            }
                          >
                            {isPos ? '+' : ''}
                            {token.change24h}%
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right tabular-nums shrink-0 pl-2">
                      <div className="text-[15px] font-semibold text-white">
                        {hideBalances ? '••••' : formatTokenAmount(totalBal)}
                      </div>
                      <div className="text-[12px] text-slate-400">
                        {hideBalances ? '••••' : formatUsd(totalVal)}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        )}

        {/* View 2: Grouped By Networks */}
        {groupByNetworks && (
          <div className="space-y-3">
            {groupedByNetwork.length === 0 ? (
              <div className="bg-[#131726]/85 border border-white/[0.06] rounded-2xl p-6 text-center space-y-2">
                <div className="text-sm text-slate-300">
                  No network holdings matching &ldquo;{searchQuery}&rdquo;
                </div>
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="text-xs font-semibold text-[#38BDF8] hover:text-white"
                  >
                    Clear search
                  </button>
                )}
              </div>
            ) : (
              groupedByNetwork.map((group) => (
                <div
                  key={group.networkId}
                  className="bg-[#131726]/85 border border-white/[0.06] rounded-2xl p-3 space-y-2.5"
                >
                  <div className="flex items-center justify-between px-1">
                    <div className="flex items-center gap-2">
                      <ChainTokenIcon symbolOrId={group.networkId} size={22} />
                      <span className="text-[11px] font-semibold tracking-wider text-slate-300 uppercase">
                        {group.networkName}
                      </span>
                    </div>
                    <span className="text-[13px] font-semibold text-slate-200 tabular-nums">
                      {hideBalances ? '••••' : formatUsd(group.totalUsd)}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {group.items.map((item, idx) => {
                      const isPos = item.token.change24h >= 0;
                      return (
                        <button
                          key={`${group.networkId}-${item.token.symbol}-${idx}`}
                          onClick={() => onOpenTokenDetail(item.token)}
                          className="w-full hover:bg-white/[0.04] rounded-xl px-1.5 py-2 flex items-center justify-between transition-colors text-left"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <ChainTokenIcon symbolOrId={item.token.symbol} size={34} />
                            <div className="min-w-0">
                              <div className="text-[14px] font-semibold text-white truncate">
                                {item.label || item.token.symbol}
                              </div>
                              <div className="flex items-center gap-1.5 text-[11px] tabular-nums">
                                <span className="text-slate-400">
                                  {formatPrice(item.token.priceUsd)}
                                </span>
                                <span
                                  className={
                                    isPos
                                      ? 'text-emerald-400 font-medium'
                                      : 'text-rose-400 font-medium'
                                  }
                                >
                                  {isPos ? '+' : ''}
                                  {item.token.change24h}%
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="text-right tabular-nums shrink-0 pl-2">
                            <div className="text-[14px] font-semibold text-white">
                              {hideBalances ? '••••' : formatTokenAmount(item.balance)}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {hideBalances ? '••••' : formatUsd(item.usd)}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Manage Tokens Footer Prompt */}
        <button
          onClick={onOpenManageTokens}
          className="w-full mt-4 py-3 text-center text-[13px] text-slate-400 hover:text-white flex items-center justify-center gap-1.5 transition-colors"
        >
          <span>Missing a token?</span>
          <span className="text-[#38BDF8] font-semibold">Manage tokens</span>
          <ChevronRight className="w-3.5 h-3.5 text-[#38BDF8]" />
        </button>
      </div>
    </div>
  );
};
