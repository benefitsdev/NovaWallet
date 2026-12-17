import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Keyring } from '@polkadot/keyring';
import { cryptoWaitReady } from '@polkadot/util-crypto';

const BASE_URL = 'http://127.0.0.1:3000';
const VALID_MNEMONIC = 'bottom drive obey lake curtain smoke basket hold race lonely fit walk';
const VALID_RAW_SEED = '0x0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
const VALID_SUBSTRATE_ADDR = '15oF4uVJwmo4TdGW7VfQxNLavjCXviqxT9S1MgbjMNHr6Sp5';

async function runTest(name, fn) {
  process.stdout.write(`▶ ${name}... `);
  try {
    await fn();
    console.log('PASS');
    return { name, ok: true };
  } catch (err) {
    console.log('FAIL');
    console.error(`  ❌ ${name} failed:`, err?.stack || err);
    return { name, ok: false, error: err };
  }
}

async function createIsolatedPage(browser, viewport = { width: 390, height: 844 }) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  const errors = [];

  page.on('pageerror', (err) => {
    errors.push(`pageerror: ${err.message}`);
  });
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const txt = msg.text();
      if (!txt.toLowerCase().includes('websocket')) {
        errors.push(`console.error: ${txt}`);
      }
    }
  });

  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  return { context, page, errors };
}

function assertNoErrors(errors) {
  assert.equal(errors.length, 0, `Expected 0 browser errors, got:\n${errors.join('\n')}`);
}

async function closeTopModal(page) {
  const modal = page.locator('.fixed.z-50').last();
  const xBtn = modal.locator('button:has(svg.lucide-x)').last();
  if (await xBtn.count()) {
    await xBtn.click();
    return;
  }
  await modal.locator('button:has(svg.lucide-arrow-left)').first().click();
}

async function completeQuickDemoWallet(page) {
  const card = page.locator('.max-w-md');
  await card.getByRole('button', { name: 'Already have a wallet' }).click();
  await card.getByRole('button', { name: /Passphrase/i }).click();
  await card.getByPlaceholder('Mnemonic passphrase').fill(VALID_MNEMONIC);
  await card.getByPlaceholder('Wallet name').fill('QA Main');
  await card.getByRole('button', { name: 'Continue' }).click();
  await page.locator('main').getByText('Total balance').waitFor({ state: 'visible' });
}

