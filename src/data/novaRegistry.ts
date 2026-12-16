export type ChainType = 'substrate' | 'evm';
export type NetworkStatus = 'active' | 'paused' | 'shutting_down';

export interface NovaNetwork {
  id: string;
  name: string;
  shortName: string;
  type: ChainType;
  ss58Prefix: number;
  nativeSymbol: string;
  decimals: number;
  existentialDeposit: number;
  estimatedFee: number;
  status: NetworkStatus;
  relay: 'kusama' | 'polkadot' | 'evm' | 'standalone';
  openGovSupported?: boolean;
  openGovLabel?: string;
  xcmDestinations?: string[];
  badgeColor: string;
}

export interface TokenHolding {
  networkId: string;
  variantLabel?: string;
  balance: number;
  locked: number;
}

export interface NovaToken {
  symbol: string;
  name: string;
  priceUsd: number;
  change24h: number;
  enabled: boolean;
  isDefaultGroup: boolean;
  holdings: TokenHolding[];
  chartSeries?: Record<'1D' | '7D' | '30D' | '1Y' | 'All', number[]>;
}

export interface ReferendumItem {
  id: number;
  networkId: string;
  title: string;
  track: string;
  status: 'EXECUTED' | 'DECIDING' | 'CONFIRMING' | 'REJECTED';
  ayePercent: number;
  nayPercent: number;
  summary: string;
  userVote?: 'Aye' | 'Nay' | 'Abstain';
}

export interface StakingOption {
  id: string;
  networkId: string;
  name: string;
  symbol: string;
  apyLabel: string;
  apyValue: number;
  minStake: number;
  yourStake: number;
  totalRewards: number;
  rewardsUsd: number;
  status: 'ACTIVE' | 'INACTIVE';
  notice?: string;
}

export interface DAppItem {
  id: string;
  name: string;
  subtitle: string;
  categories: ('Staking' | 'DEX' | 'Bridge' | 'Governance')[];
  url: string;
  popular?: boolean;
  iconKey: string;
}

export interface HistoryTx {
  id: string;
  dateGroup: string;
  type: 'Transfer' | 'XCM' | 'Stake' | 'Swap' | 'Vote';
  symbol: string;
  networkId: string;
  counterparty: string;
  amount: number;
  usdValue: number;
  time: string;
  direction: 'out' | 'in' | 'self';
  extrinsicHash: string;
}

