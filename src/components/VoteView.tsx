import React, { useMemo, useState } from 'react';
import {
  MoreHorizontal,
  Search,
  SlidersHorizontal,
  X,
  Check,
  ListChecks,
} from 'lucide-react';
import {
  NOVA_NETWORKS,
  NovaToken,
  ReferendumItem,
  formatTokenAmount,
} from '../data/novaRegistry';
import { ChainTokenIcon, NovaAvatarBadge } from './ChainIcons';

interface VoteViewProps {
  tokens: NovaToken[];
  referenda: ReferendumItem[];
  watchOnly?: boolean;
  onVoteReferendum: (refId: number, choice: 'Aye' | 'Nay' | 'Abstain') => void;
  onOpenWalletSwitcher: () => void;
}

export const VoteView: React.FC<VoteViewProps> = ({
  tokens,
  referenda,
  watchOnly = false,
  onVoteReferendum,
  onOpenWalletSwitcher,
}) => {
  const [subTab, setSubTab] = useState<'Governance' | 'Crowdloans'>('Governance');
  const [selectedNetId, setSelectedNetId] = useState<string>('bifrost-kusama');
  const [crowdloanNetId, setCrowdloanNetId] = useState<string>('polkadot');
  const [showNetworkModal, setShowNetworkModal] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'DECIDING' | 'EXECUTED'>('All');
  const [activeRef, setActiveRef] = useState<ReferendumItem | null>(null);

  const openGovNetworks = useMemo(
    () => NOVA_NETWORKS.filter((n) => n.openGovSupported),
    []
  );

  const activeGovNetwork =
    NOVA_NETWORKS.find((n) => n.id === selectedNetId) || openGovNetworks[0];
  const activeCrowdNetwork =
    NOVA_NETWORKS.find((n) => n.id === crowdloanNetId) || NOVA_NETWORKS[1];

  const getTokenBalanceForNet = (netId: string, symbol: string) => {
    const tok = tokens.find((t) => t.symbol === symbol);
    const h = tok?.holdings.find((item) => item.networkId === netId);
    return h?.balance || 0;
  };

  const filteredReferenda = useMemo(() => {
    return referenda.filter((r) => {
      if (r.networkId !== selectedNetId) return false;
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (
        searchQuery &&
        !r.title.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !`#${r.id}`.includes(searchQuery)
      ) {
        return false;
      }
      return true;
    });
  }, [referenda, selectedNetId, statusFilter, searchQuery]);

  const isFiltering = statusFilter !== 'All' || searchQuery.trim().length > 0;
  const completedCount =
    selectedNetId === 'bifrost-kusama' && !isFiltering ? 154 : filteredReferenda.length;

  return (
    <div className="space-y-5 pb-6">
      {/* Header */}
      <div className="flex items-center justify-between pt-1">
        <h1 className="text-[28px] font-bold tracking-tight text-white">Vote</h1>
        <button onClick={onOpenWalletSwitcher}>
          <NovaAvatarBadge size={36} />
        </button>
      </div>

      {/* Governance | Crowdloans Segmented Control */}
      <div className="bg-white/[0.06] border border-white/[0.06] rounded-xl p-1 grid grid-cols-2">
        {(['Governance', 'Crowdloans'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setSubTab(tab)}
            className={`py-2 rounded-lg text-[13px] font-semibold transition-colors ${
              subTab === tab
                ? 'bg-white/[0.14] text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {subTab === 'Governance' ? (
        <>
          {/* Selected OpenGov Network Card */}
          <button
            onClick={() => setShowNetworkModal(true)}
            className="w-full bg-white/[0.06] hover:bg-white/[0.09] border border-white/[0.08] rounded-2xl px-4 py-3 flex items-center justify-between transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <ChainTokenIcon symbolOrId={activeGovNetwork.id} size={36} />
              <div>
                <div className="text-[14px] font-semibold text-white">
                  {activeGovNetwork.openGovLabel || `${activeGovNetwork.name} OpenGov`}
                </div>
                <div className="text-[12px] text-slate-400 tabular-nums">
                  {formatTokenAmount(
                    getTokenBalanceForNet(
                      activeGovNetwork.id,
                      activeGovNetwork.nativeSymbol
                    )
                  )}{' '}
                  {activeGovNetwork.nativeSymbol}
                </div>
              </div>
            </div>
            <MoreHorizontal className="w-5 h-5 text-slate-400" />
          </button>

          {/* Referenda Toolbar */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[18px] font-bold text-white">Referenda</h2>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setSearchOpen(!searchOpen);
                    if (searchOpen) setSearchQuery('');
                  }}
                  className="w-9 h-9 rounded-xl hover:bg-white/10 flex items-center justify-center text-slate-300"
                >
                  <Search className="w-4 h-4" />
                </button>
                <button
                  onClick={() =>
                    setStatusFilter((prev) =>
                      prev === 'All'
                        ? 'DECIDING'
                        : prev === 'DECIDING'
                        ? 'EXECUTED'
                        : 'All'
                    )
                  }
                  title={`Filter: ${statusFilter}`}
                  className="w-9 h-9 rounded-xl hover:bg-white/10 flex items-center justify-center text-slate-300"
                >
                  <SlidersHorizontal className="w-4 h-4" />
                </button>
              </div>
            </div>

            {searchOpen && (
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search referendum # or title..."
                className="w-full bg-[#151824] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#1B76FF]"
              />
            )}

            <div className="flex items-center justify-between text-[14px]">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-white">
                  {statusFilter === 'DECIDING'
                    ? 'Ongoing'
                    : statusFilter === 'EXECUTED'
                    ? 'Executed'
                    : 'Completed'}
                </span>
                <span className="bg-white/[0.1] text-slate-300 text-xs font-semibold px-2 py-0.5 rounded-md tabular-nums">
                  {completedCount}
                </span>
              </div>
              {statusFilter !== 'All' && (
                <button
                  onClick={() => setStatusFilter('All')}
                  className="text-xs text-[#38BDF8] hover:text-white font-semibold"
                >
                  Filter: {statusFilter} ×
                </button>
              )}
            </div>

            {/* Referenda Cards */}
            <div className="space-y-2.5">
              {filteredReferenda.map((refItem) => (
                <button
                  key={`${refItem.networkId}-${refItem.id}`}
                  onClick={() => setActiveRef(refItem)}
                  className="w-full bg-white/[0.06] hover:bg-white/[0.09] border border-white/[0.07] rounded-2xl p-4 text-left transition-colors"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span
                      className={`text-[11px] font-bold tracking-wider uppercase ${
                        refItem.status === 'EXECUTED'
                          ? 'text-emerald-400'
                          : 'text-[#38BDF8]'
                      }`}
                    >
                      {refItem.status}
                    </span>
                    {refItem.userVote && (
                      <span className="text-[11px] font-semibold text-emerald-300">
                        Voted: {refItem.userVote}
                      </span>
                    )}
                  </div>
                  <div className="text-[15px] font-semibold text-white mb-2.5">
                    {refItem.title}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span className="bg-white/[0.08] px-2 py-0.5 rounded text-slate-300 font-medium tabular-nums">
                      #{refItem.id}
                    </span>
                    <span>·</span>
                    <span>{refItem.track}</span>
                  </div>
                </button>
              ))}
              {filteredReferenda.length === 0 && (
                <div className="bg-white/[0.04] border border-white/[0.06] rounded-2xl p-6 text-center text-sm text-slate-400">
                  No referenda match your filter for this network.
                </div>
              )}
            </div>
          </div>
        </>
      ) : (
        <>
          {/* Crowdloans View */}
          <button
            onClick={() =>
              setCrowdloanNetId((prev) => (prev === 'polkadot' ? 'kusama' : 'polkadot'))
            }
            className="w-full bg-white/[0.06] hover:bg-white/[0.09] border border-white/[0.08] rounded-2xl px-4 py-3 flex items-center justify-between transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <ChainTokenIcon symbolOrId={activeCrowdNetwork.id} size={36} />
              <div>
                <div className="text-[14px] font-semibold text-white">
                  {activeCrowdNetwork.name}
                </div>
                <div className="text-[12px] text-slate-400 tabular-nums">
                  {formatTokenAmount(
                    getTokenBalanceForNet(
                      activeCrowdNetwork.id,
                      activeCrowdNetwork.nativeSymbol
                    )
                  )}{' '}
                  {activeCrowdNetwork.nativeSymbol}
                </div>
              </div>
            </div>
            <MoreHorizontal className="w-5 h-5 text-slate-400" />
          </button>

          <div className="flex items-center gap-2">
            <span className="text-[15px] font-semibold text-white">Active</span>
            <span className="bg-white/[0.1] text-slate-300 text-xs font-semibold px-2 py-0.5 rounded-md tabular-nums">
              0
            </span>
          </div>

          <div className="bg-white/[0.05] border border-white/[0.07] rounded-2xl py-12 px-6 flex flex-col items-center justify-center text-center">
            <ListChecks className="w-10 h-10 text-slate-500 mb-3" />
            <p className="text-[13px] text-slate-400 max-w-[240px] leading-relaxed">
              Crowdloans information will appear here when they start
            </p>
          </div>
        </>
      )}

      {/* Select Network Modal */}
      {showNetworkModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-md bg-[#0E1017] border border-white/10 rounded-t-3xl sm:rounded-3xl p-4 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <button
                onClick={() => setShowNetworkModal(false)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
              <h3 className="text-[16px] font-bold text-white">Select network</h3>
              <div className="w-6" />
            </div>

            <div className="space-y-1">
              {openGovNetworks.map((net) => {
                const selected = net.id === selectedNetId;
                const bal = getTokenBalanceForNet(net.id, net.nativeSymbol);
                return (
                  <button
                    key={net.id}
                    onClick={() => {
                      setSelectedNetId(net.id);
                      setShowNetworkModal(false);
                    }}
                    className="w-full py-3 px-2 rounded-2xl hover:bg-white/[0.05] flex items-center justify-between transition-colors text-left"
                  >
                    <div className="flex items-center gap-3">
                      <ChainTokenIcon symbolOrId={net.id} size={34} />
                      <div>
                        <div className="text-[14px] font-semibold text-white">
                          {net.openGovLabel}
                        </div>
                        <div className="text-[12px] text-slate-400 tabular-nums">
                          {formatTokenAmount(bal)} {net.nativeSymbol}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                        selected
                          ? 'border-[#1B76FF] bg-[#1B76FF]'
                          : 'border-slate-600'
                      }`}
                    >
                      {selected && <Check className="w-3 h-3 text-white" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Referendum Vote Sheet */}
      {activeRef && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-md bg-[#11131B] border border-white/10 rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                {activeRef.status} · #{activeRef.id}
              </span>
              <button
                onClick={() => setActiveRef(null)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <h3 className="text-[18px] font-bold text-white leading-snug">
                {activeRef.title}
              </h3>
              <p className="text-xs text-slate-400 mt-1">Track: {activeRef.track}</p>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed">
              {activeRef.summary}
            </p>

            <div className="bg-[#181B26] rounded-xl p-3 space-y-2">
              <div className="flex justify-between text-xs tabular-nums">
                <span className="text-emerald-400 font-semibold">
                  Aye {activeRef.ayePercent}%
                </span>
                <span className="text-rose-400 font-semibold">
                  Nay {activeRef.nayPercent}%
                </span>
              </div>
              <div className="h-2 bg-rose-500/40 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-400 rounded-full"
                  style={{ width: `${activeRef.ayePercent}%` }}
                />
              </div>
            </div>

            {watchOnly && (
              <div className="text-xs text-amber-300 bg-amber-500/10 border border-amber-400/20 rounded-xl px-3 py-2 text-center">
                Watch-only wallets cannot sign OpenGov votes
              </div>
            )}

            <div className="grid grid-cols-3 gap-2 pt-1">
              {(['Aye', 'Nay', 'Abstain'] as const).map((choice) => (
                <button
                  key={choice}
                  disabled={watchOnly}
                  onClick={() => {
                    if (watchOnly) return;
                    onVoteReferendum(activeRef.id, choice);
                    setActiveRef(null);
                  }}
                  className={`py-3 rounded-xl font-semibold text-sm transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
                    choice === 'Aye'
                      ? 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30'
                      : choice === 'Nay'
                      ? 'bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30'
                      : 'bg-white/10 hover:bg-white/15 text-white border border-white/10'
                  }`}
                >
                  {choice}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
