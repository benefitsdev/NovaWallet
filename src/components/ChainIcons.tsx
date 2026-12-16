import React from 'react';
import novaLogoImg from '../assets/images/nova_logo_icon_1797205626095.jpg';

export const NovaAvatarBadge: React.FC<{ size?: number; className?: string }> = ({
  size = 34,
  className = '',
}) => (
  <div
    style={{ width: size, height: size }}
    className={`rounded-full overflow-hidden shrink-0 border border-white/15 shadow-sm bg-[#1B76FF] flex items-center justify-center ${className}`}
  >
    <img
      src={novaLogoImg}
      alt="Nova Wallet"
      className="w-full h-full object-cover"
      referrerPolicy="no-referrer"
    />
  </div>
);

export const ChainTokenIcon: React.FC<{
  symbolOrId: string;
  size?: number;
  subBadge?: string;
}> = ({ symbolOrId, size = 36, subBadge }) => {
  const key = symbolOrId.toLowerCase();

  const renderGlyph = () => {
    if (key.includes('ksm') || key.includes('kusama') || key === 'encointer') {
      return (
        <div className="w-full h-full rounded-full bg-[#0A0A0D] border border-white/15 flex items-center justify-center">
          <svg viewBox="0 0 24 24" className="w-[62%] h-[62%]" fill="white">
            <path d="M19.5 6.8c-.9-.4-1.9-.2-2.6.4l-2.3 1.9-5.8-1.6c-.7-.2-1.4.2-1.6.9-.1.3 0 .7.2 1l2.8 3.2-3.4 2.9-2.2-.6c-.4-.1-.8.2-.9.6 0 .3.1.6.4.8l2.5 1.3 1.1 2.2c.2.4.7.5 1.1.3.3-.1.5-.5.4-.8l-.4-2.2 4.3-2.9 2.5 3.6c.3.4.9.5 1.3.2.3-.2.5-.6.4-1l-1-4.1 2.6-2.4c.5-.5.7-1.2.4-1.8l1.2-1.2c.3-.3.1-.8-.3-.9l-1.2-.2z" />
          </svg>
        </div>
      );
    }

    if (key.includes('dot') && !key.includes('dotusd')) {
      return (
        <div className="w-full h-full rounded-full bg-[#111217] border border-white/15 flex items-center justify-center">
          <svg viewBox="0 0 24 24" className="w-[64%] h-[64%]" fill="white">
            <circle cx="12" cy="4.8" r="2.2" />
            <circle cx="12" cy="19.2" r="2.2" />
            <circle cx="5.7" cy="8.4" r="2.2" />
            <circle cx="18.3" cy="15.6" r="2.2" />
            <circle cx="5.7" cy="15.6" r="2.2" />
            <circle cx="18.3" cy="8.4" r="2.2" />
          </svg>
        </div>
      );
    }

    if (key.includes('hdx') || key.includes('hydration')) {
      return (
        <div className="w-full h-full rounded-full bg-[#E12D6C] flex items-center justify-center">
          <svg viewBox="0 0 24 24" className="w-[62%] h-[62%]" fill="none" stroke="white" strokeWidth="2.3" strokeLinecap="round">
            <path d="M5 9c3.5-3 7.5 1 11-2" />
            <path d="M4 13.5c4-3 8 1 12-2" />
            <path d="M6 17.5c3.5-2.5 7 .5 10.5-1.5" />
          </svg>
        </div>
      );
    }

    if (key.includes('myth')) {
      return (
        <div className="w-full h-full rounded-full bg-[#121216] border border-[#E11D48]/40 flex items-center justify-center">
          <svg viewBox="0 0 24 24" className="w-[58%] h-[58%]" fill="none" stroke="#F43F5E" strokeWidth="2.4">
            <path d="M7 18V10a5 5 0 0 1 10 0v8" />
            <circle cx="12" cy="11" r="1.4" fill="#F43F5E" stroke="none" />
          </svg>
        </div>
      );
    }

    if (key.includes('bifrost') || key.includes('vbnc') || key === 'bnc') {
      return (
        <div className="w-full h-full rounded-full bg-[#131726] border border-white/10 flex items-center justify-center">
          <svg viewBox="0 0 24 24" className="w-[62%] h-[62%]">
            <defs>
              <linearGradient id="bifrostG" x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#3B82F6" />
                <stop offset="50%" stopColor="#EC4899" />
                <stop offset="100%" stopColor="#F59E0B" />
              </linearGradient>
            </defs>
            <path d="M5 18L14 6h5L10 18H5z" fill="url(#bifrostG)" />
          </svg>
        </div>
      );
    }

    if (key.includes('eth') || key.includes('ethereum')) {
      return (
        <div className="w-full h-full rounded-full bg-[#1D2230] border border-white/15 flex items-center justify-center">
          <svg viewBox="0 0 24 24" className="w-[56%] h-[56%]" fill="white">
            <path d="M12 3L6.5 12.2 12 15.5l5.5-3.3L12 3zm0 14L6.5 13.7 12 21l5.5-7.3L12 17z" opacity="0.9" />
          </svg>
        </div>
      );
    }

    if (key.includes('usdc')) {
      return (
        <div className="w-full h-full rounded-full bg-[#2775CA] flex items-center justify-center text-white font-bold text-xs">
          $
        </div>
      );
    }

    if (key.includes('usdt')) {
      return (
        <div className="w-full h-full rounded-full bg-[#26A17B] flex items-center justify-center text-white font-bold text-xs">
          ₮
        </div>
      );
    }

    if (key.includes('wud')) {
      return (
        <div className="w-full h-full rounded-full bg-gradient-to-br from-[#EC4899] to-[#7C3AED] flex items-center justify-center text-white font-extrabold text-[10px]">
          W
        </div>
      );
    }

    if (key.includes('ded')) {
      return (
        <div className="w-full h-full rounded-full bg-[#E11D48] flex items-center justify-center text-white font-extrabold text-[10px]">
          DED
        </div>
      );
    }

    if (key.includes('tbtc')) {
      return (
        <div className="w-full h-full rounded-full bg-[#111216] border border-white/20 flex items-center justify-center text-white font-bold text-xs">
          ₿
        </div>
      );
    }

    if (key.includes('sol')) {
      return (
        <div className="w-full h-full rounded-full bg-gradient-to-tr from-[#14F195] via-[#00C2FF] to-[#9945FF] flex items-center justify-center text-[#090A0F] font-extrabold text-[10px]">
          S
        </div>
      );
    }

    if (key.includes('hollar')) {
      return (
        <div className="w-full h-full rounded-full bg-[#A3BE8C] flex items-center justify-center text-[#0B120C] font-serif font-bold text-xs">
          H
        </div>
      );
    }

    if (key.includes('dotusd')) {
      return (
        <div className="w-full h-full rounded-full bg-[#10B981]/20 border border-[#10B981]/60 flex items-center justify-center text-[#10B981] font-bold text-xs">
          $
        </div>
      );
    }

    if (key.includes('aca') || key.includes('karura')) {
      return (
        <div className="w-full h-full rounded-full bg-[#E40C5B] flex items-center justify-center text-white font-bold text-xs">
          A
        </div>
      );
    }

    if (key.includes('astar')) {
      return (
        <div className="w-full h-full rounded-full bg-gradient-to-br from-[#0EA5E9] to-[#6366F1] flex items-center justify-center text-white font-bold text-xs">
          ✦
        </div>
      );
    }

    if (key.includes('snowbridge')) {
      return (
        <div className="w-full h-full rounded-full bg-[#1E293B] border border-white/15 flex items-center justify-center text-sky-300 font-bold text-xs">
          🌉
        </div>
      );
    }

    const label = symbolOrId.replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase() || 'N';
    return (
      <div className="w-full h-full rounded-full bg-[#1E2538] border border-white/10 flex items-center justify-center text-white/90 font-semibold text-xs">
        {label}
      </div>
    );
  };

  return (
    <div style={{ width: size, height: size }} className="relative shrink-0 select-none">
      {renderGlyph()}
      {subBadge && (
        <div className="absolute -bottom-0.5 -right-0.5 w-[15px] h-[15px] rounded-full bg-[#0E1018] border border-white/20 flex items-center justify-center overflow-hidden">
          <span className="text-[7px] font-bold text-white/90 leading-none">
            {subBadge.slice(0, 1).toUpperCase()}
          </span>
        </div>
      )}
    </div>
  );
};