export const NOVA_NETWORKS: NovaNetwork[] = [
  {
    id: 'kusama',
    name: 'Kusama',
    shortName: 'KUSAMA',
    type: 'substrate',
    ss58Prefix: 2,
    nativeSymbol: 'KSM',
    decimals: 12,
    existentialDeposit: 0.0000333,
    estimatedFee: 0.00012,
    status: 'active',
    relay: 'kusama',
    openGovSupported: true,
    openGovLabel: 'Kusama OpenGov',
    xcmDestinations: ['kusama-asset-hub', 'bifrost-kusama', 'basilisk', 'encointer'],
    badgeColor: '#111115',
  },
  {
    id: 'polkadot',
    name: 'Polkadot',
    shortName: 'POLKADOT',
    type: 'substrate',
    ss58Prefix: 0,
    nativeSymbol: 'DOT',
    decimals: 10,
    existentialDeposit: 1.0,
    estimatedFee: 0.00089,
    status: 'active',
    relay: 'polkadot',
    openGovSupported: true,
    openGovLabel: 'Polkadot OpenGov',
    xcmDestinations: [
      'hydration',
      'polkadot-asset-hub',
      'polkadot-bridge-hub',
      'polkadot-collectives',
      'polkadot-coretime',
      'polkadot-people',
      'astar',
      'bifrost-polkadot',
    ],
    badgeColor: '#111115',
  },
  {
    id: 'hydration',
    name: 'Hydration',
    shortName: 'HYDRATION',
    type: 'substrate',
    ss58Prefix: 63,
    nativeSymbol: 'HDX',
    decimals: 12,
    existentialDeposit: 1.0,
    estimatedFee: 0.04,
    status: 'active',
    relay: 'polkadot',
    openGovSupported: true,
    openGovLabel: 'Hydration OpenGov',
    xcmDestinations: ['polkadot', 'polkadot-asset-hub', 'mythos'],
    badgeColor: '#E12D6C',
  },
  {
    id: 'bifrost-kusama',
    name: 'Bifrost Kusama',
    shortName: 'BIFROST KUSAMA',
    type: 'substrate',
    ss58Prefix: 6,
    nativeSymbol: 'BNC',
    decimals: 12,
    existentialDeposit: 0.01,
    estimatedFee: 0.002,
    status: 'active',
    relay: 'kusama',
    openGovSupported: true,
    openGovLabel: 'Bifrost Kusama OpenGov',
    xcmDestinations: ['kusama', 'kusama-asset-hub', 'basilisk'],
    badgeColor: '#3B82F6',
  },
  {
    id: 'bifrost-polkadot',
    name: 'Bifrost Polkadot',
    shortName: 'BIFROST POLKADOT',
    type: 'substrate',
    ss58Prefix: 6,
    nativeSymbol: 'BNC',
    decimals: 12,
    existentialDeposit: 0.01,
    estimatedFee: 0.002,
    status: 'active',
    relay: 'polkadot',
    openGovSupported: true,
    openGovLabel: 'Bifrost Polkadot OpenGov',
    xcmDestinations: ['polkadot', 'hydration'],
    badgeColor: '#3B82F6',
  },
  {
    id: 'mythos',
    name: 'Mythos',
    shortName: 'MYTHOS',
    type: 'evm',
    ss58Prefix: 42,
    nativeSymbol: 'MYTH',
    decimals: 18,
    existentialDeposit: 0,
    estimatedFee: 0.01,
    status: 'active',
    relay: 'polkadot',
    xcmDestinations: ['hydration', 'polkadot-asset-hub'],
    badgeColor: '#E11D48',
  },
  {
    id: 'ethereum',
    name: 'Ethereum',
    shortName: 'ETHEREUM',
    type: 'evm',
    ss58Prefix: 0,
    nativeSymbol: 'ETH',
    decimals: 18,
    existentialDeposit: 0,
    estimatedFee: 0.00045,
    status: 'active',
    relay: 'evm',
    xcmDestinations: ['polkadot-bridge-hub', 'hydration'],
    badgeColor: '#1E293B',
  },
  {
    id: 'kusama-asset-hub',
    name: 'Kusama Asset Hub',
    shortName: 'KUSAMA ASSET HUB',
    type: 'substrate',
    ss58Prefix: 2,
    nativeSymbol: 'KSM',
    decimals: 12,
    existentialDeposit: 0.0000333,
    estimatedFee: 0.00008,
    status: 'active',
    relay: 'kusama',
    xcmDestinations: ['kusama', 'bifrost-kusama', 'basilisk'],
    badgeColor: '#18181B',
  },
  {
    id: 'polkadot-asset-hub',
    name: 'Polkadot Asset Hub',
    shortName: 'POLKADOT ASSET HUB',
    type: 'substrate',
    ss58Prefix: 0,
    nativeSymbol: 'DOT',
    decimals: 10,
    existentialDeposit: 0.01,
    estimatedFee: 0.0005,
    status: 'active',
    relay: 'polkadot',
    xcmDestinations: ['polkadot', 'hydration', 'astar'],
    badgeColor: '#E6007A',
  },
  {
    id: 'polkadot-bridge-hub',
    name: 'Polkadot Bridge Hub',
    shortName: 'POLKADOT BRIDGE HUB',
    type: 'substrate',
    ss58Prefix: 0,
    nativeSymbol: 'DOT',
    decimals: 10,
    existentialDeposit: 0.01,
    estimatedFee: 0.0005,
    status: 'active',
    relay: 'polkadot',
    badgeColor: '#E6007A',
  },
  {
    id: 'polkadot-collectives',
    name: 'Polkadot Collectives',
    shortName: 'POLKADOT COLLECTIVES',
    type: 'substrate',
    ss58Prefix: 0,
    nativeSymbol: 'DOT',
    decimals: 10,
    existentialDeposit: 0.01,
    estimatedFee: 0.0005,
    status: 'active',
    relay: 'polkadot',
    badgeColor: '#E6007A',
  },
  {
    id: 'polkadot-coretime',
    name: 'Polkadot Coretime',
    shortName: 'POLKADOT CORETIME',
    type: 'substrate',
    ss58Prefix: 0,
    nativeSymbol: 'DOT',
    decimals: 10,
    existentialDeposit: 0.01,
    estimatedFee: 0.0005,
    status: 'active',
    relay: 'polkadot',
    badgeColor: '#E6007A',
  },
  {
    id: 'polkadot-people',
    name: 'Polkadot People',
    shortName: 'POLKADOT PEOPLE',
    type: 'substrate',
    ss58Prefix: 0,
    nativeSymbol: 'DOT',
    decimals: 10,
    existentialDeposit: 0.01,
    estimatedFee: 0.0005,
    status: 'active',
    relay: 'polkadot',
    badgeColor: '#E6007A',
  },
  {
    id: 'astar',
    name: 'Astar',
    shortName: 'ASTAR',
    type: 'substrate',
    ss58Prefix: 5,
    nativeSymbol: 'ASTR',
    decimals: 18,
    existentialDeposit: 0.001,
    estimatedFee: 0.004,
    status: 'active',
    relay: 'polkadot',
    badgeColor: '#0EA5E9',
  },
  {
    id: 'basilisk',
    name: 'Basilisk',
    shortName: 'BASILISK',
    type: 'substrate',
    ss58Prefix: 10041,
    nativeSymbol: 'BSX',
    decimals: 12,
    existentialDeposit: 1,
    estimatedFee: 0.1,
    status: 'active',
    relay: 'kusama',
    badgeColor: '#65A30D',
  },
  {
    id: 'encointer',
    name: 'Encointer',
    shortName: 'ENCOINTER',
    type: 'substrate',
    ss58Prefix: 2,
    nativeSymbol: 'KSM',
    decimals: 12,
    existentialDeposit: 0.0000333,
    estimatedFee: 0.0001,
    status: 'active',
    relay: 'kusama',
    badgeColor: '#2563EB',
  },
  {
    id: 'amplitude',
    name: 'Amplitude',
    shortName: 'AMPLITUDE',
    type: 'substrate',
    ss58Prefix: 57,
    nativeSymbol: 'AMPE',
    decimals: 12,
    existentialDeposit: 0.01,
    estimatedFee: 0.01,
    status: 'paused',
    relay: 'kusama',
    badgeColor: '#10B981',
  },
  {
    id: 'interlay',
    name: 'Interlay',
    shortName: 'INTERLAY',
    type: 'substrate',
    ss58Prefix: 2032,
    nativeSymbol: 'INTR',
    decimals: 10,
    existentialDeposit: 0.01,
    estimatedFee: 0.005,
    status: 'paused',
    relay: 'polkadot',
    badgeColor: '#18181B',
  },
  {
    id: 'karura',
    name: 'Karura',
    shortName: 'KARURA',
    type: 'substrate',
    ss58Prefix: 8,
    nativeSymbol: 'KAR',
    decimals: 12,
    existentialDeposit: 0.01,
    estimatedFee: 0.003,
    status: 'shutting_down',
    relay: 'kusama',
    badgeColor: '#EF4444',
  },
  {
    id: 'kintsugi',
    name: 'Kintsugi',
    shortName: 'KINTSUGI',
    type: 'substrate',
    ss58Prefix: 2092,
    nativeSymbol: 'KINT',
    decimals: 12,
    existentialDeposit: 0.001,
    estimatedFee: 0.002,
    status: 'paused',
    relay: 'kusama',
    badgeColor: '#1E293B',
  },
  {
    id: 'acala',
    name: 'Acala',
    shortName: 'ACALA',
    type: 'substrate',
    ss58Prefix: 10,
    nativeSymbol: 'ACA',
    decimals: 12,
    existentialDeposit: 0.1,
    estimatedFee: 0.01,
    status: 'shutting_down',
    relay: 'polkadot',
    badgeColor: '#EF4444',
  },
  {
    id: 'moonbeam',
    name: 'Moonbeam',
    shortName: 'MOONBEAM',
    type: 'evm',
    ss58Prefix: 1284,
    nativeSymbol: 'GLMR',
    decimals: 18,
    existentialDeposit: 0,
    estimatedFee: 0.002,
    status: 'paused',
    relay: 'polkadot',
    badgeColor: '#53CBC9',
  },
  {
    id: 'moonriver',
    name: 'Moonriver',
    shortName: 'MOONRIVER',
    type: 'evm',
    ss58Prefix: 1285,
    nativeSymbol: 'MOVR',
    decimals: 18,
    existentialDeposit: 0,
    estimatedFee: 0.0005,
    status: 'paused',
    relay: 'kusama',
    badgeColor: '#0D9488',
  },
  {
    id: 'base',
    name: 'Base',
    shortName: 'BASE',
    type: 'evm',
    ss58Prefix: 8453,
    nativeSymbol: 'ETH',
    decimals: 18,
    existentialDeposit: 0,
    estimatedFee: 0.00004,
    status: 'active',
    relay: 'evm',
    badgeColor: '#0052FF',
  },
  {
    id: 'zksync',
    name: 'ZKsync Era',
    shortName: 'ZKSYNC ERA',
    type: 'evm',
    ss58Prefix: 324,
    nativeSymbol: 'ETH',
    decimals: 18,
    existentialDeposit: 0,
    estimatedFee: 0.00006,
    status: 'active',
    relay: 'evm',
    badgeColor: '#2563EB',
  },
  {
    id: 'aleph-zero-evm',
    name: 'Aleph Zero EVM',
    shortName: 'ALEPH ZERO EVM',
    type: 'evm',
    ss58Prefix: 41455,
    nativeSymbol: 'AZERO',
    decimals: 18,
    existentialDeposit: 0,
    estimatedFee: 0.001,
    status: 'paused',
    relay: 'standalone',
    badgeColor: '#10B981',
  },
  {
    id: 'crab',
    name: 'Crab',
    shortName: 'CRAB',
    type: 'evm',
    ss58Prefix: 44,
    nativeSymbol: 'CRAB',
    decimals: 18,
    existentialDeposit: 0,
    estimatedFee: 0.01,
    status: 'paused',
    relay: 'kusama',
    badgeColor: '#7C3AED',
  },
  {
    id: 'darwinia',
    name: 'Darwinia',
    shortName: 'DARWINIA',
    type: 'evm',
    ss58Prefix: 46,
    nativeSymbol: 'RING',
    decimals: 18,
    existentialDeposit: 0,
    estimatedFee: 0.01,
    status: 'active',
    relay: 'polkadot',
    badgeColor: '#EC4899',
  },
  {
    id: 'energy-web',
    name: 'Energy Web Chain',
    shortName: 'ENERGY WEB',
    type: 'evm',
    ss58Prefix: 246,
    nativeSymbol: 'EWT',
    decimals: 18,
    existentialDeposit: 0,
    estimatedFee: 0.001,
    status: 'active',
    relay: 'standalone',
    badgeColor: '#8B5CF6',
  },
  {
    id: 'exosama',
    name: 'Exosama',
    shortName: 'EXOSAMA',
    type: 'evm',
    ss58Prefix: 2109,
    nativeSymbol: 'SAMA',
    decimals: 18,
    existentialDeposit: 0,
    estimatedFee: 0.001,
    status: 'paused',
    relay: 'standalone',
    badgeColor: '#18181B',
  },
  {
    id: 'laos',
    name: 'Laos',
    shortName: 'LAOS',
    type: 'evm',
    ss58Prefix: 6283,
    nativeSymbol: 'LAOS',
    decimals: 18,
    existentialDeposit: 0,
    estimatedFee: 0.001,
    status: 'paused',
    relay: 'polkadot',
    badgeColor: '#F59E0B',
  },
  {
    id: 'manta-pacific',
    name: 'Manta Pacific',
    shortName: 'MANTA PACIFIC',
    type: 'evm',
    ss58Prefix: 169,
    nativeSymbol: 'ETH',
    decimals: 18,
    existentialDeposit: 0,
    estimatedFee: 0.00005,
    status: 'active',
    relay: 'evm',
    badgeColor: '#06B6D4',
  },
];

