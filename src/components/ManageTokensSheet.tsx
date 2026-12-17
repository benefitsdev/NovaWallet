import React, { useMemo, useState } from 'react';
import { X, Plus, Search, ChevronDown, ChevronRight, ArrowLeft } from 'lucide-react';
import { NOVA_NETWORKS, NovaToken } from '../data/novaRegistry';
import { ChainTokenIcon } from './ChainIcons';

interface ManageTokensSheetProps {
  tokens: NovaToken[];
  autoAddNonZero: boolean;
  onToggleAutoAddNonZero: () => void;
  onToggleTokenEnabled: (symbol: string) => void;
  onAddCustomToken: (params: {
    networkId: string;
    contractAddress: string;
    symbol: string;
    name: string;
    decimals: number;
  }) => void;
  onClose: () => void;
}

export const ManageTokensSheet: React.FC<ManageTokensSheetProps> = ({
  tokens,
  autoAddNonZero,
  onToggleAutoAddNonZero,
  onToggleTokenEnabled,
  onAddCustomToken,
  onClose,
}) => {
  const [search, setSearch] = useState('');
  const [expandedSymbol, setExpandedSymbol] = useState<string | null>(null);
  const [addMode, setAddMode] = useState<'none' | 'pick-network' | 'form'>('none');
  const [selectedEvmNetId, setSelectedEvmNetId] = useState<string>('base');
  const [contractAddress, setContractAddress] = useState('');
  const [customSymbol, setCustomSymbol] = useState('');
  const [customName, setCustomName] = useState('');
  const [customDecimals, setCustomDecimals] = useState('18');

  const evmNetworks = useMemo(
    () =>
      NOVA_NETWORKS.filter((n) => n.type === 'evm').sort((a, b) =>
        a.name.localeCompare(b.name)
      ),
    []
  );

  const filteredTokens = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tokens.filter(
      (t) =>
        !q ||
        t.symbol.toLowerCase().includes(q) ||
        t.name.toLowerCase().includes(q)
    );
  }, [tokens, search]);

  const defaultTokens = filteredTokens.filter((t) => t.isDefaultGroup);
  const otherTokens = filteredTokens.filter((t) => !t.isDefaultGroup);

  if (addMode === 'pick-network') {
    return (
      <div className="fixed inset-0 z-50 bg-[#090A0F]/95 backdrop-blur-md flex justify-center overflow-y-auto">
        <div className="w-full max-w-md min-h-screen flex flex-col px-4 py-4">
          <div className="flex items-center justify-between mb-4">
            <button
              onClick={() => setAddMode('none')}
              className="w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center text-white"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="w-10" />
          </div>

          <h2 className="text-[22px] font-bold text-white mb-4">
            Select network to add ERC-20 token
          </h2>

          <div className="space-y-1">
            {evmNetworks.map((net) => {
              const suffix =
                net.status === 'paused'
                  ? ' (PAUSED)'
                  : net.status === 'shutting_down'
                  ? ' (SHUTTING DOWN)'
                  : '';
              return (
                <button
                  key={net.id}
                  onClick={() => {
                    setSelectedEvmNetId(net.id);
                    setAddMode('form');
                  }}
                  className="w-full py-3 px-2 rounded-xl hover:bg-white/[0.05] flex items-center justify-between transition-colors text-left"
                >
                  <div className="flex items-center gap-3">
                    <ChainTokenIcon symbolOrId={net.id} size={32} />
                    <span className="text-[15px] font-medium text-white">
                      {net.name}
                      {suffix}
                    </span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-500" />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (addMode === 'form') {
    const net = NOVA_NETWORKS.find((n) => n.id === selectedEvmNetId);
    const canSave = /^0x[0-9a-fA-F]{40}$/.test(contractAddress.trim()) && customSymbol.trim().length > 0;
    return (
      <div className="fixed inset-0 z-50 bg-[#090A0F]/95 backdrop-blur-md flex justify-center overflow-y-auto">
        <div className="w-full max-w-md min-h-screen flex flex-col px-4 py-4">
          <div className="flex items-center justify-between mb-4">
            <button
              onClick={() => setAddMode('pick-network')}
              className="w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center text-white"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h2 className="text-[16px] font-bold text-white">Add ERC-20 token</h2>
            <div className="w-10" />
          </div>

          <div className="bg-[#151824] border border-white/10 rounded-2xl p-4 mb-4 flex items-center gap-3">
            <ChainTokenIcon symbolOrId={selectedEvmNetId} size={32} />
            <div>
              <div className="text-xs text-slate-400">Selected Network</div>
              <div className="text-sm font-semibold text-white">{net?.name}</div>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-xs text-slate-400 mb-1 block">Contract address</label>
              <input
                type="text"
                value={contractAddress}
                onChange={(e) => setContractAddress(e.target.value)}
                placeholder="0x..."
                className="w-full bg-[#151824] border border-white/10 focus:border-[#1B76FF] rounded-xl px-3.5 py-3 text-sm font-mono text-white placeholder-slate-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs text-slate-400 mb-1 block">Token symbol</label>
              <input
                type="text"
                value={customSymbol}
                onChange={(e) => setCustomSymbol(e.target.value)}
                placeholder="e.g. WBTC"
                className="w-full bg-[#151824] border border-white/10 focus:border-[#1B76FF] rounded-xl px-3.5 py-3 text-sm text-white placeholder-slate-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-400 mb-1 block">Name (optional)</label>
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Wrapped BTC"
                  className="w-full bg-[#151824] border border-white/10 focus:border-[#1B76FF] rounded-xl px-3.5 py-3 text-sm text-white placeholder-slate-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 mb-1 block">Decimals</label>
                <input
                  type="number"
                  value={customDecimals}
                  onChange={(e) => setCustomDecimals(e.target.value)}
                  className="w-full bg-[#151824] border border-white/10 focus:border-[#1B76FF] rounded-xl px-3.5 py-3 text-sm text-white focus:outline-none tabular-nums"
                />
              </div>
            </div>
          </div>

          <div className="mt-auto pt-6 pb-2">
            <button
              disabled={!canSave}
              onClick={() => {
                if (!canSave) return;
                onAddCustomToken({
                  networkId: selectedEvmNetId,
                  contractAddress: contractAddress.trim(),
                  symbol: customSymbol.trim().toUpperCase(),
                  name: customName.trim() || customSymbol.trim().toUpperCase(),
                  decimals: parseInt(customDecimals, 10) || 18,
                });
                setAddMode('none');
              }}
              className={`w-full h-[52px] rounded-2xl font-semibold text-sm transition-colors ${
                canSave
                  ? 'bg-[#1B76FF] hover:bg-[#1563DB] text-white'
                  : 'bg-[#1A1D28] text-slate-500 cursor-not-allowed'
              }`}
            >
              Add token
            </button>
          </div>
        </div>
      </div>
    );
  }

  const renderTokenRow = (token: NovaToken) => {
    const activeNets = token.holdings.filter((h) => h.balance > 0).length || 1;
    const totalNets = token.holdings.length;
    const isExpanded = expandedSymbol === token.symbol;
    const subLabel =
      totalNets > 1
        ? `${activeNets} of ${totalNets} networks`
        : NOVA_NETWORKS.find((n) => n.id === token.holdings[0]?.networkId)?.name ||
          token.name;

    return (
      <div key={token.symbol} className="border-b border-white/[0.04] last:border-b-0">
        <div className="py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <ChainTokenIcon symbolOrId={token.symbol} size={34} />
            <div className="min-w-0">
              <div className="text-[14px] font-semibold text-white truncate">
                {token.symbol}
              </div>
              <div className="text-[11px] text-slate-400 truncate">{subLabel}</div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {totalNets > 1 && (
              <button
                onClick={() =>
                  setExpandedSymbol(isExpanded ? null : token.symbol)
                }
                className="p-1.5 text-slate-400 hover:text-white"
              >
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${
                    isExpanded ? 'rotate-180' : ''
                  }`}
                />
              </button>
            )}
            <button
              onClick={() => onToggleTokenEnabled(token.symbol)}
              className={`w-12 h-7 rounded-full p-0.5 transition-colors ${
                token.enabled ? 'bg-[#1B76FF]' : 'bg-white/15'
              }`}
              aria-label={`Toggle ${token.symbol}`}
            >
              <div
                className={`w-6 h-6 rounded-full bg-white shadow-sm transition-transform ${
                  token.enabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        {isExpanded && (
          <div className="pl-11 pb-3 space-y-1.5">
            {token.holdings.map((h, i) => {
              const net = NOVA_NETWORKS.find((n) => n.id === h.networkId);
              if (!net) return null;
              return (
                <div
                  key={`${h.networkId}-${i}`}
                  className="flex items-center justify-between text-xs text-slate-300 py-1"
                >
                  <div className="flex items-center gap-2">
                    <ChainTokenIcon symbolOrId={net.id} size={18} />
                    <span>{h.variantLabel || net.name}</span>
                  </div>
                  <span className="tabular-nums text-slate-400">
                    {h.balance} {token.symbol}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-md bg-[#0E1017] border border-white/10 rounded-t-3xl sm:rounded-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-4 border-b border-white/[0.06]">
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1">
            <X className="w-5 h-5" />
          </button>
          <h2 className="text-[16px] font-bold text-white">Manage tokens</h2>
          <button
            onClick={() => setAddMode('pick-network')}
            title="Add ERC-20 token"
            className="text-[#1B76FF] hover:text-white p-1"
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 py-3 flex-1 overflow-y-auto space-y-4">
          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by network or token"
              className="w-full bg-[#1B1E29] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#1B76FF]"
            />
          </div>

          {/* Auto-add toggle */}
          <div className="flex items-center justify-between py-1">
            <span className="text-[14px] font-medium text-white">
              Add tokens with non-zero balance
            </span>
            <button
              onClick={onToggleAutoAddNonZero}
              className={`w-12 h-7 rounded-full p-0.5 transition-colors ${
                autoAddNonZero ? 'bg-[#1B76FF]' : 'bg-white/15'
              }`}
            >
              <div
                className={`w-6 h-6 rounded-full bg-white shadow-sm transition-transform ${
                  autoAddNonZero ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {filteredTokens.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-400">
              No tokens matching &ldquo;{search}&rdquo;
            </div>
          ) : (
            <>
              {/* Default Group */}
              {defaultTokens.length > 0 && (
                <div>
                  <div className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase mb-1">
                    DEFAULT
                  </div>
                  <div>{defaultTokens.map(renderTokenRow)}</div>
                </div>
              )}

              {/* Others Group */}
              {otherTokens.length > 0 && (
                <div>
                  <div className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase mb-1">
                    OTHERS
                  </div>
                  <div>{otherTokens.map(renderTokenRow)}</div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
