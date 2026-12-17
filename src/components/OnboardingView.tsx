import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  FileText,
  FileUp,
  ScanLine,
  SlidersHorizontal,
  AlertTriangle,
  X,
  Lock,
} from 'lucide-react';
import { ethers } from 'ethers';
import {
  NovaWalletProfile,
  createDefaultDemoWallet,
  generateUnifiedWallet,
  importDualWatchOnlyWallet,
  importWalletFromJson,
  importWalletFromMnemonic,
  importWalletFromSeed,
  truncateAddress,
} from '../crypto/novaKeyring';
import { NovaAvatarBadge } from './ChainIcons';

type OnboardingStep =
  | 'welcome'
  | 'create-name'
  | 'create-backup'
  | 'import-hub'
  | 'import-passphrase'
  | 'import-raw-seed'
  | 'import-restore-json'
  | 'import-watch-only';

interface OnboardingViewProps {
  onComplete: (profile: NovaWalletProfile) => void;
  onCancel?: () => void;
  onToast: (msg: string) => void;
}

const DEMO_SUBSTRATE_ADDR = '15oF4uVJwmo4TdGW7VfQxNLavjCXviqxT9S1MgbjMNHr6Sp5';
const DEMO_EVM_ADDR = ethers.getAddress('0x7aa98aeb3afacf1e895d4ed5412c7ac6afe0fb00');