export const INITIAL_TOKENS: NovaToken[] = [
  {
    symbol: 'HDX',
    name: 'Hydration',
    priceUsd: 0.00598,
    change24h: 0.0,
    enabled: true,
    isDefaultGroup: true,
    holdings: [
      { networkId: 'hydration', balance: 1000, locked: 1000 },
    ],
    chartSeries: {
      '1D': [0.00591, 0.00595, 0.00594, 0.00597, 0.00598, 0.00598],
      '7D': [0.00572, 0.00580, 0.00588, 0.00592, 0.00596, 0.00598],
      '30D': [0.00520, 0.00545, 0.00560, 0.00575, 0.00590, 0.00598],
      '1Y': [0.00410, 0.00490, 0.00530, 0.00560, 0.00585, 0.00598],
      'All': [0.00380, 0.00450, 0.00510, 0.00570, 0.00590, 0.00598],
    },
  },
  {
    symbol: 'MYTH',
    name: 'Mythos',
    priceUsd: 0.000799,
    change24h: 0.83,
    enabled: true,
    isDefaultGroup: true,
    holdings: [
      { networkId: 'mythos', balance: 182.04, locked: 0 },
      { networkId: 'ethereum', balance: 0.62, locked: 0 },
      { networkId: 'hydration', balance: 0.03099, locked: 0 },
      { networkId: 'polkadot', variantLabel: 'MYTH', balance: 0, locked: 0 },
      { networkId: 'polkadot', variantLabel: 'MYTH-Snowbridge', balance: 0, locked: 0 },
    ],
  },
  {
    symbol: 'KSM',
    name: 'Kusama',
    priceUsd: 2.06,
    change24h: 1.4,
    enabled: true,
    isDefaultGroup: true,
    holdings: [
      { networkId: 'kusama', balance: 0.00669, locked: 0.00669 },
      { networkId: 'polkadot', balance: 0, locked: 0 },
      { networkId: 'amplitude', balance: 0, locked: 0 },
      { networkId: 'basilisk', balance: 0, locked: 0 },
      { networkId: 'bifrost-kusama', balance: 0, locked: 0 },
      { networkId: 'encointer', balance: 0, locked: 0 },
      { networkId: 'hydration', balance: 0, locked: 0 },
      { networkId: 'interlay', balance: 0, locked: 0 },
      { networkId: 'karura', balance: 0, locked: 0 },
      { networkId: 'kintsugi', balance: 0, locked: 0 },
    ],
    chartSeries: {
      '1D': [
        2.035, 2.025, 2.038, 2.042, 2.029, 2.008, 2.021, 2.045, 2.068, 2.072,
        2.055, 2.062, 2.041, 2.034, 2.049, 2.052, 2.039, 2.063, 2.058, 2.066,
        2.048, 2.036, 2.044, 2.051, 2.060,
      ],
      '7D': [1.92, 1.95, 1.98, 2.01, 1.99, 2.03, 2.05, 2.06],
      '30D': [1.74, 1.81, 1.89, 1.85, 1.94, 2.01, 2.06],
      '1Y': [1.45, 1.62, 1.88, 2.25, 2.12, 1.95, 2.06],
      'All': [1.15, 1.55, 2.40, 1.80, 1.95, 2.06],
    },
  },
  {
    symbol: 'DOT',
    name: 'Polkadot',
    priceUsd: 0.555,
    change24h: 3.05,
    enabled: true,
    isDefaultGroup: true,
    holdings: [
      { networkId: 'polkadot', balance: 0.01, locked: 0 },
      { networkId: 'hydration', balance: 0, locked: 0 },
      { networkId: 'polkadot-asset-hub', balance: 0, locked: 0 },
    ],
  },
  {
    symbol: 'ETH',
    name: 'Ethereum',
    priceUsd: 1478.67,
    change24h: 1.38,
    enabled: true,
    isDefaultGroup: true,
    holdings: [
      { networkId: 'hydration', variantLabel: 'ETH-Snowbridge', balance: 0.000000008, locked: 0 },
      { networkId: 'ethereum', balance: 0, locked: 0 },
      { networkId: 'base', balance: 0, locked: 0 },
    ],
  },
  {
    symbol: 'WUD',
    name: 'Gavun Wud',
    priceUsd: 0.000000363,
    change24h: 0.0,
    enabled: true,
    isDefaultGroup: true,
    holdings: [
      { networkId: 'polkadot-asset-hub', balance: 1, locked: 0 },
    ],
  },
  {
    symbol: 'DED',
    name: 'DOT is DED',
    priceUsd: 0.0,
    change24h: 0.0,
    enabled: true,
    isDefaultGroup: false,
    holdings: [
      { networkId: 'polkadot-asset-hub', balance: 1270000, locked: 0 },
    ],
  },
  {
    symbol: 'vBNC',
    name: 'Voucher BNC',
    priceUsd: 0.0,
    change24h: 0.0,
    enabled: true,
    isDefaultGroup: false,
    holdings: [
      { networkId: 'bifrost-kusama', balance: 925094.67, locked: 0 },
    ],
  },
  {
    symbol: 'USDC',
    name: 'USD Coin',
    priceUsd: 0.999,
    change24h: -0.02,
    enabled: true,
    isDefaultGroup: true,
    holdings: [
      { networkId: 'hydration', balance: 0, locked: 0 },
      { networkId: 'polkadot-asset-hub', balance: 0, locked: 0 },
      { networkId: 'ethereum', balance: 0, locked: 0 },
    ],
  },
  {
    symbol: 'USDT',
    name: 'Tether USD',
    priceUsd: 0.999,
    change24h: -0.02,
    enabled: true,
    isDefaultGroup: true,
    holdings: [
      { networkId: 'hydration', balance: 0, locked: 0 },
      { networkId: 'polkadot-asset-hub', balance: 0, locked: 0 },
      { networkId: 'kusama-asset-hub', balance: 0, locked: 0 },
    ],
  },
  {
    symbol: 'dotUSD',
    name: 'Polkadot USD',
    priceUsd: 0.0,
    change24h: 0.0,
    enabled: true,
    isDefaultGroup: true,
    holdings: [
      { networkId: 'polkadot-asset-hub', balance: 0, locked: 0 },
      { networkId: 'hydration', balance: 0, locked: 0 },
    ],
  },
  {
    symbol: 'HOLLAR',
    name: 'Hollar',
    priceUsd: 0.997,
    change24h: 0.0,
    enabled: true,
    isDefaultGroup: true,
    holdings: [
      { networkId: 'hydration', balance: 0, locked: 0 },
      { networkId: 'polkadot-asset-hub', balance: 0, locked: 0 },
    ],
  },
  {
    symbol: 'tBTC',
    name: 'Threshold BTC',
    priceUsd: 47950,
    change24h: 0.81,
    enabled: true,
    isDefaultGroup: true,
    holdings: [
      { networkId: 'hydration', balance: 0, locked: 0 },
    ],
  },
  {
    symbol: 'SOL-Wormhole',
    name: 'Solana Wormhole',
    priceUsd: 57.84,
    change24h: 0.69,
    enabled: true,
    isDefaultGroup: true,
    holdings: [
      { networkId: 'hydration', balance: 0, locked: 0 },
      { networkId: 'moonbeam', balance: 0, locked: 0 },
    ],
  },
  {
    symbol: 'ACA',
    name: 'Acala',
    priceUsd: 0.0000206,
    change24h: 0.0,
    enabled: true,
    isDefaultGroup: false,
    holdings: [
      { networkId: 'acala', balance: 0, locked: 0 },
    ],
  },
  {
    symbol: 'aDOT',
    name: 'Acala DOT',
    priceUsd: 0.0,
    change24h: 0.0,
    enabled: true,
    isDefaultGroup: false,
    holdings: [
      { networkId: 'hydration', balance: 0, locked: 0 },
    ],
  },
];