export const HalvingDialGraphic: React.FC = () => (
  <svg viewBox="0 0 110 88" className="w-24 h-20 shrink-0 select-none" aria-hidden="true">
    <defs>
      <linearGradient id="dialMetal" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#64748B" />
        <stop offset="50%" stopColor="#334155" />
        <stop offset="100%" stopColor="#0F172A" />
      </linearGradient>
    </defs>
    <circle cx="84" cy="30" r="14" fill="#1E293B" stroke="#475569" strokeWidth="1.5" />
    <circle cx="84" cy="30" r="4" fill="#94A3B8" />
    <g transform="rotate(-18 55 46)">
      <rect x="24" y="16" width="52" height="58" rx="14" fill="url(#dialMetal)" stroke="#94A3B8" strokeWidth="1.2" />
      <ellipse cx="50" cy="24" rx="22" ry="9" fill="#1E293B" stroke="#64748B" strokeWidth="1" />
      <text x="50" y="27" textAnchor="middle" fill="#E2E8F0" fontSize="8" fontWeight="700" fontFamily="monospace">
        CUT
      </text>
      <circle cx="63" cy="24" r="2" fill="#EF4444" />
      <line x1="34" y1="36" x2="34" y2="66" stroke="#0F172A" strokeWidth="3" strokeLinecap="round" />
      <line x1="44" y1="38" x2="44" y2="68" stroke="#0F172A" strokeWidth="3" strokeLinecap="round" />
      <line x1="56" y1="38" x2="56" y2="68" stroke="#0F172A" strokeWidth="3" strokeLinecap="round" />
      <line x1="66" y1="36" x2="66" y2="66" stroke="#0F172A" strokeWidth="3" strokeLinecap="round" />
    </g>
  </svg>
);
