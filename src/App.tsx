import React, { useEffect, useMemo, useState } from 'react';
import {
  Sparkles,
  Megaphone,
  Globe,
  Database,
  Settings,
  ArrowUp,
  ArrowDown,
  ArrowLeftRight,
  SlidersHorizontal,
  Copy,
  Check,
  ChevronRight,
} from 'lucide-react';
import {
  HistoryTx,
  INITIAL_HISTORY,
  INITIAL_REFERENDA,
  INITIAL_STAKING_OPTIONS,
  INITIAL_TOKENS,
  NOVA_NETWORKS,
  NovaToken,
  ReferendumItem,
  StakingOption,
  formatTokenAmount,
  formatUsd,
} from './data/novaRegistry';
import {
  NovaWalletProfile,
  formatAddressForChain,
  truncateAddress,
} from './crypto/novaKeyring';
import { fetchLiveEvmBalance, fetchLiveSubstrateBalance } from './crypto/mainnetProvider';
import { OnboardingView } from './components/OnboardingView';
import { AssetsView } from './components/AssetsView';
import { VoteView } from './components/VoteView';
import { BrowserView } from './components/BrowserView';
import { StakingView } from './components/StakingView';
import { NovaSettingsState, SettingsView } from './components/SettingsView';
import { ReceiveSheet } from './components/ReceiveSheet';
import { SendSheet } from './components/SendSheet';
import { TokenDetailModal } from './components/TokenDetailModal';
import { ManageTokensSheet } from './components/ManageTokensSheet';
import { WalletSwitcherModal } from './components/WalletSwitcherModal';
import {
  PinModal,
  SwapModal,
  TxDetailModal,
  UtilityActionModal,
  WalletConnectModal,
} from './components/UtilityModals';
import { ChainTokenIcon, NovaAvatarBadge } from './components/ChainIcons';

type MainTab = 'assets' | 'vote' | 'browser' | 'staking' | 'settings';

const STORAGE_KEYS = {
  ONBOARDED: 'nova_onboarded_v2',
  WALLETS: 'nova_wallets_v1',
  ACTIVE_ID: 'nova_active_wallet_v1',
  TOKENS: 'nova_tokens_v1',
  HISTORY: 'nova_history_v1',
  REFERENDA: 'nova_referenda_v1',
  STAKING: 'nova_staking_v1',
  SETTINGS: 'nova_settings_v1',
  AUTO_ADD: 'nova_auto_add_v1',
  CUSTOM_RPCS: 'nova_custom_rpcs_v1',
};

