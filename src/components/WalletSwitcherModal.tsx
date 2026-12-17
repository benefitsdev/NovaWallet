import React, { useState } from 'react';
import {
  X,
  Plus,
  Check,
  Copy,
  Trash2,
  Eye,
  KeyRound,
  Shield,
  ArrowLeft,
  Cpu,
} from 'lucide-react';
import {
  NovaWalletProfile,
  decodeVaultBlob,
  formatAddressForChain,
  generateUnifiedWallet,
  importWalletFromMnemonic,
  importWalletFromSeed,
  importWatchOnlyWallet,
  truncateAddress,
} from '../crypto/novaKeyring';
import { NovaAvatarBadge } from './ChainIcons';

interface WalletSwitcherModalProps {
  wallets: NovaWalletProfile[];
  activeWalletId: string;
  onSelectWallet: (id: string) => void;
  onAddWallet: (profile: NovaWalletProfile) => void;
  onDeleteWallet: (id: string) => void;
  onOpenFullOnboarding?: () => void;
  onClose: () => void;
  onToast: (msg: string) => void;
}

type ModalScreen = 'list' | 'create' | 'import';
type ImportMode = 'mnemonic' | 'seed' | 'watch';

export const WalletSwitcherModal: React.FC<WalletSwitcherModalProps> = ({
  wallets,
  activeWalletId,
  onSelectWallet,
  onAddWallet,
  onDeleteWallet,
  onOpenFullOnboarding,
  onClose,
  onToast,
}) => {
  const [screen, setScreen] = useState<ModalScreen>('list');
  const [importMode, setImportMode] = useState<ImportMode>('mnemonic');

  const [newName, setNewName] = useState('');
  const [generatedWallet, setGeneratedWallet] = useState<{
    profile: NovaWalletProfile;
    words: string[];
    mnemonic: string;
  } | null>(null);
  const [backupConfirmed, setBackupConfirmed] = useState(false);

  const [importName, setImportName] = useState('');
  const [importInput, setImportInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyAddr = (value: string, label: string) => {
    if (!value || value.includes('unavailable')) return;
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedKey(label);
    onToast(`${label} copied`);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  const handleGenerate = async () => {
    setErrorMsg('');
    setBusy(true);
    try {
      const res = await generateUnifiedWallet(newName.trim() || `Wallet ${wallets.length + 1}`);
      setGeneratedWallet(res);
      setBackupConfirmed(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to generate wallet');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmCreate = () => {
    if (!generatedWallet || !backupConfirmed) return;
    onAddWallet(generatedWallet.profile);
    onToast(`Created ${generatedWallet.profile.name}`);
    onClose();
  };

  const handleImportSubmit = async () => {
    setErrorMsg('');
    setBusy(true);
    try {
      let profile: NovaWalletProfile;
      if (importMode === 'mnemonic') {
        const res = await importWalletFromMnemonic(
          importInput,
          importName.trim() || `Imported ${wallets.length + 1}`
        );
        profile = res.profile;
      } else if (importMode === 'seed') {
        profile = await importWalletFromSeed(
          importInput,
          importName.trim() || `Seed ${wallets.length + 1}`
        );
      } else {
        profile = await importWatchOnlyWallet(
          importInput,
          importName.trim() || 'Watch Wallet'
        );
      }
      onAddWallet(profile);
      onToast(`Added ${profile.name}`);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Import failed');
    } finally {
      setBusy(false);
    }
  };

  if (screen === 'create') {
    return (
      <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
        <div className="w-full max-w-md bg-[#11131B] border border-white/10 rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-between">
            <button
              onClick={() => {
                setScreen('list');
                setGeneratedWallet(null);
                setErrorMsg('');
              }}
              className="text-slate-300 hover:text-white p-1"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h3 className="text-[16px] font-bold text-white">Create Multi-Chain Wallet</h3>
            <button onClick={onClose} className="text-slate-400 hover:text-white p-1">
              <X className="w-5 h-5" />
            </button>
          </div>

          {!generatedWallet ? (
            <div className="space-y-4">
              <p className="text-xs text-slate-400 leading-relaxed">
                Generates one unified 12-word recovery phrase deriving native Sr25519 Substrate keys (Kusama, Polkadot, Parachains) and your unified EVM key.
              </p>
              <div>
                <label className="text-xs text-slate-400 mb-1.5 block">Wallet nickname</label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Kusama Vault"
                  className="w-full bg-[#181B26] border border-white/10 focus:border-[#1B76FF] rounded-xl px-3.5 py-3 text-sm text-white placeholder-slate-500 focus:outline-none"
                />
              </div>
              {errorMsg && (
                <div className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl p-3">
                  {errorMsg}
                </div>
              )}
              <button
                disabled={busy}
                onClick={handleGenerate}
                className="w-full h-[48px] bg-[#1B76FF] hover:bg-[#1563DB] disabled:opacity-50 text-white font-semibold rounded-2xl text-sm transition-colors"
              >
                {busy ? 'Initializing WASM Keyring...' : 'Generate Recovery Phrase'}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-[#181B26] border border-white/10 rounded-2xl p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white">12-Word Recovery Phrase</span>
                  <button
                    onClick={() => copyAddr(generatedWallet.mnemonic, 'Recovery phrase')}
                    className="text-xs text-[#38BDF8] hover:text-white inline-flex items-center gap-1"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2 pt-1">
                  {generatedWallet.words.map((word, idx) => (
                    <div
                      key={`${word}-${idx}`}
                      className="bg-[#0F1118] border border-white/[0.06] rounded-lg px-2 py-1.5 text-xs font-mono flex items-center gap-1.5"
                    >
                      <span className="text-slate-500 text-[10px] tabular-nums">{idx + 1}.</span>
                      <span className="text-white truncate">{word}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-[#181B26] border border-white/[0.06] rounded-2xl p-3 space-y-1.5 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-400">Kusama (SS58)</span>
                  <span className="font-mono text-slate-200">
                    {truncateAddress(formatAddressForChain(generatedWallet.profile, 'substrate', 2))}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Polkadot (SS58)</span>
                  <span className="font-mono text-slate-200">
                    {truncateAddress(formatAddressForChain(generatedWallet.profile, 'substrate', 0))}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">EVM Account</span>
                  <span className="font-mono text-slate-200">
                    {truncateAddress(formatAddressForChain(generatedWallet.profile, 'evm', 0))}
                  </span>
                </div>
              </div>

              <label className="flex items-start gap-2.5 text-xs text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={backupConfirmed}
                  onChange={(e) => setBackupConfirmed(e.target.checked)}
                  className="mt-0.5 rounded accent-[#1B76FF]"
                />
                <span>
                  I have written down my 12-word recovery phrase. Losing it permanently locks access to funds.
                </span>
              </label>

              <button
                disabled={!backupConfirmed}
                onClick={handleConfirmCreate}
                className="w-full h-[48px] bg-[#1B76FF] hover:bg-[#1563DB] disabled:bg-[#1A1D28] disabled:text-slate-500 text-white font-semibold rounded-2xl text-sm transition-colors"
              >
                Activate Wallet
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (screen === 'import') {
    return (
      <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
        <div className="w-full max-w-md bg-[#11131B] border border-white/10 rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-between">
            <button
              onClick={() => {
                setScreen('list');
                setErrorMsg('');
              }}
              className="text-slate-300 hover:text-white p-1"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h3 className="text-[16px] font-bold text-white">Import Wallet</h3>
            <button onClick={onClose} className="text-slate-400 hover:text-white p-1">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="bg-white/[0.06] rounded-xl p-1 grid grid-cols-3 gap-1">
            {(
              [
                { id: 'mnemonic', label: 'Phrase' },
                { id: 'seed', label: 'Raw Seed' },
                { id: 'watch', label: 'Watch-Only' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setImportMode(tab.id);
                  setErrorMsg('');
                }}
                className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
                  importMode === tab.id
                    ? 'bg-white/[0.14] text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-xs text-slate-400 mb-1 block">Wallet name</label>
              <input
                type="text"
                value={importName}
                onChange={(e) => setImportName(e.target.value)}
                placeholder={importMode === 'watch' ? 'e.g. Whale Watch' : 'e.g. Main Substrate'}
                className="w-full bg-[#181B26] border border-white/10 focus:border-[#1B76FF] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs text-slate-400 mb-1 block">
                {importMode === 'mnemonic'
                  ? '12 or 24-word recovery phrase'
                  : importMode === 'seed'
                  ? '64-character hex seed (0x...)'
                  : 'Kusama / Polkadot SS58 or 0x EVM address'}
              </label>
              <textarea
                rows={3}
                value={importInput}
                onChange={(e) => setImportInput(e.target.value)}
                placeholder={
                  importMode === 'mnemonic'
                    ? 'word1 word2 word3 ...'
                    : importMode === 'seed'
                    ? '0x...'
                    : 'Dd1LcH... or 0x...'
                }
                className="w-full bg-[#181B26] border border-white/10 focus:border-[#1B76FF] rounded-xl px-3.5 py-2.5 text-xs font-mono text-white placeholder-slate-500 focus:outline-none resize-none"
              />
            </div>

            {errorMsg && (
              <div className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl p-3">
                {errorMsg}
              </div>
            )}

            <button
              disabled={busy || !importInput.trim()}
              onClick={handleImportSubmit}
              className="w-full h-[48px] bg-[#1B76FF] hover:bg-[#1563DB] disabled:bg-[#1A1D28] disabled:text-slate-500 text-white font-semibold rounded-2xl text-sm transition-colors"
            >
              {busy ? 'Deriving Keys...' : 'Import Account'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Default screen: Wallet List
  const activeWallet = wallets.find((w) => w.id === activeWalletId) || wallets[0];
  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-md bg-[#11131B] border border-white/10 rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl space-y-4 max-h-[88vh] flex flex-col">
        <div className="flex items-center justify-between">
          <h3 className="text-[17px] font-bold text-white">Wallets</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Active Wallet Addresses Summary */}
        {activeWallet && (
          <div className="bg-[#181B26] border border-white/[0.08] rounded-2xl p-3.5 space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Active Unified Addresses ({activeWallet.name})
            </div>
            {[
              {
                label: 'Kusama',
                addr: formatAddressForChain(activeWallet, 'substrate', 2),
              },
              {
                label: 'Polkadot',
                addr: formatAddressForChain(activeWallet, 'substrate', 0),
              },
              {
                label: 'EVM (Mythos / Base / ETH)',
                addr: formatAddressForChain(activeWallet, 'evm', 0),
              },
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between text-xs py-1"
              >
                <span className="text-slate-400">{row.label}</span>
                <button
                  onClick={() => copyAddr(row.addr, row.label)}
                  className="inline-flex items-center gap-1.5 font-mono text-slate-200 hover:text-[#38BDF8] transition-colors"
                >
                  <span>{truncateAddress(row.addr, 7, 5)}</span>
                  {copiedKey === row.label ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-slate-500" />
                  )}
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Wallet Profiles */}
        <div className="overflow-y-auto space-y-2 pr-1 flex-1">
          {wallets.map((w) => {
            const isActive = w.id === activeWalletId;
            const ksmAddr = formatAddressForChain(w, 'substrate', 2);
            const hasSecret = Boolean(decodeVaultBlob(w.encryptedMnemonic));
            return (
              <div
                key={w.id}
                className={`border rounded-2xl p-3 flex items-center justify-between transition-colors ${
                  isActive
                    ? 'bg-[#1B76FF]/15 border-[#1B76FF]/50'
                    : 'bg-[#181B26] border-white/[0.06] hover:bg-[#1E2230]'
                }`}
              >
                <button
                  onClick={() => {
                    onSelectWallet(w.id);
                    onClose();
                  }}
                  className="flex items-center gap-3 flex-1 text-left min-w-0"
                >
                  <NovaAvatarBadge size={34} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[14px] font-semibold text-white truncate">
                        {w.name}
                      </span>
                      {w.watchOnly && (
                        <Eye className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      )}
                      {!w.watchOnly && hasSecret && (
                        <Shield className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      )}
                    </div>
                    <div className="text-[11px] font-mono text-slate-400 truncate">
                      {ksmAddr.includes('unavailable')
                        ? truncateAddress(w.evmAddress || '')
                        : truncateAddress(ksmAddr)}
                    </div>
                  </div>
                </button>

                <div className="flex items-center gap-2 shrink-0 pl-2">
                  {isActive && (
                    <span className="w-5 h-5 rounded-full bg-[#1B76FF] flex items-center justify-center">
                      <Check className="w-3 h-3 text-white" />
                    </span>
                  )}
                  {wallets.length > 1 && (
                    <button
                      onClick={() => onDeleteWallet(w.id)}
                      title="Remove wallet"
                      className="p-1.5 text-slate-500 hover:text-rose-400 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Hardware Note */}
        <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl px-3 py-2 flex items-center gap-2.5 text-[11px] text-slate-400">
          <Cpu className="w-4 h-4 text-[#38BDF8] shrink-0" />
          <span>Supports Sr25519 Substrate, Unified EVM, Watch-Only &amp; Polkadot Vault keys</span>
        </div>

        {/* Add Buttons */}
        <div className="space-y-2 pt-1">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={() => setScreen('create')}
              className="h-[46px] bg-[#1B76FF] hover:bg-[#1563DB] text-white font-semibold rounded-2xl text-xs flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Create wallet</span>
            </button>
            <button
              onClick={() => setScreen('import')}
              className="h-[46px] bg-white/[0.08] hover:bg-white/[0.14] border border-white/10 text-white font-semibold rounded-2xl text-xs flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <KeyRound className="w-4 h-4" />
              <span>Import wallet</span>
            </button>
          </div>
          {onOpenFullOnboarding && (
            <button
              onClick={() => {
                onClose();
                onOpenFullOnboarding();
              }}
              className="w-full py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.07] text-xs font-medium text-[#38BDF8] transition-colors"
            >
              Open Full Nova Setup Hub (JSON, Hardware, Trust, Demo)
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