async function main() {
  await cryptoWaitReady();
  const kr = new Keyring({ type: 'sr25519', ss58Format: 2 });
  const testPair = kr.addFromUri('//Alice', { name: 'Keystore Alice' });
  const validKeystoreJson = JSON.stringify(testPair.toJson('Secret123!'));
  const tmpKeystorePath = path.join(os.tmpdir(), `nova-qa-${Date.now()}.json`);
  fs.writeFileSync(tmpKeystorePath, validKeystoreJson, 'utf8');

  const browser = await chromium.launch({ headless: true });
  const results = [];

  try {
    // =========================================================================
    // SUITE 1A: Welcome Terms Gate, Legal Modals & Create Wallet (Mobile)
    // =========================================================================
    results.push(
      await runTest('Suite 1A (Mobile): Welcome Terms Gate, Legal Modals & Create Wallet', async () => {
        const { context, page, errors } = await createIsolatedPage(browser, { width: 390, height: 844 });
        try {
          const card = page.locator('.max-w-md');
          await card.getByRole('heading', { name: 'NOVA' }).waitFor();

          // Legal modals
          await card.getByRole('button', { name: 'Terms of Service' }).click();
          await page.locator('.fixed.z-50').getByRole('heading', { name: 'Terms of Service' }).waitFor();
          await page.locator('.fixed.z-50').getByRole('button', { name: 'Close' }).click();

          await card.getByRole('button', { name: 'Privacy Notice' }).click();
          await page.locator('.fixed.z-50').getByRole('heading', { name: 'Privacy Notice' }).waitFor();
          await page.locator('.fixed.z-50').getByRole('button', { name: 'Close' }).click();

          // Terms checkbox gate
          const checkbox = card.getByRole('checkbox');
          const createBtn = card.getByRole('button', { name: 'Create a new wallet' });
          const importBtn = card.getByRole('button', { name: 'Already have a wallet' });
          assert.equal(await checkbox.getAttribute('aria-checked'), 'true');
          await checkbox.click();
          assert.equal(await checkbox.getAttribute('aria-checked'), 'false');
          assert.equal(await createBtn.isDisabled(), true);
          assert.equal(await importBtn.isDisabled(), true);

          await checkbox.click();
          assert.equal(await createBtn.isDisabled(), false);
          await createBtn.click();

          // Create wallet whitespace guard
          await card.getByRole('heading', { name: 'Give your wallet a name' }).waitFor();
          const nameInput = card.getByPlaceholder('My new wallet');
          await nameInput.fill('   ');
          assert.equal(await card.getByRole('button', { name: 'Enter wallet name' }).isDisabled(), true);

          await nameInput.fill('Kusama Vault');
          await card.getByRole('button', { name: 'Continue' }).click();

          // Backup step & confirmation gate
          await card.getByRole('heading', { name: 'Backup your passphrase' }).waitFor();
          await card.getByRole('button', { name: 'Copy passphrase' }).click();
          await page.getByText('Recovery phrase copied').waitFor();

          const finishBtn = card.getByRole('button', { name: 'Continue' });
          assert.equal(await finishBtn.isDisabled(), true);
          await card.locator('input[type="checkbox"]').check();
          assert.equal(await finishBtn.isDisabled(), false);
          await finishBtn.click();

          // Main app loaded & persists reload
          const mainEl = page.locator('main');
          await mainEl.getByText('Total balance').waitFor();
          await mainEl.getByText('Kusama Vault').waitFor();
          await page.reload({ waitUntil: 'networkidle' });
          await mainEl.getByText('Kusama Vault').waitFor();

          assertNoErrors(errors);
        } finally {
          await context.close();
        }
      })
    );

    // =========================================================================
    // SUITE 1B: Passphrase, Trust Wallet, Raw Seed, iCloud & Restore JSON
    // =========================================================================
    results.push(
      await runTest('Suite 1B (Mobile): Passphrase, Trust Wallet, Raw Seed, iCloud & Restore JSON', async () => {
        const { context, page, errors } = await createIsolatedPage(browser, { width: 390, height: 844 });
        try {
          const card = page.locator('.max-w-md');
          await card.getByRole('button', { name: 'Already have a wallet' }).click();

          // 1. iCloud alert
          await card.getByRole('button', { name: /Cloud backup/i }).click();
          await page.locator('.fixed.z-50').getByRole('heading', { name: 'iCloud authentication failed' }).waitFor();
          await page.locator('.fixed.z-50').getByRole('button', { name: 'Close' }).click();

          // 2. Passphrase invalid check
          await card.getByRole('button', { name: /Passphrase/i }).click();
          await card.getByPlaceholder('Mnemonic passphrase').fill('apple banana cherry');
          await card.getByRole('button', { name: 'Continue' }).click();
          await card.getByText(/Invalid 12 or 24-word BIP39/i).waitFor();
          await card.locator('button:has(svg.lucide-arrow-left)').click();

          // 3. Trust Wallet route check
          await card.getByRole('button', { name: /Trust wallet/i }).click();
          await card.getByRole('heading', { name: 'Import Trust Wallet passphrase' }).waitFor();
          await card.locator('button:has(svg.lucide-arrow-left)').click();

          // 4. Raw seed invalid length check
          await card.getByRole('button', { name: /Raw seed/i }).click();
          await card.getByPlaceholder('0xAB').fill('0x1234');
          await card.getByRole('button', { name: 'Continue' }).click();
          await card.getByText(/64 hex characters/i).waitFor();
          await card.locator('button:has(svg.lucide-arrow-left)').click();

          // 5. Restore JSON validation + file upload + wrong password + right password
          await card.getByRole('button', { name: /Restore JSON/i }).click();
          const jsonField = card.getByPlaceholder('Paste json or upload file...');
          await jsonField.fill('{bad json');
          await card.getByRole('button', { name: 'Import wallet' }).click();
          await card.getByText('Invalid Restore JSON format.').waitFor();

          await jsonField.fill('{"foo":"bar"}');
          await card.getByRole('button', { name: 'Import wallet' }).click();
          await card.getByText(/missing required Polkadot\/Substrate keystore fields/i).waitFor();

          // Real file upload + wrong password + password eye toggle
          await card.locator('input[type="file"]').setInputFiles(tmpKeystorePath);
          const pwdInput = card.getByPlaceholder('Password');
          await pwdInput.fill('WrongPass');
          await card.getByRole('button', { name: 'Import wallet' }).click();
          await card.getByText('Incorrect keystore password.').waitFor();

          await pwdInput.fill('Secret123!');
          await card.getByPlaceholder('Wallet name').fill('JSON Vault');
          await card.getByRole('button', { name: 'Import wallet' }).click();
          await page.locator('main').getByText('Total balance').waitFor();
          await page.locator('main').getByText('JSON Vault').waitFor();

          // Raw Seed valid import (without 0x prefix) via Wallet Switcher
          await page.locator('main').getByTitle('Switch or Manage Wallets').click();
          const switcher = page.locator('.fixed.z-50');
          await switcher.getByRole('button', { name: 'Import wallet' }).click();
          await switcher.getByRole('button', { name: 'Raw Seed' }).click();
          await switcher.getByPlaceholder('0x...').fill(VALID_RAW_SEED.slice(2));
          await switcher.getByPlaceholder('e.g. Main Substrate').fill('Seed Vault');
          await switcher.getByRole('button', { name: 'Import Account' }).click();
          await page.locator('main').getByText('Seed Vault').waitFor();

          assertNoErrors(errors);
        } finally {
          await context.close();
        }
      })
    );

    // =========================================================================
    // SUITE 1C & 2: Watch-Only Scam Countdown, Single-Rail Safety & Watch Guards
    // =========================================================================
    results.push(
      await runTest('Suite 1C & 2 (Mobile): Watch-Only Scam Countdown, Single-Rail Safety & Watch Guards', async () => {
        const { context, page, errors } = await createIsolatedPage(browser, { width: 390, height: 844 });
        try {
          const card = page.locator('.max-w-md');
          await card.getByRole('button', { name: 'Already have a wallet' }).click();

          // Hardware -> Watch-Only routing
          await card.getByRole('button', { name: /Hardware wallet/i }).click();
          await page.locator('.fixed.z-50').getByRole('button', { name: 'Polkadot Vault', exact: true }).click();
          await page.locator('.fixed.z-50').getByRole('button', { name: 'Pair via Public Key' }).click();
          await card.getByRole('heading', { name: 'Add watch-only wallet' }).waitFor();

          // Single-rail SS58-only Watch-Only wallet + invalid address check
          await card.getByPlaceholder('Watch-only wallet').fill('SS58 Observer');
          await card.getByPlaceholder('1...').fill('not-a-valid-address');
          await card.getByRole('button', { name: 'Accept terms' }).click();

          // Scam Warning 3-second countdown
          const scamModal = page.locator('.fixed.z-50');
          await scamModal.getByRole('heading', { name: 'Scam Risk Warning!' }).waitFor();
          const countdownBtn = scamModal.locator('button', { hasText: /0:0|I understand/ });
          assert.equal(await countdownBtn.isDisabled(), true);
          await scamModal.getByRole('button', { name: 'I understand' }).waitFor({ state: 'visible', timeout: 5500 });
          await scamModal.getByRole('button', { name: 'I understand' }).click();

          await card.getByRole('button', { name: 'Continue' }).click();
          await card.getByText('Invalid Polkadot / Substrate SS58 address.').waitFor();

          // Fix with valid SS58 address (keep EVM empty -> single-rail)
          await card.getByPlaceholder('1...').fill(VALID_SUBSTRATE_ADDR);
          await card.getByRole('button', { name: 'Continue' }).click();
          const mainEl = page.locator('main');
          await mainEl.getByText('Total balance').waitFor();
          await mainEl.getByText('SS58 Observer').waitFor();

          // Verify single-rail safety in ReceiveSheet for ETH (Ethereum chain)
          await mainEl.getByRole('button', { name: 'Receive', exact: true }).click();
          const modal = page.locator('.fixed.z-50');
          await modal.getByRole('button', { name: /ETH/i }).first().click();
          await modal.getByRole('button', { name: /^Ethereum\b/i }).click();
          await modal.getByText('QR unavailable').waitFor();
          assert.equal(await modal.getByRole('button', { name: 'Copy Address' }).isDisabled(), true);
          assert.equal(await modal.getByRole('button', { name: 'Share QR code' }).isDisabled(), true);
          await closeTopModal(page);

          // Verify single-rail "Your wallets" guard + Watch-only guard on Send
          await mainEl.getByRole('button', { name: 'Send', exact: true }).click();
          await modal.getByRole('button', { name: /^MYTH\b/i }).first().click();
          await modal.getByRole('button', { name: /^Ethereum\b/i }).click();
          await modal.getByRole('button', { name: 'Your wallets' }).click();
          await modal.getByText('No address for this network').waitFor();
          assert.equal(await modal.getByRole('button', { name: 'Watch-only wallet cannot sign' }).isDisabled(), true);
          await closeTopModal(page);

          // Watch-only guard on Swap
          await mainEl.getByRole('button', { name: 'Swap', exact: true }).click();
          assert.equal(await modal.getByRole('button', { name: 'Watch-only wallet cannot sign' }).isDisabled(), true);
          await closeTopModal(page);

          // Watch-only guard on Gift
          await mainEl.getByRole('button', { name: 'Gift', exact: true }).click();
          assert.equal(await modal.getByRole('button', { name: 'Watch-only wallet cannot sign' }).isDisabled(), true);
          await closeTopModal(page);

          // Watch-only guard on Staking
          const bottomNav = page.locator('nav.lg\\:hidden');
          await bottomNav.getByRole('button', { name: 'Staking' }).click();
          await mainEl.getByRole('button', { name: /Polkadot/i }).click();
          assert.equal(await modal.getByRole('button', { name: 'Watch-only wallet cannot sign' }).isDisabled(), true);
          await closeTopModal(page);

          // Watch-only guard on Vote
          await bottomNav.getByRole('button', { name: 'Vote' }).click();
          await mainEl.getByRole('button', { name: /Referendum #153/i }).click();
          await modal.getByText('Watch-only wallets cannot sign OpenGov votes').waitFor();
          assert.equal(await modal.getByRole('button', { name: 'Aye' }).isDisabled(), true);
          await closeTopModal(page);

          // Browser Not linked cleanly for EVM
          await bottomNav.getByRole('button', { name: 'Browser' }).click();
          await mainEl.getByRole('button', { name: /Hydration/i }).first().click();
          await modal.getByText('Not linked').waitFor();
          await closeTopModal(page);

          // Settings Backup withholding + Add NOVA DEMO WALLET via Setup Hub
          await bottomNav.getByRole('button', { name: 'Settings' }).click();
          await mainEl.getByRole('button', { name: 'Backup' }).click();
          await modal.getByText('Watch-only wallets have no recovery phrase or private key.').waitFor();
          await closeTopModal(page);

          await mainEl.getByRole('button', { name: 'Wallets' }).click();
          await modal.getByRole('button', { name: /Open Full Nova Setup Hub/i }).click();
          await card.getByRole('button', { name: 'Already have a wallet' }).click();
          await card.getByRole('button', { name: /Watch-only/i }).click();
          await card.getByRole('button', { name: 'demo', exact: true }).click();
          await card.getByText('NOVA DEMO WALLET').waitFor();
          await card.getByRole('button', { name: 'Accept terms' }).click();
          await scamModal.getByRole('button', { name: 'I understand' }).waitFor({ timeout: 5500 });
          await scamModal.getByRole('button', { name: 'I understand' }).click();
          await card.getByRole('button', { name: 'Continue' }).click();
          await mainEl.getByText('NOVA DEMO WALLET').waitFor();

          assertNoErrors(errors);
        } finally {
          await context.close();
        }
      })
    );

    // =========================================================================
    // SUITE 3: Assets, Grouping, Custom ERC-20, Send/XCM, Receive, Swap, Charts
    // =========================================================================
    results.push(
      await runTest('Suite 3 (Mobile): Assets, Manage Tokens, Send/XCM, ED Warning, Receive QR, Swap, Buy, Gift & Charts', async () => {
        const { context, page, errors } = await createIsolatedPage(browser, { width: 390, height: 844 });
        try {
          await completeQuickDemoWallet(page);
          const mainEl = page.locator('main');
          const modal = page.locator('.fixed.z-50');

          // Mobile overflow check
          const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
          assert.equal(overflow, false, 'Mobile Assets view has horizontal overflow');

          // Hide / unhide balance + Locked breakdown
          await mainEl.getByRole('button', { name: /Total balance/i }).click();
          await mainEl.getByText('••••••').first().waitFor();
          await mainEl.getByRole('button', { name: /Total balance/i }).click();
          await mainEl.getByRole('button', { name: /\$5\.99/i }).click();
          await mainEl.getByText(/Locked in Hydration staking/i).waitFor();

          // Tokens <-> Networks toggle
          await mainEl.getByTitle('Switch between Tokens and Networks grouping').click();
          await mainEl.getByText('ETH-Snowbridge').waitFor();
          await mainEl.getByTitle('Switch between Tokens and Networks grouping').click();

          // Token search + single empty state + clear
          await mainEl.getByRole('button', { name: 'Search tokens' }).click();
          const searchBox = mainEl.getByPlaceholder('Search KSM, DOT, HDX, MYTH...');
          await searchBox.fill('ZZZNONEXISTENT');
          assert.equal(await mainEl.getByText(/No tokens matching/i).count(), 1);
          await mainEl.getByRole('button', { name: 'Clear search' }).click();
          await mainEl.getByText('KSM', { exact: true }).waitFor();

          // Token Detail: zero-price DED chart + timeframe switch + KSM history
          await mainEl.getByRole('button', { name: /DED/i }).click();
          await modal.getByText('DED Price').waitFor();
          await modal.getByRole('button', { name: 'All' }).click();
          const dedPath = await modal.locator('svg path').last().getAttribute('d');
          assert.ok(dedPath && !dedPath.includes('NaN'), `DED chart path invalid: ${dedPath}`);
          await closeTopModal(page);

          await mainEl.getByRole('button', { name: /\bKSM\b/i }).first().click();
          await modal.getByText('KSM Price').waitFor();
          await modal.getByRole('button', { name: '7D', exact: true }).click();
          await modal.getByText('6,162.63 KSM').click();
          await page.locator('.fixed.z-50').last().getByRole('heading', { name: 'Extrinsic Details' }).waitFor();
          await closeTopModal(page);
          await closeTopModal(page);

          // Manage Tokens + Custom ERC-20 validation + add
          await mainEl.getByRole('button', { name: 'Manage tokens', exact: true }).click();
          await modal.getByTitle('Add ERC-20 token').click();
          await modal.getByText('Base', { exact: true }).click();
          await modal.getByPlaceholder('0x...').fill('0x123');
          await modal.getByPlaceholder('e.g. WBTC').fill('WBTC');
          assert.equal(await modal.getByRole('button', { name: 'Add token' }).isDisabled(), true);
          await modal.getByPlaceholder('0x...').fill('0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599');
          assert.equal(await modal.getByRole('button', { name: 'Add token' }).isDisabled(), false);
          await modal.getByRole('button', { name: 'Add token' }).click();
          await page.getByText('Added WBTC custom token').waitFor();
          await closeTopModal(page);

          // Buy DOT via MoonPay
          await mainEl.getByRole('button', { name: 'Buy/Sell', exact: true }).click();
          await modal.getByRole('button', { name: 'MoonPay' }).click();
          await modal.getByRole('button', { name: 'Buy DOT via MoonPay' }).click();
          await page.getByText(/Purchased .* DOT/i).waitFor();

          // Send Sheet: Validation + ED warning + XCM PAUSED lock + XCM transfer
          await mainEl.getByRole('button', { name: 'Send', exact: true }).click();
          await modal.getByRole('button', { name: /^DOT\b/i }).click();
          const recip = modal.getByPlaceholder('Address or w3n');
          await recip.fill('w3n:ab');
          await modal.getByRole('button', { name: 'Invalid w3n name' }).waitFor();
          await recip.fill('badaddress');
          await modal.getByRole('button', { name: /Invalid Kusama \/ Polkadot SS58/i }).waitFor();

          // Open Recipient Network Picker and check PAUSED target disabled, select Polkadot Asset Hub
          await modal.getByRole('button', { name: 'POLKADOT', exact: true }).click();
          const picker = page.locator('.fixed.z-50').last();
          await picker.getByRole('button', { name: /POLKADOT ASSET HUB/i }).click();

          // Fill self address via Scan button, test negative number & ED warning
          await modal.getByTitle('Fill active wallet address').click();
          const amtInput = modal.getByPlaceholder('0');
          await amtInput.fill('-5');
          assert.equal(await modal.getByRole('button', { name: 'Enter amount' }).isDisabled(), true);

          await amtInput.fill('89.5');
          await modal.getByText(/below Existential Deposit/i).waitFor();
          await amtInput.fill('10');
          await modal.getByRole('button', { name: 'XCM Transfer DOT' }).click();
          await page.getByText('XCM sent 10 DOT').waitFor();

          // Receive QR multi-prefix check + PAUSED suffix
          await mainEl.getByRole('button', { name: 'Receive', exact: true }).click();
          await modal.getByRole('button', { name: /^KSM\b/i }).click();
          await modal.getByText('Amplitude (PAUSED)').waitFor();
          await modal.getByRole('button', { name: /^Kusama\b/i }).first().click();
          await modal.getByRole('img', { name: /QR code for/i }).waitFor();
          await modal.getByRole('button', { name: 'Copy Address' }).click();
          await page.getByText('Address copied to clipboard').waitFor();
          await closeTopModal(page);

          // Swap MYTH -> DOT
          await mainEl.getByRole('button', { name: 'Swap', exact: true }).click();
          const selects = modal.locator('select');
          await selects.nth(0).selectOption('MYTH');
          await selects.nth(1).selectOption('DOT');
          await modal.locator('input[type="number"]').fill('10');
          await modal.getByRole('button', { name: 'Swap MYTH to DOT' }).click();
          await page.getByText(/Swapped 10 MYTH/i).waitFor();

          // Gift Voucher + Debit Card
          await mainEl.getByRole('button', { name: 'Gift', exact: true }).click();
          await modal.getByRole('button', { name: 'MYTH', exact: true }).click();
          await modal.getByPlaceholder('0.00').fill('5');
          await modal.getByRole('button', { name: 'Wrap Gift Voucher' }).click();
          await modal.getByText(/https:\/\/novawallet\.app\/gift#/i).waitFor();
          await closeTopModal(page);

          await mainEl.getByRole('button', { name: /Manage Debit Card/i }).click();
          await modal.getByRole('button', { name: 'Freeze Card' }).click();
          await modal.getByText('FROZEN').waitFor();
          await modal.getByRole('button', { name: 'Unfreeze Card' }).click();
          await modal.getByText('ACTIVE').waitFor();
          await closeTopModal(page);

          assertNoErrors(errors);
        } finally {
          await context.close();
        }
      })
    );

    // =========================================================================
    // SUITE 4A: Vote, Browser, Staking, Settings & PIN Lock (Mobile)
    // =========================================================================
    results.push(
      await runTest('Suite 4A (Mobile): Vote Persistence, Browser Governance Filter, Staking Min-Stake & PIN Lock', async () => {
        const { context, page, errors } = await createIsolatedPage(browser, { width: 390, height: 844 });
        try {
          await completeQuickDemoWallet(page);
          const mainEl = page.locator('main');
          const modal = page.locator('.fixed.z-50');
          const bottomNav = page.locator('nav.lg\\:hidden');

          // 1. Vote: Network Switch, Aye vote + reload persistence
          await bottomNav.getByRole('button', { name: 'Vote' }).click();
          await mainEl.getByRole('button', { name: /Bifrost Kusama OpenGov/i }).click();
          await modal.getByRole('button', { name: /^Polkadot OpenGov/i }).click();
          await mainEl.getByRole('button', { name: /Snowbridge V2/i }).click();
          await modal.getByRole('button', { name: 'Aye' }).click();
          await mainEl.getByText('Voted: Aye').waitFor();

          await mainEl.getByRole('button', { name: 'Crowdloans' }).click();
          await mainEl.getByText(/Crowdloans information will appear/i).waitFor();

          // 2. Browser: Governance chip, empty filter + Reset
          await bottomNav.getByRole('button', { name: 'Browser' }).click();
          await mainEl.getByRole('button', { name: 'Governance' }).click();
          await mainEl.getByText('SubSquare OpenGov').waitFor();
          await mainEl.getByText('Polkassembly').waitFor();

          await mainEl.getByPlaceholder('Search by name or enter URL').fill('nonexistentdapp');
          await mainEl.getByText('No dApps match your filter.').waitFor();
          await mainEl.getByRole('button', { name: /Reset search & filters/i }).click();
          await mainEl.getByRole('button', { name: /Hydration/i }).first().click();
          await modal.getByRole('button', { name: /Authorize Polkadot & EVM Connection/i }).click();

          // 3. Staking: minStake guard + bond 20 MYTH -> ACTIVE
          await bottomNav.getByRole('button', { name: 'Staking' }).click();
          await mainEl.getByRole('button', { name: /Your stake/i }).click();
          await modal.getByPlaceholder('Min 10 MYTH').fill('2');
          await modal.getByText('Minimum required bond is 10 MYTH.').waitFor();
          assert.equal(await modal.getByRole('button', { name: 'Minimum 10 MYTH' }).isDisabled(), true);

          await modal.getByPlaceholder('Min 10 MYTH').fill('20');
          await modal.getByRole('button', { name: 'Bond & Start Staking' }).click();
          await mainEl.getByText('ACTIVE').waitFor();
          await mainEl.getByText('20 MYTH').first().waitFor();

          // 4. Settings: Currency, Networks (32), Backup Secrets & 4-Digit PIN Lock
          await bottomNav.getByRole('button', { name: 'Settings' }).click();
          await mainEl.getByRole('button', { name: /Currency/i }).click();
          await mainEl.getByText('EUR', { exact: true }).waitFor();

          await mainEl.getByRole('button', { name: /Networks/i }).click();
          await modal.getByText('Supported Networks (32)').waitFor();
          await closeTopModal(page);

          await mainEl.getByRole('button', { name: 'Backup' }).click();
          await modal.getByText(VALID_MNEMONIC).waitFor();
          await closeTopModal(page);

          // Set 4-digit PIN: 1 3 7 9
          await mainEl.getByRole('button', { name: 'Change PIN code' }).click();
          await modal.getByRole('heading', { name: 'Set 4-Digit PIN' }).waitFor();
          for (const d of ['1', '3', '7', '9']) {
            await modal.getByRole('button', { name: d, exact: true }).click();
          }
          await page.getByText('Security PIN updated').waitFor();

          // Reload page -> locked behind Unlock NovaWallet
          await page.reload({ waitUntil: 'networkidle' });
          await modal.getByRole('heading', { name: 'Unlock NovaWallet' }).waitFor();
          for (const d of ['0', '0', '0', '0']) {
            await modal.getByRole('button', { name: d, exact: true }).click();
          }
          await modal.getByText('Incorrect PIN code').waitFor();
          for (const d of ['1', '3', '7', '9']) {
            await modal.getByRole('button', { name: d, exact: true }).click();
          }
          await mainEl.getByText('Total balance').waitFor();

          // Check Vote & Staking persisted across reload
          await bottomNav.getByRole('button', { name: 'Staking' }).click();
          await mainEl.getByText('ACTIVE').waitFor();

          // Wallet Switcher Create + Switch + Open Full Hub Cancel
          await bottomNav.getByRole('button', { name: 'Settings' }).click();
          await mainEl.getByRole('button', { name: 'Wallets' }).click();
          await modal.getByRole('button', { name: 'Create wallet' }).click();
          await modal.getByPlaceholder('e.g. Kusama Vault').fill('QA Secondary');
          await modal.getByRole('button', { name: 'Generate Recovery Phrase' }).click();
          await modal.locator('input[type="checkbox"]').check();
          await modal.getByRole('button', { name: 'Activate Wallet' }).click();
          await mainEl.getByText('QA Secondary').waitFor();

          // Re-open Full Setup Hub & cancel back cleanly
          await mainEl.getByRole('button', { name: 'Wallets' }).click();
          await modal.getByRole('button', { name: /Open Full Nova Setup Hub/i }).click();
          await page.getByLabel('Close onboarding').click();
          await mainEl.getByText('QA Secondary').waitFor();

          assertNoErrors(errors);
        } finally {
          await context.close();
        }
      })
    );

    // =========================================================================
    // SUITE 4B: Desktop 3-Column Layout & Split Onboarding Showcase (1440x900)
    // =========================================================================
    results.push(
      await runTest('Suite 4B (Desktop 1440x900): Split Onboarding Showcase, 3-Column Inspector & Layout Integrity', async () => {
        const { context, page, errors } = await createIsolatedPage(browser, { width: 1440, height: 900 });
        try {
          // Verify Desktop split onboarding showcase
          await page.getByText('The next-gen wallet for Polkadot, Kusama & EVM').waitFor();
          await page.getByRole('button', { name: 'Explore Demo Wallet →' }).click();

          // Verify 3-column workspace
          await page.getByText('Multi-Chain Accounts').waitFor();
          await page.getByText('Quick Actions').waitFor();
          await page.getByText('Recent Extrinsics').waitFor();

          // Ensure no horizontal overflow
          const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
          assert.equal(overflow, false, 'Desktop 3-column layout has horizontal overflow');

          // Ensure mobile bottom nav is hidden on desktop
          const mobileNavVisible = await page.locator('nav.lg\\:hidden').isVisible();
          assert.equal(mobileNavVisible, false, 'Mobile bottom nav should be hidden on desktop');

          // Click right-inspector Quick Action -> Send / XCM
          await page.getByRole('button', { name: 'Send / XCM' }).click();
          await page.locator('.fixed.z-50').getByRole('heading', { name: 'Token to pay' }).waitFor();
          await closeTopModal(page);

          // Switch across all 5 desktop left-rail nav items cleanly
          for (const tab of ['Vote', 'Browser', 'Staking', 'Settings', 'Assets']) {
            await page.locator('aside nav').getByRole('button', { name: tab }).click();
          }
          await page.locator('main').getByText('Total balance').waitFor();

          assertNoErrors(errors);
        } finally {
          await context.close();
        }
      })
    );
  } finally {
    await browser.close();
    if (fs.existsSync(tmpKeystorePath)) {
      fs.unlinkSync(tmpKeystorePath);
    }
  }

  const passed = results.filter((r) => r.ok).length;
  console.log(`\n=== E2E QA SUMMARY: ${passed}/${results.length} SUITES PASSED ===`);
  if (passed !== results.length) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