const DEFAULT_SETTINGS: NovaSettingsState = {
  pushNotifications: true,
  currency: 'USD',
  language: 'English',
  biometricAuth: true,
  approveWithPin: false,
  openHiddenBalance: false,
  pinHash: null,
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<MainTab>('assets');
  const [wallets, setWallets] = useState<NovaWalletProfile[]>(() =>
    loadJson<NovaWalletProfile[]>(STORAGE_KEYS.WALLETS, [])
  );
  const [activeWalletId, setActiveWalletId] = useState<string>(() =>
    localStorage.getItem(STORAGE_KEYS.ACTIVE_ID) || ''
  );
  const [tokens, setTokens] = useState<NovaToken[]>(() =>
    loadJson<NovaToken[]>(STORAGE_KEYS.TOKENS, INITIAL_TOKENS)
  );
  const [history, setHistory] = useState<HistoryTx[]>(() =>
    loadJson<HistoryTx[]>(STORAGE_KEYS.HISTORY, INITIAL_HISTORY)
  );
  const [referenda, setReferenda] = useState<ReferendumItem[]>(() =>
    loadJson<ReferendumItem[]>(STORAGE_KEYS.REFERENDA, INITIAL_REFERENDA)
  );
  const [stakingOptions, setStakingOptions] = useState<StakingOption[]>(() =>
    loadJson<StakingOption[]>(STORAGE_KEYS.STAKING, INITIAL_STAKING_OPTIONS)
  );
  const [settings, setSettings] = useState<NovaSettingsState>(() =>
    loadJson<NovaSettingsState>(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS)
  );
  const [autoAddNonZero, setAutoAddNonZero] = useState<boolean>(() =>
    loadJson<boolean>(STORAGE_KEYS.AUTO_ADD, true)
  );
  const [customRpcs, setCustomRpcs] = useState<Record<string, string>>(() =>
    loadJson<Record<string, string>>(STORAGE_KEYS.CUSTOM_RPCS, {})
  );

  const [hasOnboarded, setHasOnboarded] = useState<boolean>(
    () => localStorage.getItem(STORAGE_KEYS.ONBOARDED) === 'true'
  );
  const [showOnboardingModal, setShowOnboardingModal] = useState<boolean>(false);

  const [hideBalances, setHideBalances] = useState<boolean>(settings.openHiddenBalance);
  const [groupByNetworks, setGroupByNetworks] = useState<boolean>(false);
  const [pinUnlocked, setPinUnlocked] = useState<boolean>(!settings.approveWithPin);

  // Active modals & sheets
  const [showWalletSwitcher, setShowWalletSwitcher] = useState(false);
  const [showWalletConnect, setShowWalletConnect] = useState(false);
  const [showManageTokens, setShowManageTokens] = useState(false);
  const [sendTokenSymbol, setSendTokenSymbol] = useState<string | undefined | null>(null);
  const [receiveTokenSymbol, setReceiveTokenSymbol] = useState<string | undefined | null>(null);
  const [detailTokenSymbol, setDetailTokenSymbol] = useState<string | null>(null);
  const [swapInitialSymbol, setSwapInitialSymbol] = useState<string | undefined | null>(null);
  const [utilityMode, setUtilityMode] = useState<'buy' | 'gift' | 'debit' | 'halving' | null>(null);
  const [selectedTx, setSelectedTx] = useState<HistoryTx | null>(null);
  const [showSetPinModal, setShowSetPinModal] = useState(false);

  const [toast, setToast] = useState<string | null>(null);
  const [copiedRailAddr, setCopiedRailAddr] = useState<string | null>(null);
  const [isSyncingMainnet, setIsSyncingMainnet] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
  };

  const handleSyncMainnet = async () => {
    if (!activeWallet) return;
    setIsSyncingMainnet(true);
    showToast('Connecting to live mainnet RPC endpoints...');
    try {
      const subPub = activeWallet.substratePublicKeyHex;
      const evmAddr = activeWallet.evmAddress;

      let kusamaRes = { nativeBalance: 0 };
      let polkadotRes = { nativeBalance: 0 };
      let hydraRes = { nativeBalance: 0 };
      let ethRes = { nativeBalance: 0 };
      let baseRes = { nativeBalance: 0 };

      if (subPub) {
        [kusamaRes, polkadotRes, hydraRes] = await Promise.all([
          fetchLiveSubstrateBalance('kusama', subPub, customRpcs),
          fetchLiveSubstrateBalance('polkadot', subPub, customRpcs),
          fetchLiveSubstrateBalance('hydration', subPub, customRpcs),
        ]);
      }
      if (evmAddr) {
        [ethRes, baseRes] = await Promise.all([
          fetchLiveEvmBalance('ethereum', evmAddr, customRpcs),
          fetchLiveEvmBalance('base', evmAddr, customRpcs),
        ]);
      }

      setTokens((prev) =>
        prev.map((t) => {
          if (t.symbol === 'KSM') {
            return {
              ...t,
              holdings: t.holdings.map((h) =>
                h.networkId === 'kusama' ? { ...h, balance: kusamaRes.nativeBalance || h.balance } : h
              ),
            };
          }
          if (t.symbol === 'DOT') {
            return {
              ...t,
              holdings: t.holdings.map((h) =>
                h.networkId === 'polkadot' ? { ...h, balance: polkadotRes.nativeBalance || h.balance } : h
              ),
            };
          }
          if (t.symbol === 'HDX') {
            return {
              ...t,
              holdings: t.holdings.map((h) =>
                h.networkId === 'hydration' ? { ...h, balance: hydraRes.nativeBalance || h.balance } : h
              ),
            };
          }
          if (t.symbol === 'ETH') {
            return {
              ...t,
              holdings: t.holdings.map((h) =>
                h.networkId === 'ethereum'
                  ? { ...h, balance: ethRes.nativeBalance || h.balance }
                  : h.networkId === 'base'
                  ? { ...h, balance: baseRes.nativeBalance || h.balance }
                  : h
              ),
            };
          }
          return t;
        })
      );
      showToast('Live mainnet balances synchronized successfully');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Mainnet sync encountered an error');
    } finally {
      setIsSyncingMainnet(false);
    }
  };

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  // Keep activeWalletId valid when wallets exist
  useEffect(() => {
    if (wallets.length > 0 && (!activeWalletId || !wallets.some((w) => w.id === activeWalletId))) {
      setActiveWalletId(wallets[0].id);
    }
  }, [wallets, activeWalletId]);

  // Persist slices to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.WALLETS, JSON.stringify(wallets));
  }, [wallets]);

  useEffect(() => {
    if (activeWalletId) {
      localStorage.setItem(STORAGE_KEYS.ACTIVE_ID, activeWalletId);
    }
  }, [activeWalletId]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.TOKENS, JSON.stringify(tokens));
  }, [tokens]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.REFERENDA, JSON.stringify(referenda));
  }, [referenda]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.STAKING, JSON.stringify(stakingOptions));
  }, [stakingOptions]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.AUTO_ADD, JSON.stringify(autoAddNonZero));
  }, [autoAddNonZero]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CUSTOM_RPCS, JSON.stringify(customRpcs));
  }, [customRpcs]);

  const activeWallet = useMemo(
    () => wallets.find((w) => w.id === activeWalletId) || wallets[0] || null,
    [wallets, activeWalletId]
  );

  useEffect(() => {
    if (activeWallet) {
      if (activeWallet.id === 'wallet-bot-default') {
        setTokens(loadJson<NovaToken[]>(STORAGE_KEYS.TOKENS, INITIAL_TOKENS));
      } else {
        setTokens((prev) =>
          prev.map((t) => ({
            ...t,
            holdings: t.holdings.map((h) => ({ ...h, balance: 0, locked: 0 })),
          }))
        );
      }
    }
  }, [activeWalletId]);

  const detailToken = useMemo(
    () => tokens.find((t) => t.symbol === detailTokenSymbol) || null,
    [tokens, detailTokenSymbol]
  );

  const nowTime = () => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };

  const todayGroup = () => {
    const d = new Date();
    return d
      .toLocaleDateString('en-US', { day: 'numeric', month: 'long' })
      .toUpperCase();
  };

  const makeHash = () =>
    `0x${Array.from({ length: 24 }, () => Math.floor(Math.random() * 16).toString(16)).join('')}`;

  const handleConfirmSend = ({
    symbol,
    originNetworkId,
    destNetworkId,
    recipient,
    amount,
    fee,
  }: {
    symbol: string;
    originNetworkId: string;
    destNetworkId: string;
    recipient: string;
    amount: number;
    fee: number;
  }) => {
    const originNet = NOVA_NETWORKS.find((n) => n.id === originNetworkId);
    const isXcm = originNetworkId !== destNetworkId;
    const sentToken = tokens.find((t) => t.symbol === symbol);

    setTokens((prev) =>
      prev.map((tok) => {
        // Deduct sent amount (and fee if native token)
        const updatedHoldings = tok.holdings.map((h) => {
          if (h.networkId === originNetworkId && tok.symbol === symbol) {
            const feeDeduct = originNet?.nativeSymbol === symbol ? fee : 0;
            return {
              ...h,
              balance: Math.max(0, Number((h.balance - amount - feeDeduct).toFixed(8))),
            };
          }
          if (
            isXcm &&
            h.networkId === destNetworkId &&
            tok.symbol === symbol &&
            activeWallet &&
            recipient ===
              formatAddressForChain(
                activeWallet,
                NOVA_NETWORKS.find((n) => n.id === destNetworkId)?.type || 'substrate',
                NOVA_NETWORKS.find((n) => n.id === destNetworkId)?.ss58Prefix || 0
              )
          ) {
            return {
              ...h,
              balance: Number((h.balance + amount).toFixed(8)),
            };
          }
          return h;
        });

        // Also deduct native fee if token sent wasn't native
        if (originNet && tok.symbol === originNet.nativeSymbol && tok.symbol !== symbol) {
          return {
            ...tok,
            holdings: updatedHoldings.map((h) =>
              h.networkId === originNetworkId
                ? { ...h, balance: Math.max(h.locked, Number((h.balance - fee).toFixed(8))) }
                : h
            ),
          };
        }

        return { ...tok, holdings: updatedHoldings };
      })
    );

    const tx: HistoryTx = {
      id: `tx-${Date.now()}`,
      dateGroup: todayGroup(),
      type: isXcm ? 'XCM' : 'Transfer',
      symbol,
      networkId: originNetworkId,
      counterparty: truncateAddress(recipient, 10, 8),
      amount,
      usdValue: amount * (sentToken?.priceUsd || 0),
      time: nowTime(),
      direction: 'out',
      extrinsicHash: makeHash(),
    };

    setHistory((prev) => [tx, ...prev]);
    setSendTokenSymbol(null);
    showToast(
      isXcm
        ? `XCM sent ${formatTokenAmount(amount)} ${symbol}`
        : `Sent ${formatTokenAmount(amount)} ${symbol}`
    );
  };

  const handleSwap = (
    fromSymbol: string,
    toSymbol: string,
    payAmount: number,
    receiveAmount: number
  ) => {
    const payTok = tokens.find((t) => t.symbol === fromSymbol);
    setTokens((prev) =>
      prev.map((tok) => {
        if (tok.symbol === fromSymbol) {
          let remainingToDeduct = payAmount;
          return {
            ...tok,
            holdings: tok.holdings.map((h) => {
              const avail = Math.max(0, h.balance - h.locked);
              if (remainingToDeduct <= 0 || avail <= 0) return h;
              const take = Math.min(avail, remainingToDeduct);
              remainingToDeduct -= take;
              return { ...h, balance: Math.max(0, Number((h.balance - take).toFixed(8))) };
            }),
          };
        }
        if (tok.symbol === toSymbol) {
          return {
            ...tok,
            holdings: tok.holdings.map((h, i) =>
              i === 0 ? { ...h, balance: Number((h.balance + receiveAmount).toFixed(8)) } : h
            ),
          };
        }
        return tok;
      })
    );

    const tx: HistoryTx = {
      id: `tx-${Date.now()}`,
      dateGroup: todayGroup(),
      type: 'Swap',
      symbol: fromSymbol,
      networkId: 'hydration',
      counterparty: `Hydration Omnipool -> ${toSymbol}`,
      amount: payAmount,
      usdValue: payAmount * (payTok?.priceUsd || 0),
      time: nowTime(),
      direction: 'self',
      extrinsicHash: makeHash(),
    };
    setHistory((prev) => [tx, ...prev]);
    showToast(`Swapped ${formatTokenAmount(payAmount)} ${fromSymbol} -> ${formatTokenAmount(receiveAmount)} ${toSymbol}`);
  };

  const handleSimulateBuy = (symbol: string, usdAmount: number) => {
    const tok = tokens.find((t) => t.symbol === symbol);
    const qty = tok && tok.priceUsd > 0 ? usdAmount / tok.priceUsd : 0;
    if (qty <= 0) return;

    setTokens((prev) =>
      prev.map((t) =>
        t.symbol === symbol
          ? {
              ...t,
              holdings: t.holdings.map((h, i) =>
                i === 0 ? { ...h, balance: Number((h.balance + qty).toFixed(6)) } : h
              ),
            }
          : t
      )
    );

    setHistory((prev) => [
      {
        id: `tx-${Date.now()}`,
        dateGroup: todayGroup(),
        type: 'Transfer',
        symbol,
        networkId: tok?.holdings[0]?.networkId || 'polkadot',
        counterparty: 'Fiat On-Ramp',
        amount: qty,
        usdValue: usdAmount,
        time: nowTime(),
        direction: 'in',
        extrinsicHash: makeHash(),
      },
      ...prev,
    ]);
    showToast(`Purchased ${formatTokenAmount(qty)} ${symbol}`);
  };

  const handleCreateGift = (symbol: string, amount: number) => {
    const tok = tokens.find((t) => t.symbol === symbol);
    setTokens((prev) =>
      prev.map((t) => {
        if (t.symbol !== symbol) return t;
        let rem = amount;
        return {
          ...t,
          holdings: t.holdings.map((h) => {
            const avail = Math.max(0, h.balance - h.locked);
            if (rem <= 0 || avail <= 0) return h;
            const take = Math.min(avail, rem);
            rem -= take;
            return { ...h, balance: Math.max(0, Number((h.balance - take).toFixed(8))) };
          }),
        };
      })
    );
    setHistory((prev) => [
      {
        id: `tx-${Date.now()}`,
        dateGroup: todayGroup(),
        type: 'Transfer',
        symbol,
        networkId: tok?.holdings[0]?.networkId || 'polkadot',
        counterparty: 'Nova Gift Voucher',
        amount,
        usdValue: amount * (tok?.priceUsd || 0),
        time: nowTime(),
        direction: 'out',
        extrinsicHash: makeHash(),
      },
      ...prev,
    ]);
    showToast(`Wrapped ${formatTokenAmount(amount)} ${symbol} gift`);
  };

  const handleStakeTokens = (stakingId: string, amount: number) => {
    const opt = stakingOptions.find((s) => s.id === stakingId);
    if (!opt) return;

    setStakingOptions((prev) =>
      prev.map((s) =>
        s.id === stakingId
          ? { ...s, yourStake: Number((s.yourStake + amount).toFixed(6)), status: 'ACTIVE' }
          : s
      )
    );

    setTokens((prev) =>
      prev.map((t) => {
        if (t.symbol !== opt.symbol) return t;
        return {
          ...t,
          holdings: t.holdings.map((h) =>
            h.networkId === opt.networkId
              ? { ...h, locked: Number((h.locked + amount).toFixed(6)) }
              : h
          ),
        };
      })
    );

    const tok = tokens.find((t) => t.symbol === opt.symbol);
    setHistory((prev) => [
      {
        id: `tx-${Date.now()}`,
        dateGroup: todayGroup(),
        type: 'Stake',
        symbol: opt.symbol,
        networkId: opt.networkId,
        counterparty: `${opt.name} Nomination Pool`,
        amount,
        usdValue: amount * (tok?.priceUsd || 0),
        time: nowTime(),
        direction: 'self',
        extrinsicHash: makeHash(),
      },
      ...prev,
    ]);
    showToast(`Bonded ${formatTokenAmount(amount)} ${opt.symbol} on ${opt.name}`);
  };

  const handleVoteReferendum = (refId: number, choice: 'Aye' | 'Nay' | 'Abstain') => {
    setReferenda((prev) =>
      prev.map((r) => (r.id === refId ? { ...r, userVote: choice } : r))
    );
    showToast(`Signed OpenGov ${choice} vote for #${refId}`);
  };

  const handleAddCustomToken = (params: {
    networkId: string;
    contractAddress: string;
    symbol: string;
    name: string;
    decimals: number;
  }) => {
    setTokens((prev) => {
      if (prev.some((t) => t.symbol === params.symbol)) {
        return prev.map((t) =>
          t.symbol === params.symbol
            ? {
                ...t,
                enabled: true,
                holdings: t.holdings.some((h) => h.networkId === params.networkId)
                  ? t.holdings
                  : [...t.holdings, { networkId: params.networkId, balance: 0, locked: 0 }],
              }
            : t
        );
      }
      return [
        ...prev,
        {
          symbol: params.symbol,
          name: params.name,
          priceUsd: 0,
          change24h: 0,
          enabled: true,
          isDefaultGroup: false,
          holdings: [{ networkId: params.networkId, balance: 0, locked: 0 }],
        },
      ];
    });
    showToast(`Added ${params.symbol} custom token`);
  };

  const handleOnboardingComplete = (profile: NovaWalletProfile) => {
    setWallets((prev) => {
      const exists = prev.some((w) => w.id === profile.id);
      return exists ? prev.map((w) => (w.id === profile.id ? profile : w)) : [...prev, profile];
    });
    setActiveWalletId(profile.id);
    localStorage.setItem(STORAGE_KEYS.ONBOARDED, 'true');
    setHasOnboarded(true);
    setShowOnboardingModal(false);
    setActiveTab('assets');
  };

  if (!hasOnboarded || !activeWallet || showOnboardingModal) {
    return (
      <>
        {toast && (
          <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] bg-[#161B2E] border border-[#1B76FF]/40 text-white px-4 py-2.5 rounded-2xl shadow-2xl text-xs font-semibold flex items-center gap-2 whitespace-nowrap">
            <span className="w-2 h-2 rounded-full bg-[#38BDF8]" />
            <span>{toast}</span>
          </div>
        )}
        <OnboardingView
          onComplete={handleOnboardingComplete}
          onCancel={
            hasOnboarded && activeWallet
              ? () => setShowOnboardingModal(false)
              : undefined
          }
          onToast={showToast}
        />
      </>
    );
  }

  const navItems: { id: MainTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'assets', label: 'Assets', icon: Sparkles },
    { id: 'vote', label: 'Vote', icon: Megaphone },
    { id: 'browser', label: 'Browser', icon: Globe },
    { id: 'staking', label: 'Staking', icon: Database },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const ksmAddr = formatAddressForChain(activeWallet, 'substrate', 2);
  const dotAddr = formatAddressForChain(activeWallet, 'substrate', 0);
  const hdxAddr = formatAddressForChain(activeWallet, 'substrate', 63);
  const evmAddr = formatAddressForChain(activeWallet, 'evm', 0);

  return (
    <div className="min-h-screen nova-ambient-bg text-white flex flex-col">
      {/* PIN Lock Screen */}
      {settings.approveWithPin && !pinUnlocked && (
        <PinModal
          mode="unlock"
          expectedPinHash={settings.pinHash}
          biometricEnabled={settings.biometricAuth}
          onSetPin={() => {}}
          onUnlock={() => setPinUnlocked(true)}
        />
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] bg-[#161B2E] border border-[#1B76FF]/40 text-white px-4 py-2.5 rounded-2xl shadow-2xl text-xs font-semibold flex items-center gap-2 whitespace-nowrap">
          <span className="w-2 h-2 rounded-full bg-[#38BDF8]" />
          <span>{toast}</span>
        </div>
      )}

      {/* Responsive Desktop + Mobile Layout */}
      <div className="flex-1 w-full max-w-[1320px] mx-auto lg:px-6 lg:py-6 lg:grid lg:grid-cols-[240px_minmax(0,1fr)_340px] lg:gap-6">
        {/* Desktop Left Navigation Rail */}
        <aside className="hidden lg:flex flex-col justify-between bg-[#0E111C]/85 border border-white/[0.07] rounded-3xl p-4 h-[calc(100vh-48px)] sticky top-6">
          <div className="space-y-6">
            <div className="flex items-center gap-3 px-2 pt-1">
              <NovaAvatarBadge size={36} className="rounded-xl" />
              <div>
                <div className="text-base font-bold tracking-tight text-white">NovaWallet</div>
                <div className="text-[11px] text-slate-400">Kusama · Polkadot · EVM</div>
              </div>
            </div>

            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-semibold transition-colors ${
                      active
                        ? 'bg-[#1B76FF]/15 text-[#38BDF8] border border-[#1B76FF]/30'
                        : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                    }`}
                  >
                    <Icon className="w-[18px] h-[18px]" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <button
            onClick={() => setShowWalletSwitcher(true)}
            className="bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.07] rounded-2xl p-3 flex items-center justify-between transition-colors text-left"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <NovaAvatarBadge size={32} />
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">{activeWallet.name}</div>
                <div className="text-[11px] font-mono text-slate-400 truncate">
                  {truncateAddress(ksmAddr, 6, 4)}
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
          </button>
        </aside>

        {/* Center Main Screen */}
        <main className="w-full max-w-lg mx-auto lg:max-w-none px-4 pt-3 pb-24 lg:pb-6 lg:px-0">
          {activeTab === 'assets' && (
            <AssetsView
              wallet={activeWallet}
              tokens={tokens}
              hideBalances={hideBalances}
              onToggleHideBalances={() => setHideBalances((v) => !v)}
              groupByNetworks={groupByNetworks}
              onToggleGroupByNetworks={() => setGroupByNetworks((v) => !v)}
              onOpenWalletSwitcher={() => setShowWalletSwitcher(true)}
              onOpenWalletConnect={() => setShowWalletConnect(true)}
              onOpenSend={(sym) => setSendTokenSymbol(sym ?? '')}
              onOpenReceive={(sym) => setReceiveTokenSymbol(sym ?? '')}
              onOpenSwap={() => setSwapInitialSymbol('')}
              onOpenBuySell={() => setUtilityMode('buy')}
              onOpenGift={() => setUtilityMode('gift')}
              onOpenDebitCard={() => setUtilityMode('debit')}
              onOpenTokenDetail={(tok) => setDetailTokenSymbol(tok.symbol)}
              onOpenManageTokens={() => setShowManageTokens(true)}
              onOpenHalvingLearnMore={() => setUtilityMode('halving')}
              onSyncMainnet={handleSyncMainnet}
              isSyncingMainnet={isSyncingMainnet}
            />
          )}

          {activeTab === 'vote' && (
            <VoteView
              tokens={tokens}
              referenda={referenda}
              watchOnly={activeWallet.watchOnly}
              onVoteReferendum={handleVoteReferendum}
              onOpenWalletSwitcher={() => setShowWalletSwitcher(true)}
            />
          )}

          {activeTab === 'browser' && (
            <BrowserView
              wallet={activeWallet}
              onOpenWalletSwitcher={() => setShowWalletSwitcher(true)}
              onToast={showToast}
            />
          )}

          {activeTab === 'staking' && (
            <StakingView
              tokens={tokens}
              stakingOptions={stakingOptions}
              hideBalances={hideBalances}
              watchOnly={activeWallet.watchOnly}
              onStakeTokens={handleStakeTokens}
              onOpenWalletSwitcher={() => setShowWalletSwitcher(true)}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              wallet={activeWallet}
              settings={settings}
              customRpcs={customRpcs}
              onUpdateCustomRpcs={(patch) => setCustomRpcs(patch)}
              onUpdateSettings={(patch) =>
                setSettings((prev) => ({ ...prev, ...patch }))
              }
              onOpenWalletSwitcher={() => setShowWalletSwitcher(true)}
              onOpenWalletConnect={() => setShowWalletConnect(true)}
              onOpenSetPin={() => setShowSetPinModal(true)}
              onToast={showToast}
            />
          )}
        </main>

        {/* Desktop Right Context Inspector */}
        <aside className="hidden lg:flex flex-col gap-4 h-[calc(100vh-48px)] sticky top-6 overflow-y-auto">
          {/* Unified SS58 & EVM Address Book */}
          <div className="bg-[#0E111C]/85 border border-white/[0.07] rounded-3xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Multi-Chain Accounts</h3>
              <button
                onClick={() => setShowWalletSwitcher(true)}
                className="text-xs text-[#38BDF8] font-semibold hover:text-white"
              >
                Switch
              </button>
            </div>
            <div className="space-y-2">
              {[
                { netId: 'kusama', label: 'Kusama (SS58)', addr: ksmAddr },
                { netId: 'polkadot', label: 'Polkadot (SS58)', addr: dotAddr },
                { netId: 'hydration', label: 'Hydration (SS58)', addr: hdxAddr },
                { netId: 'ethereum', label: 'EVM Unified (0x)', addr: evmAddr },
              ].map((row) => (
                <div
                  key={row.netId}
                  className="bg-white/[0.04] border border-white/[0.05] rounded-2xl px-3 py-2 flex items-center justify-between"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ChainTokenIcon symbolOrId={row.netId} size={24} />
                    <div className="min-w-0">
                      <div className="text-[11px] text-slate-400">{row.label}</div>
                      <div className="text-xs font-mono text-slate-200 truncate">
                        {row.addr.includes('unavailable')
                          ? 'Not linked'
                          : truncateAddress(row.addr, 7, 5)}
                      </div>
                    </div>
                  </div>
                  <button
                    disabled={!row.addr || row.addr.includes('unavailable')}
                    onClick={() => {
                      if (!row.addr || row.addr.includes('unavailable')) return;
                      navigator.clipboard?.writeText(row.addr).catch(() => {});
                      setCopiedRailAddr(row.netId);
                      showToast(`${row.label} copied`);
                      setTimeout(() => setCopiedRailAddr(null), 1600);
                    }}
                    className="p-1.5 text-slate-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    {copiedRailAddr === row.netId ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-[#0E111C]/85 border border-white/[0.07] rounded-3xl p-4 space-y-2.5">
            <h3 className="text-sm font-bold text-white">Quick Actions</h3>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setSendTokenSymbol('')}
                className="py-2.5 px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-xs font-semibold text-white flex items-center gap-2"
              >
                <ArrowUp className="w-3.5 h-3.5 text-[#38BDF8]" />
                <span>Send / XCM</span>
              </button>
              <button
                onClick={() => setReceiveTokenSymbol('')}
                className="py-2.5 px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-xs font-semibold text-white flex items-center gap-2"
              >
                <ArrowDown className="w-3.5 h-3.5 text-emerald-400" />
                <span>Receive QR</span>
              </button>
              <button
                onClick={() => setSwapInitialSymbol('')}
                className="py-2.5 px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-xs font-semibold text-white flex items-center gap-2"
              >
                <ArrowLeftRight className="w-3.5 h-3.5 text-amber-400" />
                <span>Swap</span>
              </button>
              <button
                onClick={() => setShowManageTokens(true)}
                className="py-2.5 px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-xs font-semibold text-white flex items-center gap-2"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-slate-300" />
                <span>Manage Tokens</span>
              </button>
            </div>
          </div>

          {/* Recent Extrinsics */}
          <div className="bg-[#0E111C]/85 border border-white/[0.07] rounded-3xl p-4 space-y-3 flex-1">
            <h3 className="text-sm font-bold text-white">Recent Extrinsics</h3>
            <div className="space-y-2">
              {history.slice(0, 6).map((tx) => (
                <button
                  key={tx.id}
                  onClick={() => setSelectedTx(tx)}
                  className="w-full bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.04] rounded-xl px-3 py-2 flex items-center justify-between text-left transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white">
                      {tx.type} · {tx.symbol}
                    </div>
                    <div className="text-[11px] font-mono text-slate-400 truncate">
                      {tx.counterparty}
                    </div>
                  </div>
                  <div className="text-right tabular-nums shrink-0 pl-2">
                    <div className="text-xs font-semibold text-white">
                      {tx.direction === 'in' ? '+' : '-'}
                      {formatTokenAmount(tx.amount)}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {formatUsd(tx.usdValue)}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* Mobile Fixed 5-Tab Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0D0F18]/95 backdrop-blur-lg border-t border-white/[0.08]">
        <div className="max-w-lg mx-auto grid grid-cols-5 h-16 px-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 transition-colors ${
                  active ? 'text-[#1B76FF]' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-semibold whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals & Sheets */}
      {detailToken && (
        <TokenDetailModal
          token={detailToken}
          history={history}
          hideBalances={hideBalances}
          onClose={() => setDetailTokenSymbol(null)}
          onSend={(sym) => {
            setDetailTokenSymbol(null);
            setSendTokenSymbol(sym);
          }}
          onReceive={(sym) => {
            setDetailTokenSymbol(null);
            setReceiveTokenSymbol(sym);
          }}
          onSwap={(sym) => {
            setDetailTokenSymbol(null);
            setSwapInitialSymbol(sym);
          }}
          onBuySell={() => {
            setDetailTokenSymbol(null);
            setUtilityMode('buy');
          }}
          onSelectTx={(tx) => setSelectedTx(tx)}
        />
      )}

      {receiveTokenSymbol !== null && (
        <ReceiveSheet
          wallet={activeWallet}
          tokens={tokens}
          initialTokenSymbol={receiveTokenSymbol || undefined}
          onClose={() => setReceiveTokenSymbol(null)}
          onToast={showToast}
        />
      )}

      {sendTokenSymbol !== null && (
        <SendSheet
          wallet={activeWallet}
          allWallets={wallets}
          tokens={tokens}
          initialTokenSymbol={sendTokenSymbol || undefined}
          onClose={() => setSendTokenSymbol(null)}
          onConfirmSend={handleConfirmSend}
        />
      )}

      {showManageTokens && (
        <ManageTokensSheet
          tokens={tokens}
          autoAddNonZero={autoAddNonZero}
          onToggleAutoAddNonZero={() => setAutoAddNonZero((v) => !v)}
          onToggleTokenEnabled={(sym) =>
            setTokens((prev) =>
              prev.map((t) => (t.symbol === sym ? { ...t, enabled: !t.enabled } : t))
            )
          }
          onAddCustomToken={handleAddCustomToken}
          onClose={() => setShowManageTokens(false)}
        />
      )}

      {showWalletSwitcher && (
        <WalletSwitcherModal
          wallets={wallets}
          activeWalletId={activeWallet.id}
          onSelectWallet={(id) => setActiveWalletId(id)}
          onAddWallet={(profile) => {
            setWallets((prev) => [...prev, profile]);
            setActiveWalletId(profile.id);
          }}
          onDeleteWallet={(id) => {
            setWallets((prev) => {
              const next = prev.filter((w) => w.id !== id);
              if (activeWalletId === id && next.length > 0) {
                setActiveWalletId(next[0].id);
              }
              return next;
            });
            showToast('Wallet removed');
          }}
          onOpenFullOnboarding={() => setShowOnboardingModal(true)}
          onClose={() => setShowWalletSwitcher(false)}
          onToast={showToast}
        />
      )}

      {swapInitialSymbol !== null && (
        <SwapModal
          tokens={tokens}
          initialPaySymbol={swapInitialSymbol || undefined}
          watchOnly={activeWallet.watchOnly}
          onSwap={handleSwap}
          onClose={() => setSwapInitialSymbol(null)}
        />
      )}

      {utilityMode && (
        <UtilityActionModal
          mode={utilityMode}
          tokens={tokens}
          watchOnly={activeWallet.watchOnly}
          onClose={() => setUtilityMode(null)}
          onSimulateBuy={handleSimulateBuy}
          onCreateGift={handleCreateGift}
          onOpenStaking={() => setActiveTab('staking')}
          onToast={showToast}
        />
      )}

      {showWalletConnect && (
        <WalletConnectModal
          wallet={activeWallet}
          onClose={() => setShowWalletConnect(false)}
          onToast={showToast}
        />
      )}

      {selectedTx && (
        <TxDetailModal
          tx={selectedTx}
          onClose={() => setSelectedTx(null)}
          onToast={showToast}
        />
      )}

      {showSetPinModal && (
        <PinModal
          mode="set"
          expectedPinHash={settings.pinHash}
          biometricEnabled={settings.biometricAuth}
          onSetPin={(hash) => {
            setSettings((prev) => ({ ...prev, pinHash: hash, approveWithPin: true }));
            showToast('Security PIN updated');
          }}
          onUnlock={() => {}}
          onClose={() => setShowSetPinModal(false)}
        />
      )}
    </div>
  );
};

export default App;
