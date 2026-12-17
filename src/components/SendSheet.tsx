import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  Search,
  ScanLine,
  X,
  AlertTriangle,
  Check,
} from 'lucide-react';
import {
  NOVA_NETWORKS,
  NovaToken,
  formatTokenAmount,
  formatUsd,
} from '../data/novaRegistry';
import {
  NovaWalletProfile,
  formatAddressForChain,
  truncateAddress,
  validateRecipientAddress,
} from '../crypto/novaKeyring';
import { ChainTokenIcon } from './ChainIcons';

interface SendSheetProps {
  wallet: NovaWalletProfile;
  allWallets: NovaWalletProfile[];
  tokens: NovaToken[];
  initialTokenSymbol?: string;
  onClose: () => void;
  onConfirmSend: (params: {
    symbol: string;
    originNetworkId: string;
    destNetworkId: string;
    recipient: string;
    amount: number;
    fee: number;
  }) => void;
}

export const SendSheet: React.FC<SendSheetProps> = ({
  wallet,
  allWallets,
  tokens,
  initialTokenSymbol,
  onClose,
  onConfirmSend,
}) => {
  const [selectedSymbol, setSelectedSymbol] = useState<string | null>(
    initialTokenSymbol || null
  );
  const [originNetworkId, setOriginNetworkId] = useState<string | null>(() => {
    if (!initialTokenSymbol) return null;
    const tok = tokens.find((t) => t.symbol === initialTokenSymbol);
    if (!tok) return null;
    const withBal = tok.holdings.filter((h) => h.balance > 0);
    if (withBal.length === 1) return withBal[0].networkId;
    if (tok.holdings.length === 1) return tok.holdings[0].networkId;
    return null;
  });
  const [destNetworkId, setDestNetworkId] = useState<string | null>(null);
  const [showDestPicker, setShowDestPicker] = useState(false);
  const [showYourWallets, setShowYourWallets] = useState(false);

  const [tokenSearch, setTokenSearch] = useState('');
  const [recipient, setRecipient] = useState('');
  const [amountInput, setAmountInput] = useState('');

  const selectedToken = tokens.find((t) => t.symbol === selectedSymbol) || null;
  const originNetwork =
    NOVA_NETWORKS.find((n) => n.id === originNetworkId) || null;
  const activeDestNetwork =
    NOVA_NETWORKS.find((n) => n.id === (destNetworkId || originNetworkId)) ||
    originNetwork;

  const originHolding = selectedToken?.holdings.find(
    (h) => h.networkId === originNetworkId
  );
  const transferable = Math.max(
    0,
    (originHolding?.balance || 0) - (originHolding?.locked || 0)
  );

  const parsedAmount = parseFloat(amountInput) || 0;
  const fee = originNetwork?.estimatedFee || 0.00089;
  const isCrossChain =
    originNetwork && activeDestNetwork && originNetwork.id !== activeDestNetwork.id;

  const recipientCheck = useMemo(() => {
    if (!activeDestNetwork) return { valid: false, reason: 'Select network' };
    return validateRecipientAddress(recipient, activeDestNetwork.type);
  }, [recipient, activeDestNetwork]);

  const edWarning = useMemo(() => {
    if (!originNetwork || originNetwork.existentialDeposit <= 0) return null;
    if (parsedAmount <= 0) return null;
    const remaining = transferable - parsedAmount - (selectedSymbol === originNetwork.nativeSymbol ? fee : 0);
    if (remaining > 0 && remaining < originNetwork.existentialDeposit) {
      return `Remaining balance (${remaining.toFixed(5)} ${originNetwork.nativeSymbol}) is below Existential Deposit (${originNetwork.existentialDeposit} ${originNetwork.nativeSymbol}).`;
    }
    return null;
  }, [originNetwork, parsedAmount, transferable, fee, selectedSymbol]);

  const insufficientBalance =
    parsedAmount > 0 &&
    parsedAmount + (selectedSymbol === originNetwork?.nativeSymbol ? fee : 0) >
      transferable;

  // Step 1: Token to pay
  if (!selectedToken) {
    const filtered = tokens.filter(
      (t) =>
        t.enabled &&
        (!tokenSearch ||
          t.symbol.toLowerCase().includes(tokenSearch.toLowerCase()) ||
          t.name.toLowerCase().includes(tokenSearch.toLowerCase()))
    );
    return (
      <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
        <div className="w-full max-w-md bg-[#11131B] border border-white/10 rounded-t-3xl sm:rounded-3xl max-h-[88vh] flex flex-col overflow-hidden shadow-2xl">
          <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.06]">
            <button onClick={onClose} className="text-slate-400 hover:text-white p-1">
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-[16px] font-bold text-white">Token to pay</h2>
            <div className="w-6" />
          </div>

          <div className="p-4">
            <div className="relative mb-3">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={tokenSearch}
                onChange={(e) => setTokenSearch(e.target.value)}
                placeholder="Search by token"
                className="w-full bg-[#1B1E2B] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#1B76FF]"
              />
            </div>

            <div className="space-y-2 max-h-[58vh] overflow-y-auto pr-1">
              {filtered.map((t) => {
                const total = t.holdings.reduce((s, h) => s + h.balance, 0);
                return (
                  <button
                    key={t.symbol}
                    onClick={() => {
                      setSelectedSymbol(t.symbol);
                      const withBal = t.holdings.filter((h) => h.balance > 0);
                      if (withBal.length === 1) {
                        setOriginNetworkId(withBal[0].networkId);
                        setDestNetworkId(withBal[0].networkId);
                      } else if (t.holdings.length === 1) {
                        setOriginNetworkId(t.holdings[0].networkId);
                        setDestNetworkId(t.holdings[0].networkId);
                      }
                    }}
                    className="w-full bg-[#181B26] hover:bg-[#1F2433] border border-white/[0.06] rounded-2xl px-3.5 py-3 flex items-center justify-between transition-colors text-left"
                  >
                    <div className="flex items-center gap-3">
                      <ChainTokenIcon symbolOrId={t.symbol} size={34} />
                      <div>
                        <div className="text-[14px] font-semibold text-white">{t.symbol}</div>
                        <div className="text-[11px] text-slate-400 tabular-nums">
                          ${t.priceUsd < 0.01 ? t.priceUsd.toFixed(6) : t.priceUsd}
                        </div>
                      </div>
                    </div>
                    <div className="text-right tabular-nums">
                      <div className="text-[14px] font-semibold text-white">
                        {formatTokenAmount(total)}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {formatUsd(total * t.priceUsd)}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Step 2: Select network for sending
  if (!originNetwork) {
    const candidateHoldings = selectedToken.holdings.filter((h) => h.balance > 0);
    const list = candidateHoldings.length > 0 ? candidateHoldings : selectedToken.holdings;
    return (
      <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
        <div className="w-full max-w-md bg-[#11131B] border border-white/10 rounded-t-3xl sm:rounded-3xl max-h-[88vh] flex flex-col overflow-hidden shadow-2xl">
          <div className="flex items-center justify-between px-4 py-4 border-b border-white/[0.06]">
            <button
              onClick={() => setSelectedSymbol(null)}
              className="text-slate-300 hover:text-white p-1"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="w-6" />
          </div>

          <div className="px-4 pt-3 pb-5 space-y-3 overflow-y-auto">
            <h2 className="text-[20px] font-bold text-white">
              Select network for sending {selectedToken.symbol}
            </h2>

            <div className="space-y-2">
              {list.map((h, i) => {
                const net = NOVA_NETWORKS.find((n) => n.id === h.networkId);
                if (!net) return null;
                return (
                  <button
                    key={`${h.networkId}-${i}`}
                    onClick={() => {
                      setOriginNetworkId(net.id);
                      setDestNetworkId(net.id);
                    }}
                    className="w-full bg-[#181B26] hover:bg-[#1F2433] border border-white/[0.06] rounded-2xl px-3.5 py-3 flex items-center justify-between transition-colors text-left"
                  >
                    <div className="flex items-center gap-3">
                      <ChainTokenIcon symbolOrId={net.id} size={34} />
                      <span className="text-[14px] font-semibold text-white">
                        {net.name}
                      </span>
                    </div>
                    <div className="text-right tabular-nums">
                      <div className="text-[14px] font-semibold text-white">
                        {formatTokenAmount(h.balance)}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {formatUsd(h.balance * selectedToken.priceUsd)}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const xcmTargets = (originNetwork.xcmDestinations || [])
    .map((id) => NOVA_NETWORKS.find((n) => n.id === id))
    .filter((n): n is NonNullable<typeof n> => Boolean(n));

  const canSubmit =
    !wallet.watchOnly &&
    recipientCheck.valid &&
    parsedAmount > 0 &&
    !insufficientBalance;

  const ctaLabel = wallet.watchOnly
    ? 'Watch-only wallet cannot sign'
    : !recipient.trim()
    ? 'Enter the address...'
    : !recipientCheck.valid
    ? recipientCheck.reason || 'Invalid address'
    : parsedAmount <= 0
    ? 'Enter amount'
    : insufficientBalance
    ? 'Insufficient transferable balance'
    : isCrossChain
    ? `XCM Transfer ${selectedToken.symbol}`
    : `Send ${selectedToken.symbol}`;

  return (
    <div className="fixed inset-0 z-50 bg-[#090A0F]/95 backdrop-blur-md flex justify-center overflow-y-auto">
      <div className="w-full max-w-md min-h-screen flex flex-col px-4 py-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={() => setOriginNetworkId(null)}
            className="w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center text-white"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Send Title + From / To Chips */}
        <div className="space-y-2 mb-6">
          <div className="flex flex-wrap items-center gap-2 text-[22px] font-bold text-white">
            <span>Send {selectedToken.symbol} from</span>
            <span className="inline-flex items-center gap-1.5 bg-white/[0.08] border border-white/10 rounded-xl px-2.5 py-1 text-[12px] font-semibold tracking-wider uppercase">
              <ChainTokenIcon symbolOrId={originNetwork.id} size={18} />
              {originNetwork.shortName}
            </span>
          </div>

          <div className="flex items-center gap-2 text-[22px] font-bold text-white">
            <span>to</span>
            <button
              onClick={() => setShowDestPicker(true)}
              className="inline-flex items-center gap-1.5 bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 rounded-xl px-2.5 py-1 text-[12px] font-semibold tracking-wider uppercase transition-colors"
            >
              <ChainTokenIcon
                symbolOrId={activeDestNetwork?.id || originNetwork.id}
                size={18}
              />
              <span>{activeDestNetwork?.shortName}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-300" />
            </button>
          </div>
        </div>

        {/* Recipient Field */}
        <div className="space-y-2 mb-5">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-medium text-slate-400">Recipient</span>
            <div className="relative">
              <button
                onClick={() => setShowYourWallets(!showYourWallets)}
                className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#38BDF8] hover:text-white transition-colors"
              >
                <span>Your wallets</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>

              {showYourWallets && (
                <div className="absolute right-0 mt-2 w-64 bg-[#171A26] border border-white/15 rounded-2xl p-2 shadow-2xl z-30">
                  {allWallets.map((w) => {
                    const addr = formatAddressForChain(
                      w,
                      activeDestNetwork?.type || 'substrate',
                      activeDestNetwork?.ss58Prefix || 2
                    );
                    const unavailable = !addr || addr.includes('unavailable');
                    return (
                      <button
                        key={w.id}
                        disabled={unavailable}
                        onClick={() => {
                          if (unavailable) return;
                          setRecipient(addr);
                          setShowYourWallets(false);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-xl transition-colors ${
                          unavailable ? 'opacity-45 cursor-not-allowed' : 'hover:bg-white/10'
                        }`}
                      >
                        <div className="text-xs font-semibold text-white">{w.name}</div>
                        <div className="text-[11px] font-mono text-slate-400">
                          {unavailable ? 'No address for this network' : truncateAddress(addr)}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="bg-[#181B26] border border-white/10 focus-within:border-[#1B76FF] rounded-2xl px-3.5 py-3 flex items-center gap-2.5">
            <input
              type="text"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              placeholder="Address or w3n"
              className="flex-1 bg-transparent text-sm text-white placeholder-slate-500 font-mono focus:outline-none min-w-0"
            />
            <button
              onClick={() => {
                const selfAddr = formatAddressForChain(
                  wallet,
                  activeDestNetwork?.type || 'substrate',
                  activeDestNetwork?.ss58Prefix || 2
                );
                if (selfAddr && !selfAddr.includes('unavailable')) {
                  setRecipient(selfAddr);
                }
              }}
              title="Fill active wallet address"
              className="w-9 h-9 rounded-xl bg-[#1B76FF]/15 text-[#38BDF8] hover:bg-[#1B76FF]/25 flex items-center justify-center shrink-0"
            >
              <ScanLine className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Amount Box */}
        <div className="space-y-2 mb-4">
          <div className="flex items-center justify-between text-[13px]">
            <span className="text-slate-400 font-medium">Amount</span>
            <button
              onClick={() => {
                const maxVal = Math.max(
                  0,
                  transferable -
                    (selectedSymbol === originNetwork.nativeSymbol ? fee : 0)
                );
                setAmountInput(maxVal > 0 ? maxVal.toString() : '0');
              }}
              className="text-slate-400 hover:text-white tabular-nums"
            >
              Transferable:{' '}
              <span className="text-white font-semibold">
                {formatTokenAmount(transferable)} {selectedToken.symbol}
              </span>
            </button>
          </div>

          <div className="bg-[#181B26] border border-white/10 focus-within:border-[#1B76FF] rounded-2xl px-4 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 shrink-0">
              <ChainTokenIcon symbolOrId={selectedToken.symbol} size={28} />
              <span className="text-[15px] font-bold text-white">
                {selectedToken.symbol}
              </span>
            </div>

            <div className="text-right flex-1 min-w-0">
              <input
                type="number"
                min="0"
                step="any"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="0"
                className="w-full bg-transparent text-right text-[22px] font-bold text-white placeholder-slate-600 focus:outline-none tabular-nums"
              />
              <div className="text-[12px] text-slate-400 tabular-nums">
                {formatUsd(parsedAmount * selectedToken.priceUsd)}
              </div>
            </div>
          </div>
        </div>

        {/* Fee & XCM Info */}
        <div className="flex items-center justify-between text-[13px] py-2 border-b border-white/[0.06]">
          <span className="text-slate-400">
            {isCrossChain ? 'XCM Network fee' : 'Network fee'}
          </span>
          <div className="text-right tabular-nums">
            <div className="text-white font-semibold">
              {fee} {originNetwork.nativeSymbol}
            </div>
            <div className="text-[11px] text-slate-400">
              {formatUsd(
                fee *
                  (tokens.find((t) => t.symbol === originNetwork.nativeSymbol)
                    ?.priceUsd || 0.555)
              )}
            </div>
          </div>
        </div>

        {edWarning && (
          <div className="mt-3 bg-amber-500/10 border border-amber-400/30 rounded-xl p-3 flex items-start gap-2.5 text-xs text-amber-200">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>{edWarning}</span>
          </div>
        )}

        {/* Primary CTA */}
        <div className="mt-auto pt-6 pb-2">
          <button
            disabled={!canSubmit}
            onClick={() => {
              if (!canSubmit || !activeDestNetwork) return;
              onConfirmSend({
                symbol: selectedToken.symbol,
                originNetworkId: originNetwork.id,
                destNetworkId: activeDestNetwork.id,
                recipient: recipient.trim(),
                amount: parsedAmount,
                fee,
              });
            }}
            className={`w-full h-[52px] rounded-2xl font-semibold text-[15px] transition-colors ${
              canSubmit
                ? 'bg-[#1B76FF] hover:bg-[#1563DB] text-white shadow-lg shadow-[#1B76FF]/20'
                : 'bg-[#1A1D28] text-slate-500 cursor-not-allowed'
            }`}
          >
            {ctaLabel}
          </button>
        </div>

        {/* Recipient Network Picker Sheet (On-chain vs Cross-chain XCM) */}
        {showDestPicker && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center">
            <div className="w-full max-w-md bg-[#11131B] border border-white/10 rounded-t-3xl sm:rounded-3xl p-4 max-h-[82vh] flex flex-col">
              <div className="w-10 h-1 rounded-full bg-white/15 mx-auto mb-3" />
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-[17px] font-bold text-white">
                  Recipient network
                </h3>
                <button
                  onClick={() => setShowDestPicker(false)}
                  className="text-slate-400 hover:text-white p-1"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="overflow-y-auto space-y-4 pr-1">
                <div>
                  <div className="text-[12px] font-medium text-slate-400 mb-2">
                    On-chain
                  </div>
                  <button
                    onClick={() => {
                      setDestNetworkId(originNetwork.id);
                      setShowDestPicker(false);
                    }}
                    className="w-full flex items-center justify-between py-2.5 px-2 rounded-xl hover:bg-white/5"
                  >
                    <div className="inline-flex items-center gap-2 bg-white/[0.08] border border-white/10 rounded-lg px-2.5 py-1.5">
                      <ChainTokenIcon symbolOrId={originNetwork.id} size={18} />
                      <span className="text-[12px] font-semibold text-white uppercase">
                        {originNetwork.shortName}
                      </span>
                    </div>
                    <span
                      className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                        activeDestNetwork?.id === originNetwork.id
                          ? 'border-[#1B76FF] bg-[#1B76FF]'
                          : 'border-slate-600'
                      }`}
                    >
                      {activeDestNetwork?.id === originNetwork.id && (
                        <Check className="w-3 h-3 text-white" />
                      )}
                    </span>
                  </button>
                </div>

                {xcmTargets.length > 0 && (
                  <div>
                    <div className="text-[12px] font-medium text-slate-400 mb-2">
                      Cross-chain
                    </div>
                    <div className="space-y-1.5">
                      {xcmTargets.map((target) => {
                        const statusSuffix =
                          target.status === 'paused'
                            ? ' (PAUSED)'
                            : target.status === 'shutting_down'
                            ? ' (SHUTTING DOWN)'
                            : '';
                        const selected = activeDestNetwork?.id === target.id;
                        return (
                          <button
                            key={target.id}
                            disabled={target.status !== 'active'}
                            onClick={() => {
                              setDestNetworkId(target.id);
                              setShowDestPicker(false);
                            }}
                            className={`w-full flex items-center justify-between py-2.5 px-2 rounded-xl transition-colors ${
                              target.status !== 'active'
                                ? 'opacity-50 cursor-not-allowed'
                                : 'hover:bg-white/5'
                            }`}
                          >
                            <div className="inline-flex items-center gap-2 bg-white/[0.08] border border-white/10 rounded-lg px-2.5 py-1.5">
                              <ChainTokenIcon symbolOrId={target.id} size={18} />
                              <span className="text-[12px] font-semibold text-white uppercase">
                                {target.shortName}
                                {statusSuffix}
                              </span>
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
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
