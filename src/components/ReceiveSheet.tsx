import React, { useEffect, useState } from 'react';
import { ArrowLeft, Copy, Check, Share2, Search, X } from 'lucide-react';
import QRCode from 'qrcode';
import {
  NOVA_NETWORKS,
  NovaToken,
  formatTokenAmount,
  formatUsd,
} from '../data/novaRegistry';
import { NovaWalletProfile, formatAddressForChain } from '../crypto/novaKeyring';
import { ChainTokenIcon } from './ChainIcons';

interface ReceiveSheetProps {
  wallet: NovaWalletProfile;
  tokens: NovaToken[];
  initialTokenSymbol?: string;
  onClose: () => void;
  onToast: (msg: string) => void;
}

export const ReceiveSheet: React.FC<ReceiveSheetProps> = ({
  wallet,
  tokens,
  initialTokenSymbol,
  onClose,
  onToast,
}) => {
  const [selectedTokenSymbol, setSelectedTokenSymbol] = useState<string | null>(
    initialTokenSymbol || null
  );
  const [selectedNetworkId, setSelectedNetworkId] = useState<string | null>(null);
  const [selectedVariantLabel, setSelectedVariantLabel] = useState<string | undefined>(
    undefined
  );
  const [search, setSearch] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const selectedToken = tokens.find((t) => t.symbol === selectedTokenSymbol) || null;
  const selectedNetwork =
    NOVA_NETWORKS.find((n) => n.id === selectedNetworkId) || null;

  const activeAddress = selectedNetwork
    ? formatAddressForChain(wallet, selectedNetwork.type, selectedNetwork.ss58Prefix)
    : '';

  const hasValidAddress =
    Boolean(activeAddress) && !activeAddress.includes('unavailable');

  useEffect(() => {
    if (!hasValidAddress) {
      setQrDataUrl('');
      return;
    }
    QRCode.toDataURL(activeAddress, {
      width: 240,
      margin: 1,
      color: { dark: '#0B0D14', light: '#FFFFFF' },
      errorCorrectionLevel: 'H',
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''));
  }, [activeAddress, hasValidAddress]);

  const handleCopy = () => {
    if (!hasValidAddress) {
      onToast('No compatible address on this watch-only wallet');
      return;
    }
    navigator.clipboard?.writeText(activeAddress).catch(() => {});
    setCopied(true);
    onToast('Address copied to clipboard');
    setTimeout(() => setCopied(false), 1800);
  };

  const handleShare = async () => {
    if (!hasValidAddress) {
      onToast('No compatible address on this watch-only wallet');
      return;
    }
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Receive ${selectedTokenSymbol} on ${selectedNetwork?.name}`,
          text: activeAddress,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    handleCopy();
  };

  // Step 1: Pick Token
  if (!selectedToken) {
    const filtered = tokens.filter(
      (t) =>
        t.enabled &&
        (!search ||
          t.symbol.toLowerCase().includes(search.toLowerCase()) ||
          t.name.toLowerCase().includes(search.toLowerCase()))
    );
    return (
      <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
        <div className="w-full max-w-md bg-[#11131B] border border-white/10 rounded-t-3xl sm:rounded-3xl max-h-[88vh] flex flex-col overflow-hidden shadow-2xl">
          <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.06]">
            <button onClick={onClose} className="text-slate-400 hover:text-white p-1">
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-[16px] font-bold text-white">Select token to receive</h2>
            <div className="w-6" />
          </div>

          <div className="p-4">
            <div className="relative mb-3">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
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
                      setSelectedTokenSymbol(t.symbol);
                      if (t.holdings.length === 1) {
                        setSelectedNetworkId(t.holdings[0].networkId);
                        setSelectedVariantLabel(t.holdings[0].variantLabel);
                      }
                    }}
                    className="w-full bg-[#181B26] hover:bg-[#1F2433] border border-white/[0.06] rounded-2xl px-3.5 py-3 flex items-center justify-between transition-colors text-left"
                  >
                    <div className="flex items-center gap-3">
                      <ChainTokenIcon symbolOrId={t.symbol} size={34} />
                      <div>
                        <div className="text-[14px] font-semibold text-white">{t.symbol}</div>
                        <div className="text-[11px] text-slate-400">{t.name}</div>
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

  // Step 2: Select Network for receiving token
  if (!selectedNetwork) {
    return (
      <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
        <div className="w-full max-w-md bg-[#11131B] border border-white/10 rounded-t-3xl sm:rounded-3xl max-h-[88vh] flex flex-col overflow-hidden shadow-2xl">
          <div className="flex items-center justify-between px-4 py-4 border-b border-white/[0.06]">
            <button
              onClick={() => setSelectedTokenSymbol(null)}
              className="text-slate-300 hover:text-white p-1"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="w-6" />
          </div>

          <div className="px-4 pt-3 pb-5 flex-1 overflow-y-auto">
            <h2 className="text-[20px] font-bold text-white mb-4">
              Select network for receiving {selectedToken.symbol}
            </h2>

            <div className="space-y-2">
              {selectedToken.holdings.map((h, idx) => {
                const net = NOVA_NETWORKS.find((n) => n.id === h.networkId);
                if (!net) return null;
                const statusSuffix =
                  net.status === 'paused'
                    ? ' (PAUSED)'
                    : net.status === 'shutting_down'
                    ? ' (SHUTTING DOWN)'
                    : '';
                return (
                  <button
                    key={`${h.networkId}-${idx}`}
                    onClick={() => {
                      setSelectedNetworkId(net.id);
                      setSelectedVariantLabel(h.variantLabel);
                    }}
                    className="w-full bg-[#181B26] hover:bg-[#1F2433] border border-white/[0.06] rounded-2xl px-3.5 py-3 flex items-center justify-between transition-colors text-left"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <ChainTokenIcon symbolOrId={net.id} size={34} />
                      <div className="min-w-0">
                        <div className="text-[14px] font-semibold text-white truncate">
                          {net.name}
                          {statusSuffix}
                        </div>
                        {h.variantLabel && (
                          <div className="text-[11px] text-slate-400">
                            {h.variantLabel}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="text-right tabular-nums shrink-0 pl-2">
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

  // Step 3: White QR Card Modal
  const displayTitle = selectedVariantLabel || selectedToken.symbol;
  return (
    <div className="fixed inset-0 z-50 bg-[#090A0F]/95 backdrop-blur-md flex justify-center overflow-y-auto">
      <div className="w-full max-w-md min-h-screen flex flex-col px-4 py-4">
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={() => {
              if (selectedToken.holdings.length > 1) {
                setSelectedNetworkId(null);
              } else {
                onClose();
              }
            }}
            className="w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center text-white"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="inline-flex items-center gap-1.5 bg-white/[0.08] border border-white/10 rounded-full px-3 py-1">
            <ChainTokenIcon symbolOrId={selectedNetwork.id} size={18} />
            <span className="text-[11px] font-semibold tracking-wider text-slate-200 uppercase">
              {selectedNetwork.shortName}
            </span>
          </div>

          <button
            onClick={onClose}
            className="w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="text-center mb-5">
          <h2 className="text-[20px] font-bold text-white">
            Receive {displayTitle}
          </h2>
          <p className="text-[13px] text-slate-400 mt-1.5 leading-relaxed max-w-[300px] mx-auto">
            Send only {displayTitle} token and tokens in {selectedNetwork.name} network to this address, or you might lose your funds
          </p>
        </div>

        {/* High-contrast White QR Card */}
        <div className="bg-white rounded-[26px] p-6 text-center shadow-2xl mx-auto w-full max-w-[340px]">
          <div className="relative w-[220px] h-[220px] mx-auto flex items-center justify-center">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR code for ${activeAddress}`}
                className="w-full h-full object-contain rounded-xl"
              />
            ) : (
              <div className="w-full h-full bg-slate-100 rounded-xl flex items-center justify-center text-slate-500 text-xs">
                QR unavailable
              </div>
            )}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="p-1 bg-white rounded-full shadow-md">
                <ChainTokenIcon
                  symbolOrId={selectedToken.symbol}
                  size={40}
                  subBadge={selectedNetwork.shortName}
                />
              </div>
            </div>
          </div>

          <div className="mt-4">
            <div className="text-[14px] font-bold text-slate-900">{wallet.name}</div>
            <div className="text-[12px] text-slate-500 font-mono break-all mt-1 px-2 leading-relaxed">
              {activeAddress}
            </div>
          </div>

          <button
            disabled={!hasValidAddress}
            onClick={handleCopy}
            className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#1B76FF] hover:text-[#155CC9] disabled:text-slate-400 disabled:cursor-not-allowed transition-colors py-1.5 px-3 rounded-lg"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copied!' : 'Copy Address'}</span>
          </button>
        </div>

        <div className="mt-auto pt-6 pb-2">
          <button
            disabled={!hasValidAddress}
            onClick={handleShare}
            className="w-full h-[52px] bg-[#1B76FF] hover:bg-[#1665DE] disabled:bg-[#1C1F2A] disabled:text-slate-500 disabled:cursor-not-allowed text-white font-semibold rounded-2xl flex items-center justify-center gap-2 transition-colors shadow-lg shadow-[#1B76FF]/20"
          >
            <Share2 className="w-4 h-4" />
            <span>Share QR code</span>
          </button>
        </div>
      </div>
    </div>
  );
};