export const INITIAL_REFERENDA: ReferendumItem[] = [
  {
    id: 153,
    networkId: 'bifrost-kusama',
    title: 'Referendum #153',
    track: 'Small Tipper',
    status: 'EXECUTED',
    ayePercent: 98.4,
    nayPercent: 1.6,
    summary: 'Runtime upgrade & XCM channel fee calibration on Bifrost Kusama.',
  },
  {
    id: 152,
    networkId: 'bifrost-kusama',
    title: 'Referendum #152',
    track: 'General Admin',
    status: 'EXECUTED',
    ayePercent: 94.2,
    nayPercent: 5.8,
    summary: 'Update vKSM liquidity incentives and collator reward parameters.',
  },
  {
    id: 151,
    networkId: 'bifrost-kusama',
    title: 'Referendum #151',
    track: 'Treasurer',
    status: 'EXECUTED',
    ayePercent: 91.0,
    nayPercent: 9.0,
    summary: 'Allocate Kusama treasury tranche for cross-chain bridge monitoring.',
  },
  {
    id: 150,
    networkId: 'bifrost-kusama',
    title: 'Referendum #150',
    track: 'Whitelisted Caller',
    status: 'EXECUTED',
    ayePercent: 99.1,
    nayPercent: 0.9,
    summary: 'Authorize HRMP channel open between Bifrost Kusama and Asset Hub.',
  },
  {
    id: 492,
    networkId: 'kusama',
    title: 'Kusama Runtime v1.4.2 & Coretime Scaling',
    track: 'Whitelisted Caller',
    status: 'DECIDING',
    ayePercent: 86.5,
    nayPercent: 13.5,
    summary: 'Upgrade Kusama Relay Chain runtime to optimize async backing and agile coretime allocation.',
  },
  {
    id: 491,
    networkId: 'kusama',
    title: 'Kusama Ecosystem OpenGov Tooling Maintenance',
    track: 'Medium Spender',
    status: 'EXECUTED',
    ayePercent: 78.2,
    nayPercent: 21.8,
    summary: 'Quarterly maintenance grant for Kusama governance indexers and public RPC endpoints.',
  },
  {
    id: 1388,
    networkId: 'polkadot',
    title: 'Polkadot First Halving Issuance Schedule',
    track: 'Root',
    status: 'EXECUTED',
    ayePercent: 93.7,
    nayPercent: 6.3,
    summary: 'Reduce annual DOT issuance by ~53% and align validator staking reward curves.',
  },
  {
    id: 1389,
    networkId: 'polkadot',
    title: 'Snowbridge V2 Ethereum Asset Hub Routing',
    track: 'Big Spender',
    status: 'DECIDING',
    ayePercent: 81.4,
    nayPercent: 18.6,
    summary: 'Expand trustless Snowbridge liquidity routing across Polkadot Asset Hub and Hydration.',
  },
  {
    id: 88,
    networkId: 'hydration',
    title: 'Omnipool KSM / DOT Dynamic Fee Adjustment',
    track: 'General Admin',
    status: 'DECIDING',
    ayePercent: 89.2,
    nayPercent: 10.8,
    summary: 'Adjust dynamic swap fees inside Hydration Omnipool for cross-chain stables.',
  },
];

