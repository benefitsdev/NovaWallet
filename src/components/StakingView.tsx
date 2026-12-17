import React, { useState } from 'react';
import { AlertTriangle, ChevronRight, Info, X } from 'lucide-react';
import {
  NovaToken,
  StakingOption,
  formatTokenAmount,
  formatUsd,
} from '../data/novaRegistry';
import { ChainTokenIcon, NovaAvatarBadge } from './ChainIcons';

interface StakingViewProps {
  tokens: NovaToken[];
  stakingOptions: StakingOption[];
  hideBalances: boolean;
  watchOnly?: boolean;
  onStakeTokens: (stakingId: string, amount: number) => void;
  onOpenWalletSwitcher: () => void;
}

export const StakingView: React.FC<StakingViewProps> = ({
  tokens,
  stakingOptions,
  hideBalances,
  watchOnly = false,
  onStakeTokens,
  onOpenWalletSwitcher,
}) => {
  const [selectedOption, setSelectedOption] = useState<StakingOption | null>(null);
  const [stakeAmount, setStakeAmount] = useState('');
  const [showNotice, setShowNotice] = useState(true);

  const featured = stakingOptions[0];
  const listOptions = stakingOptions.slice(1);

  const getAvailable = (opt: StakingOption) => {
    const tok = tokens.find((t) => t.symbol === opt.symbol);
    const holding = tok?.holdings.find((h) => h.networkId === opt.networkId);
    if (!holding) {
      return tok?.holdings.reduce((s, h) => s + Math.max(0, h.balance - h.locked), 0) || 0;
    }
    return Math.max(0, holding.balance - holding.locked);
  };

  return (
    <div className="space-y-5 pb-6">
      {/* Header */}
      <div className="flex items-center justify-between pt-1">
        <h1 className="text-[28px] font-bold tracking-tight text-white">Staking</h1>
        <button onClick={onOpenWalletSwitcher}>
          <NovaAvatarBadge size={36} />
        </button>
      </div>

      {/* Warning Notice Banner */}
      {showNotice && (
        <div className="bg-white/[0.06] border border-white/[0.08] rounded-2xl p-3.5 flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="flex-1 text-[12px] text-slate-300 leading-relaxed">
            Staking for some networks has been adjusted for runtime upgrades. Select Kusama or Polkadot below to nominate pools.
            <button
              onClick={() => setShowNotice(false)}
              className="block mt-1 text-[#38BDF8] font-semibold"
            >
              Dismiss notice →
            </button>
          </div>
        </div>
      )}

      {/* Featured Rewards Card */}
      {featured && (
        <div className="bg-white/[0.06] border border-white/[0.08] rounded-2xl overflow-hidden">
          <div className="p-4 grid grid-cols-2 gap-3 items-center">
            <div>
              <ChainTokenIcon symbolOrId={featured.symbol} size={34} />
              <div className="text-[12px] text-slate-400 mt-2.5">
                {featured.name} rewards
              </div>
              <div className="text-[20px] font-bold text-white tabular-nums mt-0.5">
                {hideBalances
                  ? '••••••'
                  : `${featured.totalRewards.toLocaleString('en-US', {
                      maximumFractionDigits: 2,
                    })} ${featured.symbol}`}
              </div>
              <div className="text-[12px] text-slate-400 tabular-nums">
                {hideBalances ? '••••' : formatUsd(featured.rewardsUsd)}
              </div>
            </div>

            <button
              onClick={() => {
                setSelectedOption(featured);
                setStakeAmount('');
              }}
              className="bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.07] rounded-2xl p-3 text-left transition-colors"
            >
              <div className="flex items-center justify-between mb-2">
                <span
                  className={`inline-flex items-center gap-1.5 text-[10px] font-bold px-2 py-0.5 rounded-md ${
                    featured.status === 'ACTIVE'
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : 'bg-rose-500/15 text-rose-400'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      featured.status === 'ACTIVE' ? 'bg-emerald-400' : 'bg-rose-400'
                    }`}
                  />
                  {featured.status}
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
              </div>
              <div className="text-[11px] text-slate-400">Your stake</div>
              <div className="text-[13px] font-semibold text-white tabular-nums">
                {hideBalances ? '••••' : `${featured.yourStake} ${featured.symbol}`}
              </div>
              <div className="text-[11px] text-slate-400 mt-1.5">Estimated rewards</div>
              <div className="text-[13px] font-semibold text-emerald-400 tabular-nums">
                {featured.apyLabel}{' '}
                <span className="text-slate-400 font-normal">/ year</span>
              </div>
            </button>
          </div>

          {featured.notice && (
            <div className="bg-[#1B76FF]/15 border-t border-[#1B76FF]/20 px-4 py-2.5 flex items-center gap-2 text-[12px] text-slate-200">
              <Info className="w-4 h-4 text-[#38BDF8] shrink-0" />
              <span>{featured.notice}</span>
            </div>
          )}
        </div>
      )}

      {/* Stake and earn rewards list */}
      <div className="space-y-3">
        <h2 className="text-[18px] font-bold text-white">Stake and earn rewards</h2>
        <div className="space-y-2">
          {listOptions.map((opt) => {
            const available = getAvailable(opt);
            return (
              <button
                key={opt.id}
                onClick={() => {
                  setSelectedOption(opt);
                  setStakeAmount('');
                }}
                className="w-full bg-white/[0.06] hover:bg-white/[0.09] border border-white/[0.07] rounded-2xl px-3.5 py-3 flex items-center justify-between transition-colors text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <ChainTokenIcon symbolOrId={opt.networkId} size={36} />
                  <div className="min-w-0">
                    <div className="text-[14px] font-semibold text-white truncate">
                      {opt.name}
                    </div>
                    <div className="text-[12px] text-slate-400 tabular-nums truncate">
                      {opt.yourStake > 0
                        ? `Staked: ${formatTokenAmount(opt.yourStake)} ${opt.symbol}`
                        : `Available: ${
                            hideBalances
                              ? '••••'
                              : `${formatTokenAmount(available)} ${opt.symbol}`
                          }`}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 pl-2">
                  <div className="text-right tabular-nums">
                    <div className="text-[14px] font-semibold text-emerald-400">
                      {opt.apyLabel}
                    </div>
                    <div className="text-[11px] text-slate-400">per year</div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-500" />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Stake Modal */}
      {selectedOption && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-md bg-[#11131B] border border-white/10 rounded-t-3xl sm:rounded-3xl p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ChainTokenIcon symbolOrId={selectedOption.networkId} size={30} />
                <div>
                  <h3 className="text-base font-bold text-white">
                    Stake {selectedOption.name}
                  </h3>
                  <p className="text-xs text-emerald-400 tabular-nums">
                    {selectedOption.apyLabel} estimated APY
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedOption(null)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {(() => {
              const available = getAvailable(selectedOption);
              const parsed = parseFloat(stakeAmount) || 0;
              const belowMin = parsed > 0 && parsed < selectedOption.minStake;
              const exceeds = parsed > available;
              const canBond = !watchOnly && parsed >= selectedOption.minStake && !exceeds;
              const ctaText = watchOnly
                ? 'Watch-only wallet cannot sign'
                : parsed <= 0
                ? 'Enter stake amount'
                : belowMin
                ? `Minimum ${selectedOption.minStake} ${selectedOption.symbol}`
                : exceeds
                ? 'Insufficient available balance'
                : 'Bond & Start Staking';

              return (
                <>
                  <div className="bg-[#181B26] border border-white/10 rounded-2xl p-3.5 space-y-2">
                    <div className="flex justify-between text-xs text-slate-400">
                      <span>Amount to bond</span>
                      <button
                        type="button"
                        onClick={() => setStakeAmount(available > 0 ? available.toString() : '0')}
                        className="tabular-nums hover:text-white"
                      >
                        Available: {formatTokenAmount(available)} {selectedOption.symbol}
                      </button>
                    </div>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={stakeAmount}
                      onChange={(e) => setStakeAmount(e.target.value)}
                      placeholder={`Min ${selectedOption.minStake} ${selectedOption.symbol}`}
                      className="w-full bg-transparent text-xl font-bold text-white placeholder-slate-600 focus:outline-none tabular-nums"
                    />
                  </div>

                  {belowMin && (
                    <div className="text-xs text-amber-300 bg-amber-500/10 border border-amber-400/20 rounded-xl px-3 py-2">
                      Minimum required bond is {selectedOption.minStake} {selectedOption.symbol}.
                    </div>
                  )}

                  <button
                    disabled={!canBond}
                    onClick={() => {
                      if (canBond) {
                        onStakeTokens(selectedOption.id, parsed);
                        setSelectedOption(null);
                      }
                    }}
                    className="w-full h-[50px] bg-[#1B76FF] disabled:bg-[#1A1D28] disabled:text-slate-500 hover:bg-[#1563DB] text-white font-semibold rounded-2xl text-sm transition-colors"
                  >
                    {ctaText}
                  </button>
                </>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
};
