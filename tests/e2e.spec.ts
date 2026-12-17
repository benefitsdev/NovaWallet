import { expect, test, type Page } from '@playwright/test';

const VALID_MNEMONIC =
  'bottom drive obey lake curtain smoke basket hold race lonely fit walk';
const VALID_SUBSTRATE_ADDR = '15oF4uVJwmo4TdGW7VfQxNLavjCXviqxT9S1MgbjMNHr6Sp5';

function attachRuntimeErrorGuard(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (err) => {
    errors.push(`pageerror: ${err.message}`);
  });
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const text = msg.text();
      if (!text.includes('WebSocket') && !text.includes('favicon')) {
        errors.push(`console.error: ${text}`);
      }
    }
  });
  return errors;
}

async function resetAppStorage(page: Page) {
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.clear();
  });
  await page.reload();
  await expect(page.getByRole('heading', { name: 'NOVA' })).toBeVisible();
}

async function importValidWallet(page: Page, walletName = 'Bot') {
  await resetAppStorage(page);
  await page.getByRole('button', { name: 'Already have a wallet' }).click();
  await page.getByRole('button', { name: /Passphrase Use your 12/i }).click();
  await page.getByPlaceholder('Mnemonic passphrase').fill(VALID_MNEMONIC);
  await page.getByPlaceholder('Wallet name').fill(walletName);
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByText('Total balance')).toBeVisible();
}

async function navigateMainTab(
  page: Page,
  tabName: 'Assets' | 'Vote' | 'Browser' | 'Staking' | 'Settings',
  isMobile: boolean
) {
  if (isMobile) {
    await page.locator('nav').getByRole('button', { name: tabName }).click();
  } else {
    await page.locator('aside nav').getByRole('button', { name: tabName }).click();
  }
}