export const INITIAL_STAKING_OPTIONS: StakingOption[] = [
  {
    id: 'stake-mythos',
    networkId: 'mythos',
    name: 'Mythos',
    symbol: 'MYTH',
    apyLabel: '162.66%',
    apyValue: 162.66,
    minStake: 10,
    yourStake: 0,
    totalRewards: 142914.32,
    rewardsUsd: 114.23,
    status: 'INACTIVE',
    notice: 'We are going to take Nova\'s validators offline.',
  },
  {
    id: 'stake-polkadot',
    networkId: 'polkadot',
    name: 'Polkadot',
    symbol: 'DOT',
    apyLabel: '2.92%',
    apyValue: 2.92,
    minStake: 1,
    yourStake: 0,
    totalRewards: 0,
    rewardsUsd: 0,
    status: 'INACTIVE',
  },
  {
    id: 'stake-kusama',
    networkId: 'kusama',
    name: 'Kusama',
    symbol: 'KSM',
    apyLabel: '13.72%',
    apyValue: 13.72,
    minStake: 0.001,
    yourStake: 0,
    totalRewards: 0,
    rewardsUsd: 0,
    status: 'INACTIVE',
  },
  {
    id: 'stake-azero',
    networkId: 'aleph-zero-evm',
    name: 'Aleph Zero',
    symbol: 'AZERO',
    apyLabel: '32.90%',
    apyValue: 32.9,
    minStake: 10,
    yourStake: 0,
    totalRewards: 0,
    rewardsUsd: 0,
    status: 'INACTIVE',
  },
  {
    id: 'stake-avail',
    networkId: 'polkadot-asset-hub',
    name: 'Avail',
    symbol: 'AVAIL',
    apyLabel: '14.68%',
    apyValue: 14.68,
    minStake: 100,
    yourStake: 0,
    totalRewards: 0,
    rewardsUsd: 0,
    status: 'INACTIVE',
  },
  {
    id: 'stake-bittensor',
    networkId: 'polkadot',
    name: 'Bittensor',
    symbol: 'TAO',
    apyLabel: 'up to 193.18%',
    apyValue: 193.18,
    minStake: 0.1,
    yourStake: 0,
    totalRewards: 0,
    rewardsUsd: 0,
    status: 'INACTIVE',
  },
];