export const OnboardingView: React.FC<OnboardingViewProps> = ({
  onComplete,
  onCancel,
  onToast,
}) => {
  const [step, setStep] = useState<OnboardingStep>('welcome');
  const [agreedTerms, setAgreedTerms] = useState(true);
  const [legalDocModal, setLegalDocModal] = useState<'terms' | 'privacy' | null>(null);

  // Create wallet state
  const [createName, setCreateName] = useState('');
  const [createdResult, setCreatedResult] = useState<{
    profile: NovaWalletProfile;
    mnemonic: string;
    words: string[];
  } | null>(null);
  const [backupChecked, setBackupChecked] = useState(false);

  // Import hub modals
  const [showIcloudAlert, setShowIcloudAlert] = useState(false);
  const [showHardwareSheet, setShowHardwareSheet] = useState(false);
  const [selectedHardware, setSelectedHardware] = useState<string | null>(null);

  // Passphrase / Trust Wallet import
  const [passphraseSource, setPassphraseSource] = useState<'nova' | 'trust'>('nova');
  const [mnemonicInput, setMnemonicInput] = useState('');
  const [mnemonicName, setMnemonicName] = useState('');

  // Raw seed import
  const [rawSeedInput, setRawSeedInput] = useState('');
  const [rawSeedName, setRawSeedName] = useState('');

  // Restore JSON import
  const [jsonInput, setJsonInput] = useState('');
  const [jsonPassword, setJsonPassword] = useState('');
  const [showJsonPassword, setShowJsonPassword] = useState(false);
  const [jsonName, setJsonName] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Watch-only import (Custom | Demo)
  const [watchTab, setWatchTab] = useState<'custom' | 'demo'>('custom');
  const [watchName, setWatchName] = useState('');
  const [watchSubAddr, setWatchSubAddr] = useState('');
  const [watchEvmAddr, setWatchEvmAddr] = useState('');
  const [watchTermsAccepted, setWatchTermsAccepted] = useState(false);
  const [showScamSheet, setShowScamSheet] = useState(false);
  const [scamCountdown, setScamCountdown] = useState(3);

  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!showScamSheet) return;
    setScamCountdown(3);
    const interval = setInterval(() => {
      setScamCountdown((c) => (c > 0 ? c - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [showScamSheet]);

  const handleGenerateNewWallet = async () => {
    if (!createName.trim()) return;
    setErrorMsg('');
    setBusy(true);
    try {
      const res = await generateUnifiedWallet(createName.trim());
      setCreatedResult(res);
      setBackupChecked(false);
      setStep('create-backup');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to generate wallet');
    } finally {
      setBusy(false);
    }
  };

  const handleImportPassphrase = async () => {
    setErrorMsg('');
    setBusy(true);
    try {
      const res = await importWalletFromMnemonic(
        mnemonicInput,
        mnemonicName.trim() || (passphraseSource === 'trust' ? 'Trust Wallet' : 'Main account')
      );
      onComplete(res.profile);
      onToast(`Imported ${res.profile.name}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Invalid recovery phrase');
    } finally {
      setBusy(false);
    }
  };

  const handleImportRawSeed = async () => {
    setErrorMsg('');
    setBusy(true);
    try {
      const profile = await importWalletFromSeed(
        rawSeedInput,
        rawSeedName.trim() || 'Seed Account'
      );
      onComplete(profile);
      onToast(`Imported ${profile.name}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Invalid 64-hex raw seed');
    } finally {
      setBusy(false);
    }
  };

  const handleImportJson = async () => {
    setErrorMsg('');
    setBusy(true);
    try {
      const profile = await importWalletFromJson(jsonInput, jsonPassword, jsonName);
      onComplete(profile);
      onToast(`Restored ${profile.name}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to restore JSON');
    } finally {
      setBusy(false);
    }
  };

  const handleCompleteWatchOnly = async () => {
    setErrorMsg('');
    setBusy(true);
    try {
      if (watchTab === 'demo') {
        const profile = await importDualWatchOnlyWallet({
          substrateAddress: DEMO_SUBSTRATE_ADDR,
          evmAddress: DEMO_EVM_ADDR,
          name: 'NOVA DEMO WALLET',
        });
        onComplete(profile);
        onToast('Added NOVA DEMO WALLET (Watch-only)');
        return;
      }

      const profile = await importDualWatchOnlyWallet({
        substrateAddress: watchSubAddr,
        evmAddress: watchEvmAddr,
        name: watchName.trim() || 'Watch-only wallet',
      });
      onComplete(profile);
      onToast(`Added ${profile.name}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Invalid address');
    } finally {
      setBusy(false);
    }
  };

  const pasteInto = async (setter: (val: string) => void) => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) setter(text.trim());
    } catch {
      onToast('Clipboard permission unavailable — paste directly into field');
    }
  };

  return (
    <div className="min-h-screen bg-[#090A0F] text-white flex justify-center">
      {/* Desktop Split Framing / Mobile Fullscreen */}
      <div className="w-full max-w-[1100px] min-h-screen flex flex-col lg:flex-row lg:items-center lg:justify-center lg:gap-12 lg:px-8">
        {/* Desktop Context Showcase Column (only visible on lg+ screens so 1440px feels rich & intentional) */}
        <div className="hidden lg:flex flex-col justify-between w-[420px] shrink-0 py-10 space-y-8">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <NovaAvatarBadge size={40} className="rounded-xl" />
              <span className="text-xl font-bold tracking-tight text-white">NovaWallet</span>
            </div>
            <h2 className="text-3xl font-bold tracking-tight text-white leading-tight">
              The next-gen wallet for Polkadot, Kusama &amp; EVM
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Manage KSM, DOT, and parachain assets with one unified self-custody recovery phrase, cross-chain XCM transfers, OpenGov voting, and staking pools.
            </p>
          </div>

          <div className="space-y-3 border-t border-white/[0.08] pt-6">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>Substrate Sr25519 + Unified EVM</span>
              <span className="text-emerald-400 font-semibold">Self-Custody</span>
            </div>
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>Supported Networks</span>
              <span className="text-slate-400 tabular-nums">32+ Polkadot &amp; Kusama chains</span>
            </div>
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>Quick Preview</span>
              <button
                onClick={async () => {
                  const bot = await createDefaultDemoWallet();
                  onComplete(bot);
                }}
                className="text-[#38BDF8] hover:text-white font-semibold"
              >
                Explore Demo Wallet →
              </button>
            </div>
          </div>
        </div>

        {/* Main Mobile-Proportion Interactive Onboarding Frame */}
        <div className="w-full max-w-md mx-auto lg:mx-0 min-h-screen lg:min-h-[760px] lg:max-h-[820px] lg:rounded-[32px] lg:border lg:border-white/10 lg:shadow-2xl overflow-hidden flex flex-col relative bg-[#0B0C12]">
          {/* Toast */}
          {/* Top-level step router */}
          {step === 'welcome' && (
            <div className="flex-1 flex flex-col justify-between px-5 pt-8 pb-8 nova-ambient-bg relative overflow-hidden">
              {onCancel && (
                <button
                  onClick={onCancel}
                  className="self-start p-2 rounded-full hover:bg-white/10 text-slate-300 hover:text-white"
                  aria-label="Close onboarding"
                >
                  <X className="w-5 h-5" />
                </button>
              )}

              {/* Center Hero Logo & Glow */}
              <div className="flex-1 flex flex-col items-center justify-center text-center py-12 relative">
                <div className="relative flex items-center justify-center mb-6">
                  <div className="w-40 h-40 rounded-full bg-[#2B59FF]/30 blur-3xl absolute pointer-events-none" />
                  <svg
                    viewBox="0 0 100 100"
                    className="w-24 h-24 relative z-10 drop-shadow-[0_0_25px_rgba(255,255,255,0.45)]"
                  >
                    <path
                      d="M50 6 C52.5 38 62 47.5 94 50 C62 52.5 52.5 62 50 94 C47.5 62 38 52.5 6 50 C38 47.5 47.5 38 50 6 Z"
                      fill="#FFFFFF"
                    />
                  </svg>
                </div>

                <h1 className="text-[36px] font-extrabold tracking-[0.06em] text-white leading-none">
                  NOVA
                </h1>
                <div className="text-[13px] font-semibold tracking-[0.38em] text-white/85 mt-2 pl-[0.38em]">
                  WALLET
                </div>
              </div>

              {/* Bottom Terms & Two CTAs */}
              <div className="space-y-4">
                <label className="flex items-start gap-3 cursor-pointer select-none px-1">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={agreedTerms}
                    onClick={() => setAgreedTerms((v) => !v)}
                    className={`w-5 h-5 rounded-md mt-0.5 flex items-center justify-center shrink-0 transition-colors ${
                      agreedTerms
                        ? 'bg-[#1B76FF] text-white'
                        : 'border border-slate-500 bg-transparent'
                    }`}
                  >
                    {agreedTerms && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </button>
                  <span className="text-[13px] text-slate-300 leading-snug">
                    I agree to the{' '}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        setLegalDocModal('terms');
                      }}
                      className="text-white underline underline-offset-2 hover:text-[#38BDF8]"
                    >
                      Terms of Service
                    </button>
                    , and acknowledge the{' '}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        setLegalDocModal('privacy');
                      }}
                      className="text-white underline underline-offset-2 hover:text-[#38BDF8]"
                    >
                      Privacy Notice
                    </button>
                    .
                  </span>
                </label>

                <div className="space-y-2.5">
                  <button
                    disabled={!agreedTerms}
                    onClick={() => {
                      setErrorMsg('');
                      setCreateName('');
                      setStep('create-name');
                    }}
                    className={`w-full h-[52px] rounded-2xl text-[15px] font-semibold transition-colors ${
                      agreedTerms
                        ? 'bg-[#1B76FF] hover:bg-[#1563DB] text-white shadow-lg shadow-[#1B76FF]/25'
                        : 'bg-[#1B2234] text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    Create a new wallet
                  </button>
                  <button
                    disabled={!agreedTerms}
                    onClick={() => {
                      setErrorMsg('');
                      setStep('import-hub');
                    }}
                    className={`w-full h-[52px] rounded-2xl text-[15px] font-semibold transition-colors ${
                      agreedTerms
                        ? 'bg-white/[0.08] hover:bg-white/[0.13] text-white'
                        : 'bg-white/[0.03] text-slate-600 cursor-not-allowed'
                    }`}
                  >
                    Already have a wallet
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* CREATE WALLET STEP 1: GIVE YOUR WALLET A NAME */}
          {step === 'create-name' && (
            <div className="flex-1 flex flex-col px-4 pt-4 pb-6 bg-[#0B0C12]">
              <div className="flex items-center justify-between mb-4">
                <button
                  onClick={() => setStep('welcome')}
                  className="w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center text-white"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div className="w-10" />
              </div>

              <h1 className="text-[22px] font-bold text-white text-center mb-5">
                Give your wallet a name
              </h1>

              {/* Gradient NOVA WALLET Card */}
              <div className="rounded-[22px] p-5 border border-white/10 shadow-2xl relative overflow-hidden bg-gradient-to-br from-[#0F256E] via-[#1B1D4B] to-[#3B0D44]">
                <svg
                  viewBox="0 0 320 150"
                  className="absolute inset-0 w-full h-full opacity-25 pointer-events-none"
                  fill="none"
                >
                  <path d="M-10 120 C 80 100, 140 20, 320 10" stroke="#60A5FA" strokeWidth="1.5" />
                  <path d="M20 150 C 120 110, 200 50, 340 45" stroke="#A78BFA" strokeWidth="1.2" />
                </svg>

                <div className="relative z-10 space-y-6">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center shadow-sm">
                      <svg viewBox="0 0 40 40" className="w-6 h-6">
                        <path
                          d="M20 4 C21.2 15.5 24.5 18.8 36 20 C24.5 21.2 21.2 24.5 20 36 C18.8 24.5 15.5 21.2 4 20 C15.5 18.8 18.8 15.5 20 4 Z"
                          fill="#1B76FF"
                        />
                      </svg>
                    </div>
                    <div>
                      <div className="text-[15px] font-extrabold tracking-wider text-white leading-none">
                        NOVA
                      </div>
                      <div className="text-[9px] font-semibold tracking-[0.22em] text-white/80 mt-0.5">
                        WALLET
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="text-[12px] text-white/75 mb-1.5 font-medium">
                      Wallet name
                    </div>
                    <input
                      type="text"
                      autoFocus
                      value={createName}
                      onChange={(e) => setCreateName(e.target.value)}
                      placeholder="My new wallet"
                      className="w-full bg-white/[0.1] border border-white/[0.08] focus:border-[#38BDF8] rounded-xl px-3.5 py-3 text-[15px] text-white placeholder-white/40 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <p className="text-[13px] text-slate-400 text-center mt-4 px-2">
                This will only be visible to you and you can edit it later.
              </p>

              {errorMsg && (
                <div className="mt-4 text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl p-3">
                  {errorMsg}
                </div>
              )}

              <div className="mt-auto pt-6">
                <button
                  disabled={!createName.trim() || busy}
                  onClick={handleGenerateNewWallet}
                  className={`w-full h-[52px] rounded-2xl text-[15px] font-semibold transition-colors ${
                    createName.trim() && !busy
                      ? 'bg-[#1B76FF] hover:bg-[#1563DB] text-white'
                      : 'bg-[#1C1F2A] text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {busy
                    ? 'Generating Sr25519 + EVM Keys...'
                    : createName.trim()
                    ? 'Continue'
                    : 'Enter wallet name'}
                </button>
              </div>
            </div>
          )}

          {/* CREATE WALLET STEP 2: RECOVERY PHRASE BACKUP */}
          {step === 'create-backup' && createdResult && (
            <div className="flex-1 flex flex-col px-4 pt-4 pb-6 bg-[#0B0C12] overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <button
                  onClick={() => setStep('create-name')}
                  className="w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center text-white"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div className="w-10" />
              </div>

              <h1 className="text-[22px] font-bold text-white mb-2">
                Backup your passphrase
              </h1>
              <p className="text-[13px] text-slate-400 leading-relaxed mb-5">
                Write down these 12 words in the exact order. This single phrase recovers your Polkadot, Kusama, Parachain, and EVM accounts.
              </p>

              <div className="bg-[#161924] border border-white/10 rounded-2xl p-4 space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  {createdResult.words.map((word, idx) => (
                    <div
                      key={`${word}-${idx}`}
                      className="bg-[#0D0F16] border border-white/[0.06] rounded-xl px-2.5 py-2 text-xs font-mono flex items-center gap-1.5"
                    >
                      <span className="text-slate-500 text-[10px] tabular-nums">{idx + 1}.</span>
                      <span className="text-white truncate">{word}</span>
                    </div>
                  ))}
                </div>

                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(createdResult.mnemonic).catch(() => {});
                    onToast('Recovery phrase copied');
                  }}
                  className="w-full py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-xs font-semibold text-[#38BDF8] flex items-center justify-center gap-1.5"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy passphrase</span>
                </button>
              </div>

              <label className="mt-5 flex items-start gap-3 cursor-pointer select-none bg-white/[0.04] border border-white/[0.07] rounded-2xl p-3.5">
                <input
                  type="checkbox"
                  checked={backupChecked}
                  onChange={(e) => setBackupChecked(e.target.checked)}
                  className="mt-0.5 rounded accent-[#1B76FF]"
                />
                <span className="text-xs text-slate-300 leading-relaxed">
                  I saved my passphrase safely offline and understand NovaWallet cannot recover it for me.
                </span>
              </label>

              <div className="mt-auto pt-6">
                <button
                  disabled={!backupChecked}
                  onClick={() => {
                    onComplete(createdResult.profile);
                    onToast(`Created ${createdResult.profile.name}`);
                  }}
                  className={`w-full h-[52px] rounded-2xl text-[15px] font-semibold transition-colors ${
                    backupChecked
                      ? 'bg-[#1B76FF] hover:bg-[#1563DB] text-white'
                      : 'bg-[#1C1F2A] text-slate-500 cursor-not-allowed'
                  }`}
                >
                  Continue
                </button>
              </div>
            </div>
          )}

          {/* IMPORT HUB: CHOOSE HOW YOU WOULD LIKE TO IMPORT YOUR WALLET */}
          {step === 'import-hub' && (
            <div className="flex-1 flex flex-col px-4 pt-4 pb-6 bg-[#0B0C12] overflow-y-auto">
              <div className="flex items-center justify-between mb-3">
                <button
                  onClick={() => setStep('welcome')}
                  className="w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center text-white"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div className="w-10" />
              </div>

              <h1 className="text-[22px] font-bold text-white leading-snug mb-4">
                Choose how you would like to import your wallet
              </h1>

              {/* Cloud Backup Full-Width Card */}
              <button
                onClick={() => setShowIcloudAlert(true)}
                className="w-full rounded-2xl overflow-hidden border border-white/[0.08] bg-[#141722] hover:bg-[#191D2B] transition-colors text-left mb-3"
              >
                <div className="h-[112px] bg-gradient-to-b from-[#1D1B5C] via-[#101847] to-[#0E1322] flex flex-col items-center justify-center relative">
                  <div className="bg-white text-[#1B76FF] text-[10px] font-bold px-3 py-1 rounded-full shadow -mb-1 z-10">
                    iCloud
                  </div>
                  <div className="w-6 h-6 rounded-full bg-emerald-500 border-2 border-[#0E1322] flex items-center justify-center text-white text-[10px] font-bold z-20 -mb-2">
                    ⇅
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-[#1B76FF] flex items-center justify-center shadow-lg">
                    <svg viewBox="0 0 40 40" className="w-7 h-7">
                      <path
                        d="M20 4 C21.2 15.5 24.5 18.8 36 20 C24.5 21.2 21.2 24.5 20 36 C18.8 24.5 15.5 21.2 4 20 C15.5 18.8 18.8 15.5 20 4 Z"
                        fill="#FFFFFF"
                      />
                    </svg>
                  </div>
                </div>
                <div className="p-3.5">
                  <div className="text-[15px] font-bold text-white">Cloud backup</div>
                  <div className="text-[12px] text-slate-400 mt-0.5">
                    Recover wallets from iCloud
                  </div>
                </div>
              </button>

              {/* 2x2 Grid: Passphrase, Hardware wallet, Trust wallet, Watch-only */}
              <div className="grid grid-cols-2 gap-3 mb-3">
                {/* Passphrase Card */}
                <button
                  onClick={() => {
                    setPassphraseSource('nova');
                    setMnemonicInput('');
                    setMnemonicName('');
                    setErrorMsg('');
                    setStep('import-passphrase');
                  }}
                  className="rounded-2xl overflow-hidden border border-white/[0.08] bg-[#141722] hover:bg-[#191D2B] transition-colors text-left flex flex-col"
                >
                  <div className="h-[110px] bg-gradient-to-br from-[#0F2C6B] to-[#0B1226] p-2.5 flex flex-col justify-center">
                    <div className="text-[8px] text-slate-300/80 mb-1.5 text-center truncate">
                      Please do not share with anyone
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {['ribbon', 'ready', 'cancel', 'receive', 'furnance', 'bachelor'].map((w) => (
                        <div
                          key={w}
                          className="bg-white/[0.08] rounded-md py-1 text-center text-[9px] text-slate-200 font-mono truncate"
                        >
                          {w}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="p-3 flex-1">
                    <div className="text-[14px] font-bold text-white">Passphrase</div>
                    <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                      Use your 12, 15, 18, 21 or 24-word phrase
                    </div>
                  </div>
                </button>

                {/* Hardware Wallet Card */}
                <button
                  onClick={() => setShowHardwareSheet(true)}
                  className="rounded-2xl overflow-hidden border border-white/[0.08] bg-[#141722] hover:bg-[#191D2B] transition-colors text-left flex flex-col"
                >
                  <div className="h-[110px] bg-gradient-to-br from-[#3C0B4E] to-[#140B24] flex items-center justify-center relative">
                    <div className="w-16 h-11 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#4C1D95] border border-white/15 -rotate-12 shadow-lg flex items-center justify-center">
                      <span className="text-[8px] font-mono text-white/60 tracking-widest">
                        LEDGER
                      </span>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-[#EC4899] border border-white/25 flex items-center justify-center -ml-6 mt-5 shadow-lg">
                      <Lock className="w-5 h-5 text-white" />
                    </div>
                  </div>
                  <div className="p-3 flex-1">
                    <div className="text-[14px] font-bold text-white">Hardware wallet</div>
                    <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                      Polkadot Vault, Parity Signer or Ledger
                    </div>
                  </div>
                </button>

                {/* Trust Wallet Card */}
                <button
                  onClick={() => {
                    setPassphraseSource('trust');
                    setMnemonicInput('');
                    setMnemonicName('Trust Wallet');
                    setErrorMsg('');
                    setStep('import-passphrase');
                  }}
                  className="rounded-2xl overflow-hidden border border-white/[0.08] bg-[#141722] hover:bg-[#191D2B] transition-colors text-left flex flex-col"
                >
                  <div className="h-[110px] bg-gradient-to-br from-[#0F2C6B] to-[#0B1226] flex items-center justify-center relative">
                    <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shadow-lg -ml-2 mt-4 z-10">
                      <div className="w-6 h-7 rounded-md bg-gradient-to-b from-[#0500FF] to-[#3B82F6]" />
                    </div>
                    <div className="w-12 h-12 rounded-2xl bg-[#1B76FF] flex items-center justify-center shadow-lg -ml-2 -mt-3">
                      <svg viewBox="0 0 40 40" className="w-7 h-7">
                        <path
                          d="M20 4 C21.2 15.5 24.5 18.8 36 20 C24.5 21.2 21.2 24.5 20 36 C18.8 24.5 15.5 21.2 4 20 C15.5 18.8 18.8 15.5 20 4 Z"
                          fill="#FFFFFF"
                        />
                      </svg>
                    </div>
                  </div>
                  <div className="p-3 flex-1">
                    <div className="text-[14px] font-bold text-white">Trust wallet</div>
                    <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                      Use your Trust Wallet accounts in Nova
                    </div>
                  </div>
                </button>

                {/* Watch-Only Card */}
                <button
                  onClick={() => {
                    setWatchTab('custom');
                    setWatchName('');
                    setWatchSubAddr('');
                    setWatchEvmAddr('');
                    setWatchTermsAccepted(false);
                    setErrorMsg('');
                    setStep('import-watch-only');
                  }}
                  className="rounded-2xl overflow-hidden border border-white/[0.08] bg-[#141722] hover:bg-[#191D2B] transition-colors text-left flex flex-col"
                >
                  <div className="h-[110px] bg-gradient-to-br from-[#2B0C59] to-[#0E0E1A] flex items-center justify-center gap-1">
                    {[0, 1].map((eye) => (
                      <div
                        key={eye}
                        className="w-9 h-12 rounded-full bg-white flex items-center justify-center shadow-md"
                      >
                        <div className="w-5 h-7 rounded-full bg-[#1B1038] flex items-center justify-center">
                          <svg viewBox="0 0 24 24" className="w-3.5 h-3.5">
                            <path
                              d="M12 2 L14 10 L22 12 L14 14 L12 22 L10 14 L2 12 L10 10 Z"
                              fill="#FFFFFF"
                            />
                          </svg>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="p-3 flex-1">
                    <div className="text-[14px] font-bold text-white">Watch-only</div>
                    <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                      Track any wallet by its address
                    </div>
                  </div>
                </button>
              </div>

              {/* Bottom 2 compact options: Raw seed & Restore JSON */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => {
                    setRawSeedInput('');
                    setRawSeedName('');
                    setErrorMsg('');
                    setStep('import-raw-seed');
                  }}
                  className="bg-[#141722] hover:bg-[#191D2B] border border-white/[0.08] rounded-2xl px-3.5 py-3.5 flex items-center gap-2.5 text-left transition-colors"
                >
                  <span className="px-1.5 py-0.5 rounded border border-white/25 text-[10px] font-mono text-slate-200">
                    0x
                  </span>
                  <span className="text-[13px] font-semibold text-white whitespace-nowrap">
                    Raw seed
                  </span>
                </button>
                <button
                  onClick={() => {
                    setJsonInput('');
                    setJsonPassword('');
                    setJsonName('');
                    setErrorMsg('');
                    setStep('import-restore-json');
                  }}
                  className="bg-[#141722] hover:bg-[#191D2B] border border-white/[0.08] rounded-2xl px-3.5 py-3.5 flex items-center gap-2.5 text-left transition-colors"
                >
                  <FileText className="w-4 h-4 text-slate-300 shrink-0" />
                  <span className="text-[13px] font-semibold text-white whitespace-nowrap">
                    Restore JSON
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* IMPORT PASSPHRASE (12/15/18/21/24-word mnemonic) */}
          {step === 'import-passphrase' && (
            <div className="flex-1 flex flex-col px-4 pt-4 pb-6 bg-[#0B0C12] overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <button
                  onClick={() => setStep('import-hub')}
                  className="w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center text-white"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={() => onToast('Crypto type: Sr25519 (Substrate) + BIP44 (EVM)')}
                  className="w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center text-slate-300"
                >
                  <SlidersHorizontal className="w-5 h-5" />
                </button>
              </div>

              <h1 className="text-[22px] font-bold text-white leading-snug">
                {passphraseSource === 'trust'
                  ? 'Import Trust Wallet passphrase'
                  : 'Enter the words in the right order'}
              </h1>
              <p className="text-[13px] text-slate-400 mt-1.5 mb-5">
                Write words separately with one space, no commas or other signs
              </p>

              <div className="space-y-4">
                <div>
                  <textarea
                    rows={4}
                    value={mnemonicInput}
                    onChange={(e) => setMnemonicInput(e.target.value)}
                    placeholder="Mnemonic passphrase"
                    className="w-full bg-[#14161F] border border-white/10 focus:border-[#1B76FF] rounded-2xl p-3.5 text-sm font-mono text-white placeholder-slate-500 focus:outline-none resize-none"
                  />
                  <div className="text-[12px] text-slate-500 mt-1.5">
                    Typically 12-word phrase (but may be 15, 18, 21 or 24)
                  </div>
                </div>

                <div>
                  <input
                    type="text"
                    value={mnemonicName}
                    onChange={(e) => setMnemonicName(e.target.value)}
                    placeholder="Wallet name"
                    className="w-full bg-[#14161F] border border-white/10 focus:border-[#1B76FF] rounded-2xl px-3.5 py-3 text-sm text-white placeholder-slate-500 focus:outline-none"
                  />
                  <div className="text-[12px] text-slate-500 mt-1.5">
                    Name examples: Main account, My validator, Dotsama crowdloans, etc.
                  </div>
                </div>

                {errorMsg && (
                  <div className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl p-3">
                    {errorMsg}
                  </div>
                )}
              </div>

              <div className="mt-auto pt-6">
                <button
                  disabled={!mnemonicInput.trim() || busy}
                  onClick={handleImportPassphrase}
                  className={`w-full h-[52px] rounded-2xl text-[15px] font-semibold transition-colors ${
                    mnemonicInput.trim() && !busy
                      ? 'bg-[#1B76FF] hover:bg-[#1563DB] text-white'
                      : 'bg-[#1C1F2A] text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {busy ? 'Importing...' : 'Continue'}
                </button>
              </div>
            </div>
          )}

          {/* IMPORT RAW SEED */}
          {step === 'import-raw-seed' && (
            <div className="flex-1 flex flex-col px-4 pt-4 pb-6 bg-[#0B0C12] overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <button
                  onClick={() => setStep('import-hub')}
                  className="w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center text-white"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={() => onToast('Raw seed derives Sr25519 + EVM keys')}
                  className="w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center text-slate-300"
                >
                  <SlidersHorizontal className="w-5 h-5" />
                </button>
              </div>

              <h1 className="text-[22px] font-bold text-white mb-5">
                Enter your raw seed
              </h1>

              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
                    <span>Raw seed</span>
                    <span>64 hex symbols</span>
                  </div>
                  <div className="bg-[#14161F] border border-[#1B76FF] rounded-2xl px-3.5 py-2.5 flex items-center gap-2">
                    <input
                      type="text"
                      value={rawSeedInput}
                      onChange={(e) => setRawSeedInput(e.target.value)}
                      placeholder="0xAB"
                      className="flex-1 bg-transparent text-sm font-mono text-white placeholder-slate-500 focus:outline-none min-w-0"
                    />
                    <button
                      onClick={() => pasteInto(setRawSeedInput)}
                      className="w-9 h-9 rounded-xl bg-[#1B76FF]/15 text-[#38BDF8] hover:bg-[#1B76FF]/25 flex items-center justify-center shrink-0"
                      title="Paste seed"
                    >
                      <ScanLine className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <label className="text-xs text-slate-400 mb-1.5 block">Wallet name</label>
                  <input
                    type="text"
                    value={rawSeedName}
                    onChange={(e) => setRawSeedName(e.target.value)}
                    placeholder="Name"
                    className="w-full bg-[#14161F] border border-white/10 focus:border-[#1B76FF] rounded-2xl px-3.5 py-3 text-sm text-white placeholder-slate-500 focus:outline-none"
                  />
                </div>

                {errorMsg && (
                  <div className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl p-3">
                    {errorMsg}
                  </div>
                )}
              </div>

              <div className="mt-auto pt-6">
                <button
                  disabled={!rawSeedInput.trim() || busy}
                  onClick={handleImportRawSeed}
                  className={`w-full h-[52px] rounded-2xl text-[15px] font-semibold transition-colors ${
                    rawSeedInput.trim() && !busy
                      ? 'bg-[#1B76FF] hover:bg-[#1563DB] text-white'
                      : 'bg-[#1C1F2A] text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {busy ? 'Importing...' : 'Continue'}
                </button>
              </div>
            </div>
          )}

          {/* IMPORT RESTORE JSON */}
          {step === 'import-restore-json' && (
            <div className="flex-1 flex flex-col px-4 pt-4 pb-6 bg-[#0B0C12] overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <button
                  onClick={() => setStep('import-hub')}
                  className="w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center text-white"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div className="w-10" />
              </div>

              <h1 className="text-[22px] font-bold text-white mb-5">
                Provide your Restore JSON
              </h1>

              <div className="space-y-3.5">
                <div className="bg-[#14161F] border border-white/10 rounded-2xl px-3.5 py-3 flex items-center justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="text-[11px] text-slate-400">Restore JSON</div>
                    <input
                      type="text"
                      value={jsonInput}
                      onChange={(e) => setJsonInput(e.target.value)}
                      placeholder="Paste json or upload file..."
                      className="w-full bg-transparent text-sm font-mono text-white placeholder-slate-500 focus:outline-none mt-0.5"
                    />
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        if (typeof reader.result === 'string') {
                          setJsonInput(reader.result);
                        }
                      };
                      reader.readAsText(file);
                    }}
                  />
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="w-10 h-10 rounded-xl hover:bg-white/10 flex items-center justify-center text-slate-300 shrink-0"
                    title="Upload JSON keystore"
                  >
                    <FileUp className="w-5 h-5" />
                  </button>
                </div>

                <div className="bg-[#14161F] border border-white/10 rounded-2xl px-3.5 py-3 flex items-center justify-between gap-2">
                  <input
                    type={showJsonPassword ? 'text' : 'password'}
                    value={jsonPassword}
                    onChange={(e) => setJsonPassword(e.target.value)}
                    placeholder="Password"
                    className="flex-1 bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none"
                  />
                  <button
                    onClick={() => setShowJsonPassword((v) => !v)}
                    className="text-slate-400 hover:text-white p-1"
                  >
                    {showJsonPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                <div>
                  <input
                    type="text"
                    value={jsonName}
                    onChange={(e) => setJsonName(e.target.value)}
                    placeholder="Wallet name"
                    className="w-full bg-[#14161F] border border-white/10 focus:border-[#1B76FF] rounded-2xl px-3.5 py-3 text-sm text-white placeholder-slate-500 focus:outline-none"
                  />
                  <div className="text-[12px] text-slate-500 mt-1.5">
                    Name examples: Main account, My validator, Dotsama crowdloans, etc.
                  </div>
                </div>

                {errorMsg && (
                  <div className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl p-3">
                    {errorMsg}
                  </div>
                )}
              </div>

              <div className="mt-auto pt-6">
                <button
                  disabled={!jsonInput.trim() || busy}
                  onClick={handleImportJson}
                  className={`w-full h-[52px] rounded-2xl text-[15px] font-semibold transition-colors ${
                    jsonInput.trim() && !busy
                      ? 'bg-[#1B76FF] hover:bg-[#1563DB] text-white'
                      : 'bg-[#1C1F2A] text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {busy
                    ? 'Decrypting JSON...'
                    : jsonInput.trim()
                    ? 'Import wallet'
                    : 'Provide your Restore JSON...'}
                </button>
              </div>
            </div>
          )}

          {/* ADD WATCH-ONLY WALLET (CUSTOM | DEMO + SCAM RISK WARNING) */}
          {step === 'import-watch-only' && (
            <div className="flex-1 flex flex-col px-4 pt-4 pb-6 bg-[#0B0C12] overflow-y-auto">
              <div className="flex items-center justify-between mb-3">
                <button
                  onClick={() => setStep('import-hub')}
                  className="w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center text-white"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div className="w-10" />
              </div>

              <h1 className="text-[22px] font-bold text-white">Add watch-only wallet</h1>
              <p className="text-[13px] text-slate-400 mt-1 leading-relaxed mb-4">
                Track wallet activity without a private key. You won&apos;t be able to perform any transactions.
              </p>

              {/* Custom | Demo Segmented Toggle */}
              <div className="bg-white/[0.06] border border-white/[0.06] rounded-xl p-1 grid grid-cols-2 mb-5">
                {(['custom', 'demo'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => {
                      setWatchTab(tab);
                      setErrorMsg('');
                    }}
                    className={`py-2 rounded-lg text-[13px] font-semibold capitalize transition-colors ${
                      watchTab === tab
                        ? 'bg-white/[0.14] text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              {watchTab === 'demo' ? (
                <div className="space-y-4">
                  <div>
                    <label className="text-xs text-slate-400 mb-1.5 block">Wallet name</label>
                    <div className="bg-[#14161F] border border-white/[0.06] rounded-2xl px-3.5 py-3 text-sm text-slate-300 font-medium">
                      NOVA DEMO WALLET
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-slate-400 mb-1.5 block">
                      Polkadot or any other Substrate-based address
                    </label>
                    <div className="bg-[#14161F] border border-white/[0.06] rounded-2xl px-3.5 py-3 flex items-center gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-gradient-to-tr from-[#38BDF8] via-[#A855F7] to-[#22C55E] shrink-0" />
                      <span className="text-sm font-mono text-slate-300 truncate">
                        {truncateAddress(DEMO_SUBSTRATE_ADDR, 16, 14)}
                      </span>
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-slate-400 mb-1.5 block">
                      Ethereum or any other EVM-compatible address
                    </label>
                    <div className="bg-[#14161F] border border-white/[0.06] rounded-2xl px-3.5 py-3 flex items-center gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-gradient-to-tr from-[#EC4899] via-[#8B5CF6] to-[#3B82F6] shrink-0" />
                      <span className="text-sm font-mono text-slate-300 truncate">
                        {truncateAddress(DEMO_EVM_ADDR, 15, 16)}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label className="text-xs text-slate-400 mb-1.5 block">Wallet name</label>
                    <input
                      type="text"
                      value={watchName}
                      onChange={(e) => setWatchName(e.target.value)}
                      placeholder="Watch-only wallet"
                      className="w-full bg-[#14161F] border border-white/10 focus:border-[#1B76FF] rounded-2xl px-3.5 py-3 text-sm text-white placeholder-slate-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-xs text-slate-400 mb-1.5 block">
                      Polkadot or any other Substrate-based address
                    </label>
                    <div className="bg-[#14161F] border border-white/10 rounded-2xl px-3 py-2 flex items-center gap-2">
                      <input
                        type="text"
                        value={watchSubAddr}
                        onChange={(e) => setWatchSubAddr(e.target.value)}
                        placeholder="1..."
                        className="flex-1 bg-transparent text-sm font-mono text-white placeholder-slate-500 focus:outline-none min-w-0"
                      />
                      <button
                        onClick={() => pasteInto(setWatchSubAddr)}
                        className="px-3 py-1.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-xs font-semibold text-[#38BDF8] shrink-0"
                      >
                        Paste
                      </button>
                      <button
                        onClick={() => setWatchSubAddr(DEMO_SUBSTRATE_ADDR)}
                        title="Fill sample Polkadot SS58"
                        className="w-9 h-9 rounded-xl bg-[#1B76FF]/15 text-[#38BDF8] flex items-center justify-center shrink-0"
                      >
                        <ScanLine className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs text-slate-400 mb-1.5 block">
                      Ethereum or any other EVM-compatible address
                    </label>
                    <div className="bg-[#14161F] border border-white/10 rounded-2xl px-3 py-2 flex items-center gap-2">
                      <input
                        type="text"
                        value={watchEvmAddr}
                        onChange={(e) => setWatchEvmAddr(e.target.value)}
                        placeholder="0x..."
                        className="flex-1 bg-transparent text-sm font-mono text-white placeholder-slate-500 focus:outline-none min-w-0"
                      />
                      <button
                        onClick={() => pasteInto(setWatchEvmAddr)}
                        className="px-3 py-1.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-xs font-semibold text-[#38BDF8] shrink-0"
                      >
                        Paste
                      </button>
                      <button
                        onClick={() => setWatchEvmAddr(DEMO_EVM_ADDR)}
                        title="Fill sample EVM address"
                        className="w-9 h-9 rounded-xl bg-[#1B76FF]/15 text-[#38BDF8] flex items-center justify-center shrink-0"
                      >
                        <ScanLine className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {errorMsg && (
                <div className="mt-4 text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl p-3">
                  {errorMsg}
                </div>
              )}

              {/* Bottom Watch-Only Risk Acknowledgment Card */}
              <div className="mt-auto pt-6 space-y-3">
                <button
                  type="button"
                  onClick={() => {
                    if (!watchTermsAccepted) {
                      setShowScamSheet(true);
                    } else {
                      setWatchTermsAccepted(false);
                    }
                  }}
                  className="w-full bg-[#14161F] border border-white/[0.08] rounded-2xl p-3.5 flex items-start gap-3 text-left"
                >
                  <span
                    className={`w-5 h-5 rounded-md mt-0.5 flex items-center justify-center shrink-0 transition-colors ${
                      watchTermsAccepted
                        ? 'bg-[#1B76FF] text-white'
                        : 'border border-slate-500'
                    }`}
                  >
                    {watchTermsAccepted && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </span>
                  <div className="text-[12px] leading-relaxed">
                    <div className="text-slate-200 font-medium">
                      I understand I cannot access funds from a watch-only wallet.
                    </div>
                    <div className="text-rose-400 mt-0.5">
                      Anyone asking for payment to unlock the funds is a scammer.
                    </div>
                  </div>
                </button>

                <button
                  disabled={
                    busy ||
                    (watchTab === 'custom' &&
                      (!watchName.trim() || (!watchSubAddr.trim() && !watchEvmAddr.trim())))
                  }
                  onClick={() => {
                    if (!watchTermsAccepted) {
                      setShowScamSheet(true);
                      return;
                    }
                    handleCompleteWatchOnly();
                  }}
                  className={`w-full h-[52px] rounded-2xl text-[15px] font-semibold transition-colors ${
                    watchTermsAccepted &&
                    (watchTab === 'demo' ||
                      (watchName.trim() && (watchSubAddr.trim() || watchEvmAddr.trim())))
                      ? 'bg-[#1B76FF] hover:bg-[#1563DB] text-white'
                      : 'bg-[#1C1F2A] text-slate-400'
                  }`}
                >
                  {watchTermsAccepted
                    ? 'Continue'
                    : watchTab === 'custom' && !watchName.trim()
                    ? 'Enter a wallet name...'
                    : 'Accept terms'}
                </button>
              </div>
            </div>
          )}

          {/* MODAL: iCLOUD AUTHENTICATION FAILED (Screenshot #12) */}
          {showIcloudAlert && (
            <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="w-full max-w-[290px] bg-[#1D1F28] border border-white/10 rounded-2xl overflow-hidden text-center shadow-2xl">
                <div className="p-5 space-y-1.5">
                  <h3 className="text-[16px] font-bold text-white">
                    iCloud authentication failed
                  </h3>
                  <p className="text-[12px] text-slate-300 leading-relaxed">
                    Please, ensure that you are logged into iCloud account
                  </p>
                </div>
                <button
                  onClick={() => setShowIcloudAlert(false)}
                  className="w-full py-3 border-t border-white/10 text-[15px] font-semibold text-[#3B82F6] hover:bg-white/5 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          )}

          {/* MODAL: SELECT HARDWARE WALLET (Screenshot #7) */}
          {showHardwareSheet && (
            <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
              <div className="w-full max-w-md bg-[#11131B] border border-white/10 rounded-t-3xl sm:rounded-3xl p-5 space-y-3 shadow-2xl">
                <div className="w-10 h-1 rounded-full bg-white/15 mx-auto mb-1" />
                <div className="flex items-center justify-between">
                  <h3 className="text-[17px] font-bold text-white">Select hardware wallet</h3>
                  <button
                    onClick={() => {
                      setShowHardwareSheet(false);
                      setSelectedHardware(null);
                    }}
                    className="text-slate-400 hover:text-white p-1"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {!selectedHardware ? (
                  <div className="space-y-1 pt-1">
                    {[
                      { name: 'Polkadot Vault', sub: '' },
                      {
                        name: 'Ledger (Generic Polkadot app)',
                        sub: 'Flex, Stax, Nano X',
                      },
                      { name: 'Ledger (Legacy)', sub: '' },
                      { name: 'Parity Signer', sub: '' },
                    ].map((hw) => (
                      <button
                        key={hw.name}
                        onClick={() => setSelectedHardware(hw.name)}
                        className="w-full py-3 px-2 rounded-2xl hover:bg-white/[0.05] flex items-center justify-between text-left transition-colors"
                      >
                        <div>
                          <div className="text-[15px] font-medium text-white">{hw.name}</div>
                          {hw.sub && (
                            <div className="text-[12px] text-slate-400 mt-0.5">{hw.sub}</div>
                          )}
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-500" />
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-4 pt-2">
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Connect your {selectedHardware} device via WebUSB / Bluetooth or scan its public key QR code, or preview with Watch-Only mode using your hardware public address.
                    </p>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        onClick={() => setSelectedHardware(null)}
                        className="h-[46px] bg-white/[0.08] text-white rounded-2xl text-xs font-semibold"
                      >
                        Back
                      </button>
                      <button
                        onClick={() => {
                          setShowHardwareSheet(false);
                          setSelectedHardware(null);
                          setWatchTab('custom');
                          setWatchName(selectedHardware);
                          setStep('import-watch-only');
                        }}
                        className="h-[46px] bg-[#1B76FF] text-white rounded-2xl text-xs font-semibold"
                      >
                        Pair via Public Key
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* MODAL: SCAM RISK WARNING (Screenshot #4) */}
          {showScamSheet && (
            <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
              <div className="w-full max-w-md bg-[#11131B] border border-white/10 rounded-t-3xl sm:rounded-3xl p-6 text-center space-y-4 shadow-2xl">
                <div className="w-10 h-1 rounded-full bg-white/15 mx-auto" />
                <div className="w-16 h-16 rounded-2xl bg-white/[0.06] border border-white/10 mx-auto flex items-center justify-center">
                  <AlertTriangle className="w-9 h-9 text-amber-400" />
                </div>
                <h3 className="text-[20px] font-bold text-white">Scam Risk Warning!</h3>
                <p className="text-[13px] text-white font-semibold leading-relaxed">
                  NEVER send money to anyone promising to unlock funds in a watch-only wallet.
                </p>
                <p className="text-[13px] text-slate-400 leading-relaxed">
                  This is a scam. No one can share, grant access to, or unlock a watch-only wallet for you.
                </p>
                <p className="text-[13px] text-slate-400">
                  If someone asked you to add a wallet, contact{' '}
                  <span className="text-[#3B82F6]">support@novawallet.io</span>
                </p>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <button
                    onClick={() => setShowScamSheet(false)}
                    className="h-[48px] rounded-2xl bg-white/[0.08] hover:bg-white/[0.13] text-white font-semibold text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    disabled={scamCountdown > 0}
                    onClick={() => {
                      setWatchTermsAccepted(true);
                      setShowScamSheet(false);
                    }}
                    className={`h-[48px] rounded-2xl font-semibold text-sm tabular-nums transition-colors ${
                      scamCountdown === 0
                        ? 'bg-[#1B76FF] hover:bg-[#1563DB] text-white'
                        : 'bg-[#1C1F2A] text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    {scamCountdown > 0 ? `0:0${scamCountdown}` : 'I understand'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* MODAL: LEGAL DOCS (Terms / Privacy) */}
          {legalDocModal && (
            <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
              <div className="w-full max-w-md bg-[#11131B] border border-white/10 rounded-t-3xl sm:rounded-3xl p-5 space-y-3 shadow-2xl">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-white">
                    {legalDocModal === 'terms' ? 'Terms of Service' : 'Privacy Notice'}
                  </h3>
                  <button
                    onClick={() => setLegalDocModal(null)}
                    className="text-slate-400 hover:text-white p-1"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {legalDocModal === 'terms'
                    ? 'NovaWallet is a non-custodial multi-chain wallet. Your private keys, raw seeds, and recovery phrases are generated and stored exclusively on your device.'
                    : 'NovaWallet does not collect or transmit your recovery phrases, private keys, or PIN codes. Wallet metadata and address preferences persist locally in your browser.'}
                </p>
                <button
                  onClick={() => setLegalDocModal(null)}
                  className="w-full h-[44px] bg-[#1B76FF] text-white font-semibold rounded-2xl text-xs"
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
