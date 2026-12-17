# NovaWallet End-to-End Manual QA Checklist & Edge-Case Matrix

**Scope:** Multi-chain Kusama / Polkadot / Parachain / EVM Self-Custody Wallet  
**Viewports:** Mobile (`390×844`) & Desktop 3-Column (`1440×900`)  
**Persistence Keys:** `nova_onboarded_v2`, `nova_wallets_v1`, `nova_active_wallet_v1`, `nova_tokens_v1`, `nova_history_v1`, `nova_referenda_v1`, `nova_staking_v1`, `nova_settings_v1`, `nova_auto_add_v1`

---

## 1. Launch & Onboarding Flows (`TC-ONB-*`)

| ID | Scenario & Steps | Boundary / Edge-Case Inputs | Expected Result |
|---|---|---|---|
| **TC-ONB-01** | Fresh launch (`localStorage` cleared) -> Welcome screen & Terms gate | Uncheck Terms checkbox | Both **Create a new wallet** and **Already have a wallet** become disabled (`cursor-not-allowed`). |
| **TC-ONB-02** | Legal Modals on Welcome screen | Tap **Terms of Service** and **Privacy Notice** | Respective modal opens with non-custodial copy and closes cleanly via **Close** or `X`. |
| **TC-ONB-03** | Create New Wallet -> Name & Phrase Generation | Enter whitespace `"   "` -> then `"Kusama Vault"` | Whitespace keeps **Enter wallet name** disabled; valid name transitions to 12-word BIP39 grid; **Copy passphrase** triggers toast; **Continue** stays disabled until backup checkbox is checked. |
| **TC-ONB-04** | Desktop Onboarding Showcase (`1440×900`) | Click **Explore Demo Wallet →** in left showcase | Bootstraps deterministic wallet (`Bot`) and opens 3-column workspace directly. |
| **TC-ONB-05** | Import Hub -> Cloud Backup (`iCloud`) | Tap **Cloud backup** card | Displays **iCloud authentication failed** modal; **Close** returns to Import Hub. |
| **TC-ONB-06** | Import Hub -> Passphrase & Trust Wallet | Enter 5 random words `"apple banana cherry"` -> then valid 12-word BIP39 phrase with extra spaces | Invalid phrase shows `"Invalid 12 or 24-word BIP39 recovery phrase."`; valid phrase derives Sr25519 + EVM keys and enters workspace. |
| **TC-ONB-07** | Import Hub -> Raw Seed | Enter 63 hex chars or non-hex `"0xZZZ"` -> then valid 64-hex with/without `0x` | Invalid seed shows `"Raw seed / private key must be 64 hex characters (32 bytes)."`; valid 64-hex seed imports cleanly. |
| **TC-ONB-08** | Import Hub -> Restore JSON Keystore | Paste invalid JSON, missing fields JSON, or valid Polkadot.js JSON + wrong password -> then right password | Shows specific errors (`"Invalid Restore JSON format."`, `"JSON file is missing required Polkadot/Substrate keystore fields."`, `"Incorrect keystore password."`); toggles password visibility (`Eye`/`EyeOff`); valid password restores account. |
| **TC-ONB-09** | Import Hub -> Hardware Wallet Sheet | Select **Polkadot Vault** -> **Pair via Public Key** | Routes cleanly to Watch-Only screen pre-populated with hardware name. |
| **TC-ONB-10** | Watch-Only Custom & Demo + Scam Warning Countdown | Tap **Accept terms**; wait 3 seconds; test invalid SS58, valid SS58-only, valid EVM-only, and **Demo** tab (`NOVA DEMO WALLET`) | Button counts down `0:03` → `0:02` → `0:01` → **I understand**; single-rail watch wallets import cleanly without requiring the other rail; **Demo** imports `NOVA DEMO WALLET`. |

---

## 2. Assets, Portfolio Grouping & Custom Tokens (`TC-AST-*`)