export const INITIAL_DAPPS: DAppItem[] = [
  {
    id: 'hydration',
    name: 'Hydration',
    subtitle: 'Bridge, DEX, Staking',
    categories: ['Bridge', 'DEX', 'Staking'],
    url: 'https://app.hydration.net',
    popular: true,
    iconKey: 'hydration',
  },
  {
    id: 'bifrost',
    name: 'Bifrost App',
    subtitle: 'Staking',
    categories: ['Staking'],
    url: 'https://bifrost.app',
    popular: true,
    iconKey: 'bifrost',
  },
  {
    id: 'snowbridge',
    name: 'Snowbridge',
    subtitle: 'Bridge',
    categories: ['Bridge'],
    url: 'https://app.snowbridge.network',
    popular: true,
    iconKey: 'snowbridge',
  },
  {
    id: 'astar-portal',
    name: 'Astar Portal',
    subtitle: 'Staking',
    categories: ['Staking'],
    url: 'https://portal.astar.network',
    popular: false,
    iconKey: 'astar',
  },
  {
    id: 'subsquare',
    name: 'SubSquare OpenGov',
    subtitle: 'Governance',
    categories: ['Governance'],
    url: 'https://kusama.subsquare.io',
    popular: false,
    iconKey: 'kusama',
  },
  {
    id: 'polkassembly',
    name: 'Polkassembly',
    subtitle: 'Governance',
    categories: ['Governance'],
    url: 'https://kusama.polkassembly.io',
    popular: false,
    iconKey: 'polkadot',
  },
];

