import React, { useState } from 'react';
import {
  Wallet,
  Network,
  Bell,
  CircleDollarSign,
  Languages,
  Palette,
  ShieldCheck,
  Cloud,
  ScanFace,
  Lock,
  EyeOff,
  Grid,
  Mail,
  BookOpen,
  Star,
  Send,
  Globe,
  Code2,
  FileText,
  ChevronRight,
  Link2,
  X,
  Copy,
  Check,
} from 'lucide-react';
import {
  NovaWalletProfile,
  decodeVaultBlob,
  formatAddressForChain,
  truncateAddress,
} from '../crypto/novaKeyring';
import { NOVA_NETWORKS } from '../data/novaRegistry';
import { ChainTokenIcon, NovaAvatarBadge } from './ChainIcons';

export interface NovaSettingsState {
  pushNotifications: boolean;
  currency: 'USD' | 'EUR' | 'GBP';
  language: string;
  biometricAuth: boolean;
  approveWithPin: boolean;
  openHiddenBalance: boolean;
  pinHash: string | null;
}

interface SettingsViewProps {
  wallet: NovaWalletProfile;
  settings: NovaSettingsState;
  customRpcs: Record<string, string>;
  onUpdateCustomRpcs: (patch: Record<string, string>) => void;
  onUpdateSettings: (patch: Partial<NovaSettingsState>) => void;
  onOpenWalletSwitcher: () => void;
  onOpenWalletConnect: () => void;
  onOpenSetPin: () => void;
  onToast: (msg: string) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  wallet,
  settings,
  customRpcs,
  onUpdateCustomRpcs,
  onUpdateSettings,
  onOpenWalletSwitcher,
  onOpenWalletConnect,
  onOpenSetPin,
  onToast,
}) => {
  const [showNetworksModal, setShowNetworksModal] = useState(false);
  const [showCustomRpcModal, setShowCustomRpcModal] = useState(false);
  const [showBackupModal, setShowBackupModal] = useState(false);
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [selectedRpcNetId, setSelectedRpcNetId] = useState('polkadot');
  const [customRpcUrlInput, setCustomRpcUrlInput] = useState('');

  const secret = decodeVaultBlob(wallet.encryptedMnemonic);

  const Toggle: React.FC<{ checked: boolean; onChange: () => void }> = ({
    checked,
    onChange,
  }) => (
    <button
      onClick={onChange}
      className={`w-12 h-7 rounded-full p-0.5 transition-colors shrink-0 ${
        checked ? 'bg-[#1B76FF]' : 'bg-white/15'
      }`}
    >
      <div
        className={`w-6 h-6 rounded-full bg-white shadow-sm transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );

  return (
    <div className="space-y-5 pb-8">
      {/* Header */}
      <div className="flex items-center justify-between pt-1">
        <h1 className="text-[28px] font-bold tracking-tight text-white">Settings</h1>
        <button onClick={onOpenWalletSwitcher}>
          <NovaAvatarBadge size={36} />
        </button>
      </div>

      {/* Active Wallet Card */}
      <button
        onClick={onOpenWalletSwitcher}
        className="w-full bg-white/[0.06] hover:bg-white/[0.09] border border-white/[0.07] rounded-2xl px-4 py-3 flex items-center justify-between transition-colors"
      >
        <div className="flex items-center gap-3">
          <NovaAvatarBadge size={34} />
          <div className="text-left">
            <div className="text-[15px] font-semibold text-white">{wallet.name}</div>
            <div className="text-[11px] font-mono text-slate-400">
              {truncateAddress(formatAddressForChain(wallet, 'substrate', 2))}
            </div>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-slate-500" />
      </button>

      {/* GENERAL */}
      <div>
        <div className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase mb-2 px-1">
          GENERAL
        </div>
        <div className="bg-white/[0.05] border border-white/[0.07] rounded-2xl divide-y divide-white/[0.05]">
          <button
            onClick={onOpenWalletSwitcher}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white/[0.03]"
          >
            <div className="flex items-center gap-3">
              <Wallet className="w-[18px] h-[18px] text-[#1B76FF]" />
              <span className="text-[14px] font-medium text-white">Wallets</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500" />
          </button>
          <button
            onClick={onOpenWalletConnect}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white/[0.03]"
          >
            <div className="flex items-center gap-3">
              <Link2 className="w-[18px] h-[18px] text-[#1B76FF]" />
              <span className="text-[14px] font-medium text-white">WalletConnect</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500" />
          </button>
          <button
            onClick={() => setShowNetworksModal(true)}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white/[0.03]"
          >
            <div className="flex items-center gap-3">
              <Network className="w-[18px] h-[18px] text-[#1B76FF]" />
              <span className="text-[14px] font-medium text-white">Networks</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500" />
          </button>
          <button
            onClick={() => setShowCustomRpcModal(true)}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white/[0.03]"
          >
            <div className="flex items-center gap-3">
              <Code2 className="w-[18px] h-[18px] text-[#1B76FF]" />
              <span className="text-[14px] font-medium text-white">Custom RPC Endpoints</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500" />
          </button>
        </div>
      </div>

      {/* PREFERENCES */}
      <div>
        <div className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase mb-2 px-1">
          PREFERENCES
        </div>
        <div className="bg-white/[0.05] border border-white/[0.07] rounded-2xl divide-y divide-white/[0.05]">
          <button
            onClick={() =>
              onUpdateSettings({ pushNotifications: !settings.pushNotifications })
            }
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white/[0.03]"
          >
            <div className="flex items-center gap-3">
              <Bell className="w-[18px] h-[18px] text-[#1B76FF]" />
              <span className="text-[14px] font-medium text-white">
                Push notifications
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span>{settings.pushNotifications ? 'On' : 'Off'}</span>
              <ChevronRight className="w-4 h-4 text-slate-500" />
            </div>
          </button>
          <button
            onClick={() => {
              const order: ('USD' | 'EUR' | 'GBP')[] = ['USD', 'EUR', 'GBP'];
              const next = order[(order.indexOf(settings.currency) + 1) % order.length];
              onUpdateSettings({ currency: next });
              onToast(`Display currency set to ${next}`);
            }}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white/[0.03]"
          >
            <div className="flex items-center gap-3">
              <CircleDollarSign className="w-[18px] h-[18px] text-[#1B76FF]" />
              <span className="text-[14px] font-medium text-white">Currency</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span>{settings.currency}</span>
              <ChevronRight className="w-4 h-4 text-slate-500" />
            </div>
          </button>
          <button
            onClick={() => onToast('Language: English (Default)')}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white/[0.03]"
          >
            <div className="flex items-center gap-3">
              <Languages className="w-[18px] h-[18px] text-[#1B76FF]" />
              <span className="text-[14px] font-medium text-white">Language</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span>{settings.language}</span>
              <ChevronRight className="w-4 h-4 text-slate-500" />
            </div>
          </button>
          <button
            onClick={() => onToast('Nova Obsidian Dark Theme Active')}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white/[0.03]"
          >
            <div className="flex items-center gap-3">
              <Palette className="w-[18px] h-[18px] text-[#1B76FF]" />
              <span className="text-[14px] font-medium text-white">Appearance</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500" />
          </button>
          <button
            onClick={() =>
              onUpdateSettings({ openHiddenBalance: !settings.openHiddenBalance })
            }
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white/[0.03]"
          >
            <div className="flex items-center gap-3">
              <ShieldCheck className="w-[18px] h-[18px] text-[#1B76FF]" />
              <span className="text-[14px] font-medium text-white">Privacy</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500" />
          </button>
        </div>
      </div>

      {/* SECURITY */}
      <div>
        <div className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase mb-2 px-1">
          SECURITY
        </div>
        <div className="bg-white/[0.05] border border-white/[0.07] rounded-2xl divide-y divide-white/[0.05]">
          <button
            onClick={() => setShowBackupModal(true)}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white/[0.03]"
          >
            <div className="flex items-center gap-3">
              <Cloud className="w-[18px] h-[18px] text-[#1B76FF]" />
              <span className="text-[14px] font-medium text-white">Backup</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500" />
          </button>
          <div className="px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <ScanFace className="w-[18px] h-[18px] text-[#1B76FF]" />
              <span className="text-[14px] font-medium text-white">Biometric auth</span>
            </div>
            <Toggle
              checked={settings.biometricAuth}
              onChange={() =>
                onUpdateSettings({ biometricAuth: !settings.biometricAuth })
              }
            />
          </div>
          <div className="px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Lock className="w-[18px] h-[18px] text-[#1B76FF]" />
              <span className="text-[14px] font-medium text-white">Approve with PIN</span>
            </div>
            <Toggle
              checked={settings.approveWithPin}
              onChange={() => {
                if (!settings.pinHash && !settings.approveWithPin) {
                  onOpenSetPin();
                } else {
                  onUpdateSettings({ approveWithPin: !settings.approveWithPin });
                }
              }}
            />
          </div>
          <div className="px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <EyeOff className="w-[18px] h-[18px] text-[#1B76FF]" />
              <span className="text-[14px] font-medium text-white">
                Open app with hidden balance
              </span>
            </div>
            <Toggle
              checked={settings.openHiddenBalance}
              onChange={() =>
                onUpdateSettings({ openHiddenBalance: !settings.openHiddenBalance })
              }
            />
          </div>
          <button
            onClick={onOpenSetPin}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white/[0.03]"
          >
            <div className="flex items-center gap-3">
              <Grid className="w-[18px] h-[18px] text-[#1B76FF]" />
              <span className="text-[14px] font-medium text-white">Change PIN code</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500" />
          </button>
        </div>
      </div>

      {/* SUPPORT & FEEDBACK */}
      <div>
        <div className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase mb-2 px-1">
          SUPPORT &amp; FEEDBACK
        </div>
        <div className="bg-white/[0.05] border border-white/[0.07] rounded-2xl divide-y divide-white/[0.05]">
          {[
            { label: 'Get support via Email', icon: Mail },
            { label: 'Wiki & Help Center', icon: BookOpen },
            { label: 'Rate us', icon: Star },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                onClick={() => onToast(`${item.label} opened`)}
                className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white/[0.03]"
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-[18px] h-[18px] text-[#1B76FF]" />
                  <span className="text-[14px] font-medium text-white">{item.label}</span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-500" />
              </button>
            );
          })}
        </div>
      </div>

      {/* COMMUNITY & ABOUT */}
      <div>
        <div className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase mb-2 px-1">
          COMMUNITY
        </div>
        <div className="bg-white/[0.05] border border-white/[0.07] rounded-2xl divide-y divide-white/[0.05]">
          {[
            { label: 'Telegram', icon: Send },
            { label: 'Twitter', icon: Globe },
            { label: 'Youtube', icon: Globe },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                onClick={() => onToast(`Opening ${item.label}`)}
                className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white/[0.03]"
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-[18px] h-[18px] text-[#1B76FF]" />
                  <span className="text-[14px] font-medium text-white">{item.label}</span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-500" />
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <div className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase mb-2 px-1">
          ABOUT
        </div>
        <div className="bg-white/[0.05] border border-white/[0.07] rounded-2xl divide-y divide-white/[0.05]">
          {[
            { label: 'Website', icon: Globe },
            { label: 'Github', icon: Code2 },
            { label: 'Terms and Conditions', icon: FileText },
            { label: 'Privacy policy', icon: FileText },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                onClick={() => onToast(item.label)}
                className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white/[0.03]"
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-[18px] h-[18px] text-[#1B76FF]" />
                  <span className="text-[14px] font-medium text-white">{item.label}</span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-500" />
              </button>
            );
          })}
        </div>
      </div>

      {/* Footer Brand Mark */}
      <div className="pt-3 flex flex-col items-center gap-2 text-center">
        <NovaAvatarBadge size={42} className="rounded-xl" />
        <span className="text-xs text-slate-500">Nova Wallet · Kusama &amp; Polkadot</span>
      </div>

      {/* Networks Modal */}
      {showNetworksModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-md bg-[#11131B] border border-white/10 rounded-t-3xl sm:rounded-3xl p-4 max-h-[82vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
              <h3 className="text-base font-bold text-white">
                Supported Networks ({NOVA_NETWORKS.length})
              </h3>
              <button
                onClick={() => setShowNetworksModal(false)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-y-auto space-y-2 pt-3 pr-1">
              {NOVA_NETWORKS.map((net) => (
                <div
                  key={net.id}
                  className="bg-[#181B26] border border-white/[0.06] rounded-xl px-3 py-2.5 flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <ChainTokenIcon symbolOrId={net.id} size={28} />
                    <div>
                      <div className="text-sm font-semibold text-white">{net.name}</div>
                      <div className="text-[11px] text-slate-400">
                        {net.type === 'substrate'
                          ? `Substrate · SS58 Prefix ${net.ss58Prefix}`
                          : `EVM · Chain ID ${net.ss58Prefix}`}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`text-[10px] font-semibold uppercase ${
                      net.status === 'active'
                        ? 'text-emerald-400'
                        : net.status === 'paused'
                        ? 'text-amber-400'
                        : 'text-rose-400'
                    }`}
                  >
                    {net.status.replace('_', ' ')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Custom RPC Modal */}
      {showCustomRpcModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-md bg-[#11131B] border border-white/10 rounded-t-3xl sm:rounded-3xl p-5 space-y-4 shadow-2xl max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-2 border-b border-white/[0.06]">
              <h3 className="text-base font-bold text-white">Custom RPC Endpoints</h3>
              <button
                onClick={() => setShowCustomRpcModal(false)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 overflow-y-auto flex-1 pr-1">
              <p className="text-xs text-slate-400 leading-relaxed">
                Connect directly to your preferred mainnet WebSocket (WSS) or HTTP RPC node for live on-chain balances and extrinsics.
              </p>

              <div>
                <label className="text-xs text-slate-400 mb-1 block">Select Network</label>
                <select
                  value={selectedRpcNetId}
                  onChange={(e) => {
                    setSelectedRpcNetId(e.target.value);
                    setCustomRpcUrlInput(customRpcs[e.target.value] || '');
                  }}
                  className="w-full bg-[#181B26] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#1B76FF]"
                >
                  {NOVA_NETWORKS.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.name} ({n.nativeSymbol})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-slate-400 mb-1 block">Custom RPC URL (wss:// or https://)</label>
                <input
                  type="text"
                  value={customRpcUrlInput}
                  onChange={(e) => setCustomRpcUrlInput(e.target.value)}
                  placeholder="e.g. wss://rpc.polkadot.io"
                  className="w-full bg-[#181B26] border border-white/10 focus:border-[#1B76FF] rounded-xl px-3.5 py-2.5 text-xs font-mono text-white placeholder-slate-500 focus:outline-none"
                />
              </div>

              <button
                onClick={() => {
                  const updated = { ...customRpcs };
                  if (!customRpcUrlInput.trim()) {
                    delete updated[selectedRpcNetId];
                  } else {
                    updated[selectedRpcNetId] = customRpcUrlInput.trim();
                  }
                  onUpdateCustomRpcs(updated);
                  onToast(`Updated RPC for ${selectedRpcNetId}`);
                }}
                className="w-full h-[46px] bg-[#1B76FF] hover:bg-[#1563DB] text-white font-semibold rounded-xl text-sm transition-colors"
              >
                Save Custom Endpoint
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Backup Recovery Modal */}
      {showBackupModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-md bg-[#11131B] border border-white/10 rounded-t-3xl sm:rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Backup Secrets</h3>
              <button
                onClick={() => setShowBackupModal(false)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {wallet.watchOnly ? (
              <p className="text-sm text-slate-400">
                Watch-only wallets have no recovery phrase or private key.
              </p>
            ) : (
              <>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Never share your recovery phrase. It controls both your Kusama/Polkadot Substrate keys and unified EVM account.
                </p>
                <div className="bg-[#181B26] border border-white/10 rounded-2xl p-4 font-mono text-xs text-white leading-relaxed break-words">
                  {secret || 'Unavailable'}
                </div>
                <button
                  onClick={() => {
                    if (!secret) return;
                    navigator.clipboard?.writeText(secret).catch(() => {});
                    setCopiedSecret(true);
                    onToast('Recovery phrase copied');
                    setTimeout(() => setCopiedSecret(false), 1800);
                  }}
                  className="w-full h-[46px] bg-[#1B76FF] hover:bg-[#1563DB] text-white font-semibold rounded-xl text-sm flex items-center justify-center gap-2"
                >
                  {copiedSecret ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedSecret ? 'Copied' : 'Copy Recovery Phrase'}</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
