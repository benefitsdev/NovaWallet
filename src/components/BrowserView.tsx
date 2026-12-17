import React, { useMemo, useState } from 'react';
import {
  Search,
  SlidersHorizontal,
  Database,
  DollarSign,
  ArrowLeftRight,
  Megaphone,
  ExternalLink,
  X,
} from 'lucide-react';
import browserHeroPlanet from '../assets/images/browser_hero_planet_1797205626452.jpg';
import { DAppItem, INITIAL_DAPPS } from '../data/novaRegistry';
import { NovaWalletProfile, formatAddressForChain, truncateAddress } from '../crypto/novaKeyring';
import { ChainTokenIcon, NovaAvatarBadge } from './ChainIcons';

interface BrowserViewProps {
  wallet: NovaWalletProfile;
  onOpenWalletSwitcher: () => void;
  onToast: (msg: string) => void;
}

const CATEGORIES: ('Staking' | 'DEX' | 'Bridge' | 'Governance')[] = [
  'Staking',
  'DEX',
  'Bridge',
  'Governance',
];

export const BrowserView: React.FC<BrowserViewProps> = ({
  wallet,
  onOpenWalletSwitcher,
  onToast,
}) => {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [selectedDApp, setSelectedDApp] = useState<DAppItem | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return INITIAL_DAPPS.filter((d) => {
      const matchCat =
        activeCategory === 'All' || d.categories.includes(activeCategory as never);
      const matchSearch =
        !q ||
        d.name.toLowerCase().includes(q) ||
        d.subtitle.toLowerCase().includes(q) ||
        d.url.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [search, activeCategory]);

  const popularDApps = filtered.filter((d) => d.popular);
  const stakingDApps = filtered.filter((d) => d.categories.includes('Staking'));

  const categoryIcon = (cat: string) => {
    if (cat === 'Staking') return <Database className="w-3.5 h-3.5 text-[#38BDF8]" />;
    if (cat === 'DEX') return <DollarSign className="w-3.5 h-3.5 text-emerald-400" />;
    if (cat === 'Bridge') return <ArrowLeftRight className="w-3.5 h-3.5 text-amber-400" />;
    return <Megaphone className="w-3.5 h-3.5 text-sky-400" />;
  };

  return (
    <div className="space-y-5 pb-6">
      {/* Header */}
      <div className="flex items-center justify-between pt-1">
        <h1 className="text-[28px] font-bold tracking-tight text-white">Browser</h1>
        <button onClick={onOpenWalletSwitcher}>
          <NovaAvatarBadge size={36} />
        </button>
      </div>

      {/* Search Bar */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or enter URL"
            className="w-full bg-white/[0.08] border border-white/[0.08] focus:border-[#1B76FF] rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none"
          />
        </div>
        <button
          onClick={() => setActiveCategory('All')}
          title="Reset filters"
          className="w-10 h-10 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] flex items-center justify-center text-slate-300"
        >
          <SlidersHorizontal className="w-4 h-4" />
        </button>
      </div>

      {/* Category Filter Buttons */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => {
          const active = activeCategory === cat;
          return (
            <button
              key={cat}
              onClick={() => setActiveCategory(active ? 'All' : cat)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[12px] font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                active
                  ? 'bg-[#1B76FF]/20 border-[#1B76FF]/50 text-white'
                  : 'bg-white/[0.07] border-white/[0.06] text-slate-200 hover:bg-white/[0.12]'
              }`}
            >
              {categoryIcon(cat)}
              <span>{cat}</span>
            </button>
          );
        })}
      </div>

      {/* Cosmic Welcome Banner */}
      <div className="relative rounded-2xl overflow-hidden border border-white/10 h-[108px] bg-[#0B0F26]">
        <img
          src={browserHeroPlanet}
          alt="Welcome to Browser"
          className="w-full h-full object-cover object-right opacity-90"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#090D24] via-[#090D24]/85 to-transparent p-4 flex flex-col justify-center">
          <h3 className="text-[15px] font-bold text-white">Welcome to Browser!</h3>
          <p className="text-[12px] text-slate-300 mt-1 max-w-[230px] leading-snug">
            Staking, DEX, Bridging &amp; Art with Your Polkadot &amp; EVM Accounts
          </p>
        </div>
      </div>

      {/* Popular Section */}
      {activeCategory === 'All' && !search.trim() && popularDApps.length > 0 && (
        <div className="space-y-2.5">
          <h2 className="text-[18px] font-bold text-white">Popular</h2>
          <div className="space-y-2">
            {popularDApps.map((app) => (
              <button
                key={app.id}
                onClick={() => setSelectedDApp(app)}
                className="w-full bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.06] rounded-2xl p-3 flex items-center justify-between text-left transition-colors"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-2xl bg-white/[0.06] border border-white/10 flex items-center justify-center shrink-0">
                    <ChainTokenIcon symbolOrId={app.iconKey} size={28} />
                  </div>
                  <div>
                    <div className="text-[15px] font-semibold text-white">
                      {app.name}
                    </div>
                    <div className="text-[12px] text-slate-400">{app.subtitle}</div>
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-slate-500" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Staking Section (default view) or Filtered Results (category / search) */}
      {activeCategory === 'All' && !search.trim() ? (
        stakingDApps.length > 0 && (
          <div className="space-y-2.5">
            <h2 className="text-[18px] font-bold text-white">Staking</h2>
            <div className="space-y-2">
              {stakingDApps.map((app) => (
                <button
                  key={`stake-${app.id}`}
                  onClick={() => setSelectedDApp(app)}
                  className="w-full bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.06] rounded-2xl p-3 flex items-center justify-between text-left transition-colors"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-2xl bg-white/[0.06] border border-white/10 flex items-center justify-center shrink-0">
                      <ChainTokenIcon symbolOrId={app.iconKey} size={28} />
                    </div>
                    <div>
                      <div className="text-[15px] font-semibold text-white">
                        {app.name}
                      </div>
                      <div className="text-[12px] text-slate-400">{app.subtitle}</div>
                    </div>
                  </div>
                  <ExternalLink className="w-4 h-4 text-slate-500" />
                </button>
              ))}
            </div>
          </div>
        )
      ) : filtered.length > 0 ? (
        <div className="space-y-2.5">
          <h2 className="text-[18px] font-bold text-white">
            {activeCategory !== 'All' ? activeCategory : 'Results'}
          </h2>
          <div className="space-y-2">
            {filtered.map((app) => (
              <button
                key={`filtered-${app.id}`}
                onClick={() => setSelectedDApp(app)}
                className="w-full bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.06] rounded-2xl p-3 flex items-center justify-between text-left transition-colors"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-2xl bg-white/[0.06] border border-white/10 flex items-center justify-center shrink-0">
                    <ChainTokenIcon symbolOrId={app.iconKey} size={28} />
                  </div>
                  <div>
                    <div className="text-[15px] font-semibold text-white">
                      {app.name}
                    </div>
                    <div className="text-[12px] text-slate-400">{app.subtitle}</div>
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-slate-500" />
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-white/[0.04] border border-white/[0.06] rounded-2xl p-6 text-center space-y-2">
          <div className="text-sm text-slate-300">No dApps match your filter.</div>
          <button
            onClick={() => {
              setSearch('');
              setActiveCategory('All');
            }}
            className="text-xs font-semibold text-[#38BDF8] hover:text-white"
          >
            Reset search &amp; filters
          </button>
        </div>
      )}

      {/* Connected dApp Preview Sheet */}
      {selectedDApp && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-md bg-[#11131B] border border-white/10 rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <ChainTokenIcon symbolOrId={selectedDApp.iconKey} size={38} />
                <div>
                  <h3 className="text-base font-bold text-white">{selectedDApp.name}</h3>
                  <p className="text-xs text-slate-400 font-mono">{selectedDApp.url}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedDApp(null)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-[#181B26] border border-white/[0.07] rounded-2xl p-3.5 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Active Profile</span>
                <span className="text-white font-semibold">{wallet.name}</span>
              </div>
              {[
                { label: 'Kusama (SS58)', addr: formatAddressForChain(wallet, 'substrate', 2) },
                { label: 'Polkadot (SS58)', addr: formatAddressForChain(wallet, 'substrate', 0) },
                { label: 'EVM Account', addr: formatAddressForChain(wallet, 'evm', 0) },
              ].map((row) => (
                <div key={row.label} className="flex justify-between">
                  <span className="text-slate-400">{row.label}</span>
                  <span className="text-slate-200 font-mono">
                    {row.addr.includes('unavailable')
                      ? 'Not linked'
                      : truncateAddress(row.addr)}
                  </span>
                </div>
              ))}
            </div>

            <button
              onClick={() => {
                onToast(`Connected ${wallet.name} to ${selectedDApp.name}`);
                setSelectedDApp(null);
              }}
              className="w-full h-[48px] bg-[#1B76FF] hover:bg-[#1563DB] text-white font-semibold rounded-2xl text-sm transition-colors"
            >
              Authorize Polkadot &amp; EVM Connection
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