export const INITIAL_HISTORY: HistoryTx[] = [
  {
    id: 'tx-1',
    dateGroup: '31 OCTOBER',
    type: 'Transfer',
    symbol: 'KSM',
    networkId: 'kusama',
    counterparty: 'HgPVdiRyfv8q9e7z3bK...eVCjUhLYMCM',
    amount: 0,
    usdValue: 0,
    time: '20:28',
    direction: 'out',
    extrinsicHash: '0x82b4c9a1f02e7114a9e33d82',
  },
  {
    id: 'tx-2',
    dateGroup: '31 OCTOBER',
    type: 'Transfer',
    symbol: 'KSM',
    networkId: 'kusama',
    counterparty: 'HgPVdiRyfv8q9e7z3bK...eVCjUhLYMCM',
    amount: 6162.63,
    usdValue: 21988.89,
    time: '20:27',
    direction: 'out',
    extrinsicHash: '0x49c1a72de33b8921f02188c4',
  },
  {
    id: 'tx-3',
    dateGroup: '31 OCTOBER',
    type: 'Transfer',
    symbol: 'KSM',
    networkId: 'kusama',
    counterparty: 'HgPVdiRyfv8q9e7z3bK...eVCjUhLYMCM',
    amount: 0,
    usdValue: 0,
    time: '20:27',
    direction: 'out',
    extrinsicHash: '0x11f8930ba5219d14a097e211',
  },
];