| ID | Scenario & Steps | Boundary / Edge-Case Inputs | Expected Result |
|---|---|---|---|
| **TC-AST-01** | Total Balance Visibility Toggle | Toggle Eye icon on Hero card | Hero Total Balance, Locked pill, token rows, network rows, Token Detail, and Staking values switch between numeric figures and `••••`. |
| **TC-AST-02** | Locked Balance Info Breakdown | Tap Locked USD pill (`$7.33` / `••••`) | Reveals dismissible breakdown banner (`Locked in Hydration staking & Kusama vesting/deposits`). |
| **TC-AST-03** | Tokens ↔ Networks Grouping | Tap **Tokens** header toggle | Switches to **Networks** grouping (`HYDRATION`, `MYTHOS`, `KUSAMA`, `POLKADOT`, `ETHEREUM`), showing `ETH-Snowbridge` and `MYTH-Snowbridge`. |
| **TC-AST-04** | Token Search & Empty State | Search `"ksm"` -> search `"ZZZ999"` -> tap **Clear search** | Filters list accurately; renders a single empty-state card with **Clear search** button that restores all tokens. |
| **TC-AST-05** | Halving Banner Dismiss & Deep-Link | Tap **Learn more →** -> **View Updated Staking APYs**; tap `X` on banner | Modal opens with Halving dial graphic and jumps directly to **Staking** tab; `X` dismisses banner cleanly. |
| **TC-AST-06** | Manage Tokens & Toggle Visibility | Open Sliders icon -> toggle off `MYTH` -> close -> inspect Hero balance | Total USD balance immediately recalculates excluding disabled token; persists across reload. |
| **TC-AST-07** | Add Custom ERC-20 Token | `+` -> pick `Base` -> test invalid contract `"0x123"` vs valid `0x` + 40 hex + `"WBTC"` | Save button stays disabled until valid 42-char `0x` address and non-empty symbol; adds token and renders in Assets list. |

---

## 3. Send, Cross-Chain XCM & Receive QR (`TC-SND-*`, `TC-RCV-*`)

| ID | Scenario & Steps | Boundary / Edge-Case Inputs | Expected Result |
|---|---|---|---|
| **TC-SND-01** | Watch-Only Guard on Send | Switch to Watch-Only wallet -> open **Send** | Primary button remains disabled displaying **`Watch-only wallet cannot sign`**. |
| **TC-SND-02** | Recipient Validation (SS58, EVM, `w3n:`) | Enter `"invalid"`, `"w3n:ab"`, `"w3n:alice"`, valid Kusama/Polkadot SS58, valid `0x` EVM | Rejects malformed addresses (`Invalid Kusama / Polkadot SS58 address`, `Invalid w3n name`); accepts `w3n:alice` and valid chain addresses. |
| **TC-SND-03** | Amount Boundary & Insufficient Balance | Enter `0`, negative `"-5"`, or amount exceeding transferable (e.g. `1 KSM` when `0` transferable) | Negative/`0` disables CTA (`Enter amount`); excess shows **`Insufficient transferable balance`**. |
| **TC-SND-04** | Existential Deposit (ED) Warning | Select `DOT` (`0.01`) -> send `0.005 DOT` (remaining `< 1.0 DOT` ED) | Shows amber warning banner explaining remaining balance falls below Existential Deposit. |
| **TC-SND-05** | Cross-Chain XCM Transfer & Status Locks | Select `DOT` (`Polkadot`) -> open Destination Picker | `PAUSED` / `SHUTTING DOWN` targets (`Amplitude`, `Karura`, `Interlay`) disabled; selecting `Polkadot Asset Hub` updates CTA to **`XCM Transfer DOT`**, logs `XCM` extrinsic, and credits self-transfer destination balance. |
| **TC-SND-06** | Single-Rail Watch-Only Send Safety | Open Send on SS58-only watch wallet (`Ethereum` token) | **Your wallets** shows `"No address for this network"` (disabled) and scan icon never fills `"unavailable"`. |
| **TC-RCV-01** | Dynamic SS58 Prefix Encoding & QR | Open **Receive** for `KSM` (`prefix 2`), `DOT` (`prefix 0`), `HDX` (`prefix 63`), `ETH` (`0x`) | Generates distinct QR image and SS58-encoded address per selected chain; shows `(PAUSED)` / `(SHUTTING DOWN)` suffixes cleanly. |
| **TC-RCV-02** | Single-Rail Watch-Only Receive Guard | Open **Receive** for EVM token on SS58-only watch wallet | Shows `QR unavailable`, disables **Copy Address** and **Share QR code** so placeholder text is never copied. |

---

## 4. Swap, Utilities, Charts & History (`TC-UTL-*`)

