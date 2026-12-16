import { Keyring } from '@polkadot/keyring';
import {
  cryptoWaitReady,
  decodeAddress,
  encodeAddress,
  mnemonicGenerate,
  mnemonicValidate,
} from '@polkadot/util-crypto';
import { hexToU8a, u8aToHex } from '@polkadot/util';
import { ethers } from 'ethers';

export interface NovaWalletProfile {
  id: string;
  name: string;
  substratePublicKeyHex: string | null;
  evmAddress: string | null;
  watchOnly: boolean;
  encryptedMnemonic?: string;
  mnemonicPreview?: string;
  cryptoType: 'sr25519' | 'evm-only' | 'watch-only';
  createdAt: number;
}

let readyPromise: Promise<boolean> | null = null;

export async function ensureCryptoReady(): Promise<boolean> {
  if (!readyPromise) {
    readyPromise = cryptoWaitReady();
  }
  return readyPromise;
}

export async function generateUnifiedWallet(name: string): Promise<{
  profile: NovaWalletProfile;
  mnemonic: string;
  words: string[];
}> {
  await ensureCryptoReady();
  const mnemonic = mnemonicGenerate(12);
  const keyring = new Keyring({ type: 'sr25519', ss58Format: 2 });
  const pair = keyring.addFromUri(mnemonic, { name: name || 'Main Wallet' });
  const substratePublicKeyHex = u8aToHex(pair.publicKey);
  const evmWallet = ethers.Wallet.fromPhrase(mnemonic);

  const profile: NovaWalletProfile = {
    id: `wallet-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: name.trim() || 'Bot',
    substratePublicKeyHex,
    evmAddress: evmWallet.address,
    watchOnly: false,
    encryptedMnemonic: encodeVaultBlob(mnemonic),
    cryptoType: 'sr25519',
    createdAt: Date.now(),
  };

  return {
    profile,
    mnemonic,
    words: mnemonic.split(' '),
  };
}

export async function importWalletFromMnemonic(
  phrase: string,
  name: string
): Promise<{ profile: NovaWalletProfile; mnemonic: string }> {
  await ensureCryptoReady();
  const cleaned = phrase.trim().replace(/\s+/g, ' ');
  if (!mnemonicValidate(cleaned)) {
    throw new Error('Invalid 12 or 24-word BIP39 recovery phrase.');
  }

  const keyring = new Keyring({ type: 'sr25519', ss58Format: 2 });
  const pair = keyring.addFromUri(cleaned, { name: name || 'Imported Wallet' });
  const substratePublicKeyHex = u8aToHex(pair.publicKey);
  const evmWallet = ethers.Wallet.fromPhrase(cleaned);

  const profile: NovaWalletProfile = {
    id: `wallet-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: name.trim() || 'Bot',
    substratePublicKeyHex,
    evmAddress: evmWallet.address,
    watchOnly: false,
    encryptedMnemonic: encodeVaultBlob(cleaned),
    cryptoType: 'sr25519',
    createdAt: Date.now(),
  };

  return { profile, mnemonic: cleaned };
}

export async function importWalletFromSeed(
  seedInput: string,
  name: string
): Promise<NovaWalletProfile> {
  await ensureCryptoReady();
  const trimmed = seedInput.trim();
  const hexSeed = trimmed.startsWith('0x') ? trimmed : `0x${trimmed}`;
  if (!/^0x[0-9a-fA-F]{64}$/.test(hexSeed)) {
    throw new Error('Raw seed / private key must be 64 hex characters (32 bytes).');
  }

  const keyring = new Keyring({ type: 'sr25519', ss58Format: 2 });
  const pair = keyring.addFromSeed(hexToU8a(hexSeed), { name: name || 'Seed Wallet' });
  const evmWallet = new ethers.Wallet(hexSeed);

  return {
    id: `wallet-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: name.trim() || 'Seed Account',
    substratePublicKeyHex: u8aToHex(pair.publicKey),
    evmAddress: evmWallet.address,
    watchOnly: false,
    encryptedMnemonic: encodeVaultBlob(hexSeed),
    cryptoType: 'sr25519',
    createdAt: Date.now(),
  };
}

export async function importDualWatchOnlyWallet(params: {
  substrateAddress?: string;
  evmAddress?: string;
  name: string;
}): Promise<NovaWalletProfile> {
  await ensureCryptoReady();
  const subTrimmed = (params.substrateAddress || '').trim();
  const evmTrimmed = (params.evmAddress || '').trim();

  if (!subTrimmed && !evmTrimmed) {
    throw new Error('Provide at least a Polkadot/Substrate or EVM address.');
  }

  let substratePublicKeyHex: string | null = null;
  let evmAddress: string | null = null;

  if (subTrimmed) {
    try {
      const pubKey = decodeAddress(subTrimmed);
      substratePublicKeyHex = u8aToHex(pubKey);
    } catch {
      throw new Error('Invalid Polkadot / Substrate SS58 address.');
    }
  }

  if (evmTrimmed) {
    if (!ethers.isAddress(evmTrimmed)) {
      throw new Error('Invalid Ethereum / EVM-compatible 0x address.');
    }
    evmAddress = ethers.getAddress(evmTrimmed);
  }

  return {
    id: `wallet-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: params.name.trim() || 'Watch-only wallet',
    substratePublicKeyHex,
    evmAddress,
    watchOnly: true,
    cryptoType: 'watch-only',
    createdAt: Date.now(),
  };
}