test.describe('NovaWallet End-to-End QA Suite', () => {
  test('Onboarding: welcome terms gate, legal modals, cloud alert, hardware pairing & wallet creation', async ({
    page,
  }) => {
    const errors = attachRuntimeErrorGuard(page);
    await resetAppStorage(page);

    // Legal modals & terms checkbox gate
    await page.getByRole('button', { name: 'Terms of Service' }).click();
    await expect(page.getByText(/non-custodial multi-chain wallet/i)).toBeVisible();
    await page.getByRole('button', { name: 'Close' }).click();

    await page.getByRole('button', { name: 'Privacy Notice' }).click();
    await expect(page.getByText(/does not collect or transmit/i)).toBeVisible();
    await page.getByRole('button', { name: 'Close' }).click();

    const termsBox = page.getByRole('checkbox');
    const createBtn = page.getByRole('button', { name: 'Create a new wallet' });
    const importBtn = page.getByRole('button', { name: 'Already have a wallet' });

    await termsBox.click();
    await expect(createBtn).toBeDisabled();
    await expect(importBtn).toBeDisabled();

    await termsBox.click();
    await expect(createBtn).toBeEnabled();
    await expect(importBtn).toBeEnabled();

    // Import Hub -> Cloud backup alert
    await importBtn.click();
    await page.getByRole('button', { name: /Cloud backup/i }).click();
    await expect(page.getByText('iCloud authentication failed')).toBeVisible();
    await page.getByRole('button', { name: 'Close' }).click();

    // Import Hub -> Hardware wallet sheet -> Pair via Public Key
    await page.getByRole('button', { name: /Hardware wallet/i }).click();
    const hwSheet = page.locator('.fixed.inset-0');
    await expect(hwSheet.getByText('Select hardware wallet')).toBeVisible();
    await expect(hwSheet.getByRole('button', { name: 'Polkadot Vault', exact: true })).toBeVisible();
    await expect(
      hwSheet.getByRole('button', { name: /^Ledger \(Generic Polkadot app\)/ })
    ).toBeVisible();
    await expect(hwSheet.getByRole('button', { name: 'Ledger (Legacy)', exact: true })).toBeVisible();
    await expect(hwSheet.getByRole('button', { name: 'Parity Signer', exact: true })).toBeVisible();
    await hwSheet.getByRole('button', { name: 'Polkadot Vault', exact: true }).click();
    await hwSheet.getByRole('button', { name: 'Pair via Public Key', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Add watch-only wallet' })).toBeVisible();
    await expect(page.getByPlaceholder('Watch-only wallet')).toHaveValue('Polkadot Vault');

    // Back to Welcome -> Create a new wallet edge cases
    await page.locator('button').filter({ has: page.locator('svg') }).first().click();
    await page.locator('button').filter({ has: page.locator('svg') }).first().click();
    await createBtn.click();
    await expect(page.getByRole('heading', { name: 'Give your wallet a name' })).toBeVisible();

    // Whitespace-only name must stay disabled
    const nameInput = page.getByPlaceholder('My new wallet');
    await nameInput.fill('   ');
    await expect(page.getByRole('button', { name: /Enter wallet name|Continue/ })).toBeDisabled();

    await nameInput.fill('Kusama Vault');
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByRole('heading', { name: 'Backup your passphrase' })).toBeVisible();

    const finishCreateBtn = page.getByRole('button', { name: 'Continue' });
    await expect(finishCreateBtn).toBeDisabled();
    await page.locator('input[type="checkbox"]').check();
    await expect(finishCreateBtn).toBeEnabled();
    await finishCreateBtn.click();

    await expect(page.getByText('Total balance')).toBeVisible();
    await expect(page.getByText('Kusama Vault').first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Onboarding: Passphrase, Raw Seed & Restore JSON error validation', async ({
    page,
  }) => {
    const errors = attachRuntimeErrorGuard(page);
    await resetAppStorage(page);
    await page.getByRole('button', { name: 'Already have a wallet' }).click();

    // Passphrase invalid input -> inline error
    await page.getByRole('button', { name: /Passphrase Use your 12/i }).click();
    await page.getByPlaceholder('Mnemonic passphrase').fill('invalid five word test phrase');
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByText(/Invalid 12 or 24-word BIP39 recovery phrase/i)).toBeVisible();

    // Back -> Restore JSON invalid JSON & missing fields
    await page.locator('button').filter({ has: page.locator('svg') }).first().click();
    await page.getByRole('button', { name: /Restore JSON/i }).click();
    const jsonField = page.getByPlaceholder('Paste json or upload file...');
    await jsonField.fill('{malformed');
    await page.getByRole('button', { name: 'Import wallet' }).click();
    await expect(page.getByText('Invalid Restore JSON format.')).toBeVisible();

    await jsonField.fill('{"foo":"bar"}');
    await page.getByRole('button', { name: 'Import wallet' }).click();
    await expect(
      page.getByText('JSON file is missing required Polkadot/Substrate keystore fields.')
    ).toBeVisible();

    // Back -> Raw Seed invalid length -> valid 64-hex seed
    await page.locator('button').filter({ has: page.locator('svg') }).first().click();
    await page.getByRole('button', { name: /Raw seed/i }).click();
    await page.getByPlaceholder('0xAB').fill('0x1234');
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByText(/must be 64 hex characters/i)).toBeVisible();

    await page.getByPlaceholder('0xAB').fill('0x' + 'a'.repeat(64));
    await page.getByPlaceholder('Name').fill('Seed Account');
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByText('Total balance')).toBeVisible();
    await expect(page.getByText('Seed Account').first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Watch-Only Demo & Single-Rail SS58 safety + read-only signing guards', async ({
    page,
    isMobile,
  }) => {
    const errors = attachRuntimeErrorGuard(page);
    await resetAppStorage(page);

    await page.getByRole('button', { name: 'Already have a wallet' }).click();
    await page.getByRole('button', { name: /Watch-only Track any wallet/i }).click();

    // Demo tab + Scam Risk Warning 3-second countdown
    await page.getByRole('button', { name: /^demo$/i }).click();
    await expect(page.getByText('NOVA DEMO WALLET')).toBeVisible();
    await page.getByRole('button', { name: 'Accept terms' }).click();
    await expect(page.getByRole('heading', { name: 'Scam Risk Warning!' })).toBeVisible();

    const understandBtn = page.getByRole('button', { name: /^0:0/ });
    await expect(understandBtn).toBeDisabled();
    await expect(page.getByRole('button', { name: 'I understand', exact: true })).toBeEnabled({
      timeout: 6000,
    });
    await page.getByRole('button', { name: 'I understand', exact: true }).click();
    await page.getByRole('button', { name: 'Continue', exact: true }).click();

    await expect(page.getByText('Total balance')).toBeVisible();
    await expect(page.getByText('Watch', { exact: true })).toBeVisible();

    const modal = page.locator('.fixed.inset-0.z-50');

    // Watch-Only Guard 1: Send blocked
    await page.getByRole('button', { name: 'Send', exact: true }).click();
    await modal.getByRole('button', { name: /MYTH/i }).first().click();
    await modal.getByRole('button', { name: /Mythos/i }).first().click();
    await expect(modal.getByRole('button', { name: 'Watch-only wallet cannot sign' })).toBeDisabled();
    await modal.locator('button').nth(1).click();

    // Watch-Only Guard 2: Swap blocked
    await page.getByRole('button', { name: 'Swap', exact: true }).click();
    await expect(modal.getByRole('button', { name: 'Watch-only wallet cannot sign' })).toBeDisabled();
    await modal.locator('button').first().click();

    // Watch-Only Guard 3: Gift blocked
    await page.getByRole('button', { name: 'Gift', exact: true }).click();
    await expect(modal.getByRole('button', { name: 'Watch-only wallet cannot sign' })).toBeDisabled();
    await modal.locator('button').first().click();

    // Watch-Only Guard 4: Vote blocked
    await navigateMainTab(page, 'Vote', Boolean(isMobile));
    await page.getByRole('button', { name: /Referendum #153/i }).click();
    await expect(modal.getByText('Watch-only wallets cannot sign OpenGov votes')).toBeVisible();
    await expect(modal.getByRole('button', { name: 'Aye', exact: true })).toBeDisabled();
    await modal.locator('button').first().click();

    // Watch-Only Guard 5: Staking blocked
    await navigateMainTab(page, 'Staking', Boolean(isMobile));
    await page.getByRole('button', { name: /Polkadot/i }).first().click();
    await expect(modal.getByRole('button', { name: 'Watch-only wallet cannot sign' })).toBeDisabled();
    await modal.locator('button').first().click();

    // Single-rail SS58-only watch wallet Receive safety
    await navigateMainTab(page, 'Assets', Boolean(isMobile));
    await page.getByRole('button', { name: /NOVA DEMO WALLET/i }).click();
    await modal.getByRole('button', { name: /Open Full Nova Setup Hub/i }).click();
    await page.getByRole('button', { name: 'Already have a wallet' }).click();
    await page.getByRole('button', { name: /Watch-only Track any wallet/i }).click();
    await page.getByPlaceholder('Watch-only wallet').fill('SS58 Only');
    await page.getByPlaceholder('1...').fill(VALID_SUBSTRATE_ADDR);
    await page.getByRole('button', { name: 'Accept terms' }).click();
    await expect(page.getByRole('button', { name: 'I understand', exact: true })).toBeEnabled({
      timeout: 6000,
    });
    await page.getByRole('button', { name: 'I understand', exact: true }).click();
    await page.getByRole('button', { name: 'Continue', exact: true }).click();

    await page.getByRole('button', { name: 'Receive', exact: true }).click();
    await modal.getByRole('button', { name: /ETH/i }).first().click();
    await modal.getByRole('button', { name: /^Ethereum\b/i }).first().click();
    await expect(modal.getByText('QR unavailable')).toBeVisible();
    await expect(modal.getByRole('button', { name: 'Copy Address' })).toBeDisabled();
    await expect(modal.getByRole('button', { name: 'Share QR code' })).toBeDisabled();
    expect(errors).toEqual([]);
  });

  test('Assets, Manage Tokens, Custom ERC-20, Send/XCM, ED Warning, Receive QR & Utilities', async ({
    page,
  }) => {
    const errors = attachRuntimeErrorGuard(page);
    await importValidWallet(page, 'Bot');

    // Privacy eye toggle & Locked badge
    await page.getByRole('button', { name: 'Total balance' }).click();
    await expect(page.getByText('••••••').first()).toBeVisible();
    await page.getByRole('button', { name: 'Total balance' }).click();

    // Tokens <-> Networks grouping toggle
    await page.getByRole('button', { name: 'Tokens', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Networks', exact: true })).toBeVisible();
    await expect(page.getByText('ETH-Snowbridge')).toBeVisible();
    await page.getByRole('button', { name: 'Networks', exact: true }).click();

    // Search & empty state
    await page.getByRole('button', { name: 'Search tokens', exact: true }).click();
    await page.getByPlaceholder('Search KSM, DOT, HDX, MYTH...').fill('NONEXISTENT_TOKEN');
    await expect(page.getByText(/No tokens matching/i)).toBeVisible();
    await page.getByRole('button', { name: 'Clear search', exact: true }).click();
    await page.getByRole('button', { name: 'Search tokens', exact: true }).click();

    const modal = page.locator('.fixed.inset-0.z-50');

    // Manage Tokens & Custom ERC-20
    await page.getByRole('button', { name: 'Manage tokens', exact: true }).click();
    await modal.getByTitle('Add ERC-20 token').click();
    await modal.getByText('Base', { exact: true }).click();
    await modal.getByPlaceholder('0x...').fill('0x123');
    await modal.getByPlaceholder('e.g. WBTC').fill('WBTC');
    await expect(modal.getByRole('button', { name: 'Add token' })).toBeDisabled();
    await modal.getByPlaceholder('0x...').fill('0x1111111111111111111111111111111111111111');
    await expect(modal.getByRole('button', { name: 'Add token' })).toBeEnabled();
    await modal.getByRole('button', { name: 'Add token' }).click();
    await modal.locator('button').first().click();
    await expect(page.getByRole('button', { name: /WBTC/i })).toBeVisible();

    // Receive QR multi-prefix check
    await page.getByRole('button', { name: 'Receive', exact: true }).click();
    await modal.getByRole('button', { name: /^KSM/i }).first().click();
    await modal.getByRole('button', { name: /^Kusama\b/i }).first().click();
    await expect(modal.getByText('Receive KSM')).toBeVisible();
    await expect(modal.locator('img[alt^="QR code for "]')).toBeVisible();
    await modal.getByRole('button', { name: 'Copy Address' }).click();
    await expect(modal.getByRole('button', { name: 'Copied!' })).toBeVisible();
    await modal.locator('button').nth(1).click();

    // Send Validation + Cross-Chain XCM Transfer
    await page.getByRole('button', { name: 'Send', exact: true }).click();
    await modal.getByRole('button', { name: /^MYTH/i }).first().click();
    await modal.getByRole('button', { name: /^Mythos/i }).first().click();
    await modal.getByPlaceholder('Address or w3n').fill(VALID_SUBSTRATE_ADDR);
    await expect(modal.getByRole('button', { name: 'Invalid 0x EVM address' })).toBeDisabled();

    // Switch destination to Hydration (Cross-chain XCM)
    await modal.getByRole('button', { name: 'MYTHOS' }).click();
    await modal.getByRole('button', { name: /HYDRATION/i }).first().click();
    await modal.getByPlaceholder('Address or w3n').fill('w3n:ab');
    await expect(modal.getByRole('button', { name: 'Invalid w3n name' })).toBeDisabled();

    await modal.getByRole('button', { name: 'Your wallets' }).click();
    await modal.locator('button').filter({ hasText: 'Bot' }).last().click();
    await modal.getByPlaceholder('0').fill('10');
    await expect(modal.getByRole('button', { name: 'XCM Transfer MYTH' })).toBeEnabled();
    await modal.getByRole('button', { name: 'XCM Transfer MYTH' }).click();
    await expect(page.getByText(/XCM sent 10 MYTH/i)).toBeVisible();

    // Send ED Warning & Insufficient Balance check on DOT
    await page.getByRole('button', { name: 'Send', exact: true }).click();
    await modal.getByRole('button', { name: /^DOT/i }).first().click();
    await modal.getByPlaceholder('Address or w3n').fill(VALID_SUBSTRATE_ADDR);
    await modal.getByPlaceholder('0').fill('0.005');
    await expect(modal.getByText(/below Existential Deposit/i)).toBeVisible();
    await modal.getByPlaceholder('0').fill('5');
    await expect(
      modal.getByRole('button', { name: 'Insufficient transferable balance' })
    ).toBeDisabled();
    await modal.locator('button').nth(1).click();

    // Buy/Sell simulation + Swap + Gift + Debit Card + Zero-price Chart
    await page.getByRole('button', { name: 'Buy/Sell', exact: true }).click();
    await modal.getByRole('button', { name: /MoonPay/i }).click();
    await modal.getByRole('button', { name: /Buy DOT via MoonPay/i }).click();
    await expect(page.getByText(/Purchased .* DOT/i)).toBeVisible();

    await page.getByRole('button', { name: 'Swap', exact: true }).click();
    await modal.getByPlaceholder('0').fill('5');
    await modal.getByRole('button', { name: /Swap DOT to KSM/i }).click();
    await expect(page.getByText(/Swapped 5 DOT/i)).toBeVisible();

    await page.getByRole('button', { name: 'Gift', exact: true }).click();
    await modal.getByPlaceholder('0.00').fill('2');
    await modal.getByRole('button', { name: 'Wrap Gift Voucher' }).click();
    await expect(modal.getByText(/https:\/\/novawallet\.app\/gift/i)).toBeVisible();
    await modal.locator('button').first().click();

    await page.getByRole('button', { name: 'Manage Debit Card' }).click();
    await modal.getByRole('button', { name: 'Freeze Card' }).click();
    await expect(modal.getByText('FROZEN')).toBeVisible();
    await modal.locator('button').first().click();

    // Zero-price token chart safety (DED)
    await page.getByRole('button', { name: /^DED/i }).first().click();
    await expect(modal.getByText('DED Price')).toBeVisible();
    const chartPath = await modal.locator('svg path').first().getAttribute('d');
    expect(chartPath).not.toContain('NaN');
    expect(errors).toEqual([]);
  });

  test('Vote, Browser, Staking minStake, Settings PIN Lock & Responsive Layout', async ({
    page,
    isMobile,
  }) => {
    const errors = attachRuntimeErrorGuard(page);
    await importValidWallet(page, 'Bot');

    // Buy $50 DOT first so we have > 1 DOT available to test Staking minStake + bond
    await page.getByRole('button', { name: 'Buy/Sell', exact: true }).click();
    await page.getByRole('button', { name: /Buy DOT/i }).click();

    // Vote flow: Crowdloans toggle, Kusama OpenGov filter + vote
    await navigateMainTab(page, 'Vote', Boolean(isMobile));
    await page.getByRole('button', { name: 'Crowdloans', exact: true }).click();
    await expect(
      page.getByText('Crowdloans information will appear here when they start')
    ).toBeVisible();
    await page.getByRole('button', { name: 'Governance', exact: true }).click();

    await page.getByRole('button', { name: /^Bifrost Kusama OpenGov/i }).click();
    await page.getByRole('button', { name: /^Kusama OpenGov/i }).click();
    await page.getByRole('button', { name: /Kusama Runtime v1\.4\.2/i }).click();
    await page.getByRole('button', { name: 'Aye', exact: true }).click();
    await expect(page.getByText('Voted: Aye')).toBeVisible();

    // Browser flow: Governance category & empty search reset
    await navigateMainTab(page, 'Browser', Boolean(isMobile));
    await page.getByRole('button', { name: 'Governance', exact: true }).click();
    await expect(page.getByText('SubSquare OpenGov')).toBeVisible();
    await expect(page.getByText('Polkassembly')).toBeVisible();

    await page.getByPlaceholder('Search by name or enter URL').fill('zzzzzz');
    await expect(page.getByText('No dApps match your filter.')).toBeVisible();
    await page.getByRole('button', { name: /Reset search/i }).click();
    await page.getByRole('button', { name: /Hydration Bridge, DEX, Staking/i }).first().click();
    await page.getByRole('button', { name: /Authorize Polkadot & EVM Connection/i }).click();

    // Staking flow: minStake check (< 1 DOT rejected) -> valid bond
    await navigateMainTab(page, 'Staking', Boolean(isMobile));
    await page.getByRole('button', { name: /Polkadot Available:/i }).click();
    await page.getByPlaceholder(/Min 1 DOT/i).fill('0.5');
    await expect(page.getByText('Minimum required bond is 1 DOT.')).toBeVisible();
    await expect(page.getByRole('button', { name: /Minimum 1 DOT/i })).toBeDisabled();

    await page.getByPlaceholder(/Min 1 DOT/i).fill('5');
    await page.getByRole('button', { name: 'Bond & Start Staking' }).click();
    await expect(page.getByText('Staked: 5 DOT')).toBeVisible();

    // Settings & PIN lock persistence across reload
    await navigateMainTab(page, 'Settings', Boolean(isMobile));
    await page.getByRole('button', { name: 'Networks' }).click();
    await expect(page.getByText(/Supported Networks \(32\)/)).toBeVisible();
    await page.locator('.fixed.inset-0 button').first().click();

    await page.getByRole('button', { name: 'Backup' }).click();
    await expect(page.getByText(VALID_MNEMONIC)).toBeVisible();
    await page.locator('.fixed.inset-0 button').first().click();

    await page.getByRole('button', { name: 'Change PIN code' }).click();
    for (const d of ['1', '2', '3', '4']) {
      await page.getByRole('button', { name: d, exact: true }).click();
    }

    // Reload and verify PIN lock blocks access until 1234 is entered
    await page.reload();
    await expect(page.getByText('Unlock NovaWallet')).toBeVisible();
    for (const d of ['0', '0', '0', '0']) {
      await page.getByRole('button', { name: d, exact: true }).click();
    }
    await expect(page.getByText('Incorrect PIN code')).toBeVisible();

    for (const d of ['1', '2', '3', '4']) {
      await page.getByRole('button', { name: d, exact: true }).click();
    }
    await expect(page.getByText('Total balance')).toBeVisible();

    // Viewport geometry check (zero horizontal overflow; desktop shows 3 columns)
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasOverflow).toBe(false);

    if (!isMobile) {
      await expect(page.getByText('Multi-Chain Accounts')).toBeVisible();
      await expect(page.getByText('Recent Extrinsics')).toBeVisible();
    } else {
      await expect(page.locator('nav:visible')).toBeVisible();
    }

    // Verify persisted Vote & Staking state survived reload
    await navigateMainTab(page, 'Staking', Boolean(isMobile));
    await expect(page.getByText('Staked: 5 DOT')).toBeVisible();
    await navigateMainTab(page, 'Vote', Boolean(isMobile));
    await page.getByRole('button', { name: /^Bifrost Kusama OpenGov/i }).click();
    await page.getByRole('button', { name: /^Kusama OpenGov/i }).click();
    await expect(page.getByText('Voted: Aye')).toBeVisible();

    expect(errors).toEqual([]);
  });
});