export function formatTokenAmount(val: number): string {
  if (val === 0) return '0';
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(2)}M`;
  if (val >= 1_000) return val.toLocaleString('en-US', { maximumFractionDigits: 2 });
  if (val >= 1) return val.toLocaleString('en-US', { maximumFractionDigits: 4 });
  if (val >= 0.0001) return val.toFixed(5).replace(/0+$/, '').replace(/\.$/, '');
  return val.toFixed(9).replace(/0+$/, '').replace(/\.$/, '');
}

export function formatUsd(val: number): string {
  if (val === 0) return '$0';
  if (val >= 1000) return `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  if (val >= 0.01) return `$${val.toFixed(2)}`;
  if (val >= 0.0001) return `$${val.toFixed(4).replace(/0+$/, '').replace(/\.$/, '')}`;
  return `$${val.toFixed(7).replace(/0+$/, '').replace(/\.$/, '')}`;
}

export function formatPrice(val: number): string {
  if (val === 0) return '$0';
  if (val >= 100) return `$${val.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
  if (val >= 1) return `$${val.toFixed(2)}`;
  if (val >= 0.01) return `$${val.toFixed(3)}`;
  if (val >= 0.0001) return `$${val.toFixed(6).replace(/0+$/, '').replace(/\.$/, '')}`;
  return `$${val.toFixed(9).replace(/0+$/, '').replace(/\.$/, '')}`;
}