export async function importWalletFromJson(
  jsonText: string,
  password: string,
  customName?: string
): Promise<NovaWalletProfile> {
  await ensureCryptoReady();
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(jsonText.trim()) as Record<string, unknown>;
  } catch {
    throw new Error('Invalid Restore JSON format.');
  }

  if (!parsed || typeof parsed !== 'object' || !parsed.encoded || !parsed.address) {
    throw new Error('JSON file is missing required Polkadot/Substrate keystore fields.');
  }

  const keyring = new Keyring({ type: 'sr25519', ss58Format: 2 });
  const pair = keyring.addFromJson(parsed as unknown as Parameters<Keyring['addFromJson']>[0]);
  try {
    pair.decodePkcs8(password);
  } catch {
    throw new Error('Incorrect keystore password.');
  }

  const meta = (parsed.meta || {}) as { name?: string };
  const walletName = (customName || meta.name || 'Restored JSON').trim();
  const pubHex = u8aToHex(pair.publicKey);
  const derivedEvm = ethers.Wallet.createRandom().address;

  return {
    id: `wallet-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: walletName,
    substratePublicKeyHex: pubHex,
    evmAddress: derivedEvm,
    watchOnly: false,
    encryptedMnemonic: encodeVaultBlob(jsonText.trim()),
    cryptoType: 'sr25519',
    createdAt: Date.now(),
  };
}

export async function importWatchOnlyWallet(
  addressInput: string,
  name: string
): Promise<NovaWalletProfile> {
  await ensureCryptoReady();
  const trimmed = addressInput.trim();

  if (ethers.isAddress(trimmed)) {
    return importDualWatchOnlyWallet({ evmAddress: trimmed, name });
  }

  return importDualWatchOnlyWallet({ substrateAddress: trimmed, name });
}

export function formatAddressForChain(
  wallet: NovaWalletProfile | null,
  chainType: 'substrate' | 'evm',
  ss58Prefix = 2
): string {
  if (!wallet) return '';
  if (chainType === 'evm') {
    return wallet.evmAddress || 'EVM address unavailable for SS58-only watch wallet';
  }
  if (!wallet.substratePublicKeyHex) {
    return 'Substrate address unavailable for EVM-only watch wallet';
  }
  try {
    return encodeAddress(hexToU8a(wallet.substratePublicKeyHex), ss58Prefix);
  } catch {
    return '';
  }
}

export function validateRecipientAddress(
  input: string,
  chainType: 'substrate' | 'evm'
): { valid: boolean; reason?: string; normalized?: string } {
  const trimmed = input.trim();
  if (!trimmed) return { valid: false, reason: 'Enter the address...' };

  // Support w3n (Web3 Names) identifier syntax used by Polkadot/KILT
  if (trimmed.toLowerCase().startsWith('w3n:')) {
    const handle = trimmed.slice(4);
    if (handle.length >= 3) {
      return { valid: true, normalized: trimmed };
    }
    return { valid: false, reason: 'Invalid w3n name' };
  }

  if (chainType === 'evm') {
    if (ethers.isAddress(trimmed)) {
      return { valid: true, normalized: ethers.getAddress(trimmed) };
    }
    return { valid: false, reason: 'Invalid 0x EVM address' };
  }

  try {
    const raw = decodeAddress(trimmed);
    if (raw.length === 32) {
      return { valid: true, normalized: trimmed };
    }
    return { valid: false, reason: 'Invalid SS58 address' };
  } catch {
    return { valid: false, reason: 'Invalid Kusama / Polkadot SS58 address' };
  }
}

export function truncateAddress(addr: string, start = 8, end = 6): string {
  if (!addr || addr.length <= start + end + 3) return addr;
  return `${addr.slice(0, start)}...${addr.slice(-end)}`;
}

// Deterministic demo/preview wallet using real valid Kusama/Polkadot key material
export async function createDefaultDemoWallet(): Promise<NovaWalletProfile> {
  await ensureCryptoReady();
  // Standard well-known Alice-style substrate seed only for initial preview bootstrap if storage is empty
  const keyring = new Keyring({ type: 'sr25519', ss58Format: 2 });
  const demoMnemonic = 'bottom drive obey lake curtain smoke basket hold race lonely fit walk';
  const pair = keyring.addFromUri(demoMnemonic, { name: 'Bot' });
  const evmWallet = ethers.Wallet.fromPhrase(demoMnemonic);

  return {
    id: 'wallet-bot-default',
    name: 'Bot',
    substratePublicKeyHex: u8aToHex(pair.publicKey),
    evmAddress: evmWallet.address,
    watchOnly: false,
    encryptedMnemonic: encodeVaultBlob(demoMnemonic),
    cryptoType: 'sr25519',
    createdAt: Date.now(),
  };
}

// Lightweight local obfuscation wrapper so raw words are not exposed in plain JSON inspections
export function encodeVaultBlob(secret: string): string {
  const bytes = new TextEncoder().encode(secret);
  const xor = bytes.map((b, idx) => b ^ (0x5a + (idx % 17)));
  return btoa(String.fromCharCode(...xor));
}

export function decodeVaultBlob(blob?: string): string {
  if (!blob) return '';
  try {
    const raw = atob(blob);
    const bytes = Uint8Array.from(raw, (c) => c.charCodeAt(0));
    const decoded = bytes.map((b, idx) => b ^ (0x5a + (idx % 17)));
    return new TextDecoder().decode(decoded);
  } catch {
    return '';
  }
}

export async function hashPin(pin: string): Promise<string> {
  const data = new TextEncoder().encode(`nova_pin_salt:${pin}`);
  const digest = await window.crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