| ID | Scenario & Steps | Boundary / Edge-Case Inputs | Expected Result |
|---|---|---|---|
| **TC-UTL-01** | Cross-Chain Swap & Locked Balance Respect | Open **Swap** -> select locked `HDX` (`Max: 0 HDX`) vs `MYTH` (`Max: 182.69099 MYTH`) -> reverse pair -> swap `10 MYTH -> DOT` | Prevents swapping locked balances or `0` amounts; swaps `MYTH` into `DOT`, updates portfolio, and logs `Swap` extrinsic; blocked on Watch-only wallets. |
| **TC-UTL-02** | Buy/Sell Fiat On-Ramp | Open **Buy/Sell** -> choose `DOT`, `$50`, `MoonPay` -> **Buy DOT via MoonPay** | Credits `DOT` balance and adds incoming `Fiat On-Ramp` history entry. |
| **TC-UTL-03** | Gift Voucher Creation & Guard | Open **Gift** -> test amount `> available` vs valid `5 MYTH` -> **Wrap Gift Voucher** | Deducts `MYTH`, generates `novawallet.app/gift#...` link, logs `Nova Gift Voucher`; disabled on Watch-only wallets. |
| **TC-UTL-04** | Debit Card Controls | Open **Manage Debit Card** -> toggle **Freeze Card** / **Unfreeze Card** -> **Top Up Card** | Updates badge (`ACTIVE` ↔ `FROZEN`), dims card preview, shows toast feedback. |
| **TC-UTL-05** | Token Detail Charts & Zero-Price Guard | Open `KSM`, `WUD` (micro-cap), and `DED` (`$0.00`) -> cycle `1D` `7D` `30D` `1Y` `All` -> tap Tx row | All SVG `<path d="...">` attributes remain valid (zero `NaN`); micro-cap ticks format cleanly; zero-price ticks show `$0`; Tx Detail modal shows counterparty & hash copy. |

---

## 5. Vote, Browser, Staking, Settings & Multi-Wallet Persistence (`TC-ECO-*`)

| ID | Scenario & Steps | Boundary / Edge-Case Inputs | Expected Result |
|---|---|---|---|
| **TC-ECO-01** | OpenGov Network Switch, Filter & Vote Persistence | Switch `Bifrost Kusama` -> `Polkadot OpenGov`; filter `#1389` / `DECIDING`; cast **Aye** vote; reload page | Counter badge dynamically updates during search/status filtering; watch-only wallets show read-only notice & disable Aye/Nay/Abstain; cast votes persist across page reload. |
| **TC-ECO-02** | Crowdloans Toggle | Switch to **Crowdloans** tab and toggle Polkadot ↔ Kusama | Displays network balance and empty state cleanly. |
| **TC-ECO-03** | dApp Browser Filtering, Search & Connect | Click **Governance** chip (`SubSquare OpenGov`, `Polkassembly`); search URL `"snowbridge"`; search `"nonexistent"` -> **Reset search & filters**; click dApp -> **Authorize** | Category filter displays all matching dApps including Governance-only apps; single-rail watch wallets display `"Not linked"` cleanly; authorize fires connection toast. |
| **TC-ECO-04** | Staking Min-Stake Enforcement & Bonding | Open `Polkadot` staking -> enter `0.5 DOT` (`< 1 DOT min`) -> buy `DOT` or pick `Mythos` (`10 MYTH min`) -> bond `20 MYTH` -> reload | Below-min shows `"Minimum 1 DOT"` + amber warning; bonding updates `Your stake`, sets status `ACTIVE`, increases locked `MYTH`, logs `Stake` tx, and persists across reload; blocked on Watch-only wallets. |
| **TC-ECO-05** | Settings & 4-Digit Security PIN Lock | Cycle Currency (`USD -> EUR -> GBP`), inspect Networks (`32`), inspect **Backup** (secret vs Watch-only notice), set PIN `1379`, reload page, enter `0000`, enter `1379` | Reload blocks workspace behind **Unlock NovaWallet**; wrong PIN shows `"Incorrect PIN code"` and resets dots; correct PIN unlocks; biometric icon unlocks when enabled. |
| **TC-ECO-06** | Wallet Switcher, Deletion & Full Hub Cancel | Open Wallets -> switch active profile -> delete extra wallet -> **Open Full Nova Setup Hub** -> click `X` close | Switching updates all SS58/EVM addresses across Assets, Receive, Browser, and Desktop Inspector; deleting leaves remaining active wallet intact; `X` returns safely without losing state. |

---

## 6. Responsive Viewport & Console Health (`TC-RWD-*`)

| ID | Viewport | Checks | Pass Criteria |
|---|---|---|---|
| **TC-RWD-01** | Mobile (`390×844`) | All 5 tabs + bottom nav + sheets | Zero horizontal overflow (`scrollWidth <= innerWidth`), fixed 5-tab bottom bar visible (`Assets`, `Vote`, `Browser`, `Staking`, `Settings`), desktop sidebars hidden. |
| **TC-RWD-02** | Desktop (`1440×900`) | Onboarding Showcase & 3-Column Workspace | Split onboarding showcase with `Explore Demo Wallet →` visible; main app renders left nav rail, center workspace, and right inspector (`Multi-Chain Accounts`, `Quick Actions`, `Recent Extrinsics`) with zero mobile bottom bar. |
| **TC-RWD-03** | Both Viewports | Browser console & uncaught error listeners | Zero uncaught `pageerror` exceptions and zero React/runtime `console.error` messages across full run. |
