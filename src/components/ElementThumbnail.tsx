import React from 'react';

interface ElementThumbnailProps {
  type: string;
  customImg?: string;
  size?: number;
  className?: string;
}

export const ElementThumbnail: React.FC<ElementThumbnailProps> = ({
  type,
  customImg,
  size = 24,
  className = '',
}) => {
  // If custom addon element with uploaded/drawn image
  if (customImg) {
    return (
      <div
        className={`relative shrink-0 rounded-md overflow-hidden bg-black/40 border border-white/20 flex items-center justify-center p-0.5 ${className}`}
        style={{ width: size, height: size }}
      >
        <img
          src={customImg}
          alt={type}
          className="w-full h-full object-contain"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative shrink-0 rounded-md overflow-hidden shadow-sm flex items-center justify-center border border-white/15 bg-black/40 ${className}`}
      style={{ width: size, height: size }}
    >
      {type === 'grass' && (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          {/* Earth base */}
          <rect x="1" y="7" width="22" height="16" rx="1" fill="#573d2a" />
          <rect x="4" y="12" width="3" height="3" fill="#382618" />
          <rect x="14" y="15" width="4" height="3" fill="#382618" />
          <rect x="9" y="18" width="3" height="3" fill="#382618" />
          {/* Grass top */}
          <rect x="1" y="6" width="22" height="6" fill="#22c55e" />
          {/* Grass tufts */}
          <polygon points="1,6 4,1 7,6" fill="#4ade80" />
          <polygon points="7,6 10,2 13,6" fill="#4ade80" />
          <polygon points="13,6 16,1 19,6" fill="#4ade80" />
          <polygon points="18,6 21,3 23,6" fill="#4ade80" />
        </svg>
      )}

      {type === 'ground' && (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          {/* Dirt and stone block */}
          <rect x="1" y="1" width="22" height="22" rx="2" fill="#573d2a" stroke="#3d2a1c" strokeWidth="1" />
          <rect x="1" y="1" width="22" height="3" fill="#78553a" />
          <rect x="4" y="7" width="4" height="3" rx="0.5" fill="#3d2a1c" />
          <rect x="13" y="6" width="5" height="4" rx="0.5" fill="#3d2a1c" />
          <rect x="6" y="14" width="6" height="4" rx="0.5" fill="#3d2a1c" />
          <rect x="15" y="13" width="4" height="3" rx="0.5" fill="#3d2a1c" />
        </svg>
      )}

      {type === 'platform' && (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          {/* Floating wooden platform */}
          <rect x="1" y="8" width="22" height="8" rx="1.5" fill="#b45309" stroke="#78350f" strokeWidth="1" />
          <rect x="1" y="8" width="22" height="2" fill="#d97706" />
          <line x1="8" y1="10" x2="8" y2="16" stroke="#78350f" strokeWidth="1" />
          <line x1="16" y1="10" x2="16" y2="16" stroke="#78350f" strokeWidth="1" />
        </svg>
      )}

      {type === 'spike' && (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          {/* Sharp metal spikes with blood/danger tip */}
          <polygon points="3,21 7,5 11,21" fill="#cbd5e1" stroke="#475569" strokeWidth="1" />
          <polygon points="7,5 6,10 8,10" fill="#ef4444" />
          <polygon points="12,21 16,5 20,21" fill="#cbd5e1" stroke="#475569" strokeWidth="1" />
          <polygon points="16,5 15,10 17,10" fill="#ef4444" />
        </svg>
      )}

      {type === 'lava' && (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          {/* Molten bubbling lava */}
          <defs>
            <linearGradient id="lavaGradThumb" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f97316" />
              <stop offset="60%" stopColor="#ea580c" />
              <stop offset="100%" stopColor="#991b1b" />
            </linearGradient>
          </defs>
          <rect x="1" y="1" width="22" height="22" rx="2" fill="url(#lavaGradThumb)" />
          {/* Surface wave */}
          <path d="M1,6 Q6,3 12,6 T23,6 L23,23 L1,23 Z" fill="#ea580c" />
          <circle cx="8" cy="14" r="3" fill="#facc15" />
          <circle cx="16" cy="11" r="2" fill="#facc15" />
          <circle cx="13" cy="18" r="1.5" fill="#fef08a" />
        </svg>
      )}

      {type === 'flag' && (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          {/* Silver pole */}
          <rect x="5" y="3" width="2" height="19" fill="#e2e8f0" />
          {/* Gold finial */}
          <circle cx="6" cy="3" r="2" fill="#facc15" />
          {/* Checkered flag */}
          <rect x="7" y="5" width="4" height="4" fill="#ffffff" stroke="#94a3b8" strokeWidth="0.5" />
          <rect x="11" y="5" width="4" height="4" fill="#0f172a" />
          <rect x="7" y="9" width="4" height="4" fill="#0f172a" />
          <rect x="11" y="9" width="4" height="4" fill="#ffffff" stroke="#94a3b8" strokeWidth="0.5" />
          <rect x="7" y="13" width="4" height="4" fill="#ffffff" stroke="#94a3b8" strokeWidth="0.5" />
          <rect x="11" y="13" width="4" height="4" fill="#0f172a" />
        </svg>
      )}

      {type === 'spawn' && (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          {/* Cyan spawn beacon */}
          <circle cx="12" cy="12" r="9" fill="none" stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="3 2" />
          <circle cx="12" cy="12" r="5" fill="#0284c7" stroke="#bae6fd" strokeWidth="1" />
          <circle cx="12" cy="12" r="2" fill="#ffffff" />
        </svg>
      )}

      {type === 'spring' && (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          {/* Metal base plate */}
          <rect x="3" y="19" width="18" height="3" rx="0.5" fill="#475569" />
          {/* Coil */}
          <path
            d="M6,18 L18,15 L6,12 L18,9 L6,6"
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="2"
            strokeLinecap="round"
          />
          {/* Red bounce pad top */}
          <rect x="4" y="3" width="16" height="4" rx="1" fill="#ef4444" stroke="#b91c1c" strokeWidth="1" />
        </svg>
      )}

      {type === 'coin' && (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          {/* Star Coin */}
          <circle cx="12" cy="12" r="9" fill="#eab308" stroke="#ca8a04" strokeWidth="1.5" />
          <circle cx="12" cy="12" r="7" fill="#fef08a" />
          <polygon
            points="12,6 13.5,9.5 17,9.5 14,11.8 15.2,15.2 12,13 8.8,15.2 10,11.8 7,9.5 10.5,9.5"
            fill="#ca8a04"
          />
        </svg>
      )}

      {type === 'checkpoint' && (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          {/* Checkpoint banner pole */}
          <rect x="5" y="3" width="2" height="19" fill="#64748b" />
          <polygon points="7,4 19,10 7,16" fill="#10b981" stroke="#059669" strokeWidth="1" />
        </svg>
      )}

      {type === 'pumpkin' && (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          {/* Orange pumpkin */}
          <rect x="11" y="2" width="2" height="4" rx="0.5" fill="#15803d" />
          <ellipse cx="12" cy="13" rx="8.5" ry="7.5" fill="#ea580c" />
          <ellipse cx="12" cy="13" rx="5" ry="7.5" fill="#f97316" />
          <ellipse cx="12" cy="13" rx="2" ry="7.5" fill="#fb923c" />
        </svg>
      )}

      {type === 'jackolantern' && (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          {/* Glowing Jack-o-lantern */}
          <rect x="11" y="2" width="2" height="4" rx="0.5" fill="#15803d" />
          <ellipse cx="12" cy="13" rx="8.5" ry="7.5" fill="#c2410c" />
          <ellipse cx="12" cy="13" rx="5" ry="7.5" fill="#ea580c" />
          {/* Glowing eyes & mouth */}
          <polygon points="9,10 7.5,12.5 10.5,12.5" fill="#fef08a" />
          <polygon points="15,10 13.5,12.5 16.5,12.5" fill="#fef08a" />
          <path d="M7,15 Q12,19 17,15 Q12,17 7,15 Z" fill="#fef08a" />
        </svg>
      )}

      {type === 'text' && (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          {/* Text prop icon */}
          <rect x="3" y="4" width="18" height="3" rx="1" fill="#38bdf8" />
          <rect x="10.5" y="6" width="3" height="13" rx="0.5" fill="#38bdf8" />
          <line x1="7" y1="19" x2="17" y2="19" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )}

      {type === 'snowman' && (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          {/* Snowman */}
          <circle cx="12" cy="16" r="6" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="0.8" />
          <circle cx="12" cy="8.5" r="4.2" fill="#ffffff" stroke="#cbd5e1" strokeWidth="0.8" />
          <circle cx="10.5" cy="7.5" r="0.7" fill="#0f172a" />
          <circle cx="13.5" cy="7.5" r="0.7" fill="#0f172a" />
          <polygon points="12,8.5 15,9 12,9.5" fill="#ea580c" />
          <rect x="9.5" y="4" width="5" height="2.5" fill="#1e293b" />
          <rect x="8" y="6" width="8" height="1" fill="#1e293b" />
          <rect x="9" y="11" width="6" height="1.5" fill="#dc2626" />
        </svg>
      )}

      {type === 'present' && (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          {/* Christmas Gift Box */}
          <rect x="3" y="7" width="18" height="14" rx="1.5" fill="#dc2626" stroke="#991b1b" strokeWidth="0.8" />
          <rect x="10" y="7" width="4" height="14" fill="#facc15" />
          <rect x="3" y="12.5" width="18" height="3" fill="#facc15" />
          <circle cx="9" cy="5.5" r="2" fill="#facc15" />
          <circle cx="15" cy="5.5" r="2" fill="#facc15" />
          <circle cx="12" cy="6" r="1.5" fill="#eab308" />
        </svg>
      )}

      {type === 'christmastree' && (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          {/* Christmas Tree */}
          <rect x="10.5" y="19" width="3" height="4" fill="#78350f" />
          <polygon points="4,19 20,19 12,12" fill="#166534" />
          <polygon points="6,14 18,14 12,7" fill="#15803d" />
          <polygon points="8,9 16,9 12,3" fill="#16a34a" />
          <circle cx="12" cy="2.5" r="1.5" fill="#facc15" />
          <circle cx="9" cy="15" r="1" fill="#ef4444" />
          <circle cx="15" cy="16" r="1" fill="#3b82f6" />
          <circle cx="11" cy="10" r="1" fill="#facc15" />
        </svg>
      )}

      {type === 'candycane' && (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          {/* Candy cane */}
          <path
            d="M8,21 L8,9 C8,4.5 16,4.5 16,9"
            fill="none"
            stroke="#ffffff"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path
            d="M8,21 L8,9 C8,4.5 16,4.5 16,9"
            fill="none"
            stroke="#dc2626"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray="3 3"
          />
        </svg>
      )}

      {type === 'turkey' && (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <ellipse cx="6" cy="11" rx="3" ry="6" transform="rotate(-28 6 11)" fill="#dc2626" />
          <ellipse cx="9" cy="8" rx="3" ry="6.5" transform="rotate(-12 9 8)" fill="#ea580c" />
          <ellipse cx="12" cy="7.5" rx="3" ry="7" fill="#f59e0b" />
          <ellipse cx="15" cy="8" rx="3" ry="6.5" transform="rotate(12 15 8)" fill="#d97706" />
          <ellipse cx="18" cy="11" rx="3" ry="6" transform="rotate(28 18 11)" fill="#b91c1c" />
          <ellipse cx="12" cy="15" rx="5.5" ry="4.8" fill="#78350f" />
          <circle cx="15.5" cy="10.5" r="3" fill="#92400e" />
          <circle cx="16.5" cy="10" r="0.7" fill="#ffffff" />
          <polygon points="18,10.5 21,11.5 18,12.5" fill="#facc15" />
          <path d="M17.5,12 Q16.5,14.5 17.8,15.2" stroke="#ef4444" strokeWidth="1.3" fill="none" strokeLinecap="round" />
        </svg>
      )}

      {type === 'cornucopia' && (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <path d="M18,19 Q19,11 13,10 Q6,9 4,17 Q10,20 18,19 Z" fill="#92400e" stroke="#451a03" strokeWidth="0.9" />
          <ellipse cx="6.5" cy="15.5" rx="3.2" ry="4.5" transform="rotate(-14 6.5 15.5)" fill="#78350f" stroke="#d97706" strokeWidth="0.8" />
          <circle cx="5.5" cy="14" r="2.2" fill="#ea580c" />
          <circle cx="7.5" cy="16.5" r="2" fill="#facc15" />
          <circle cx="4.5" cy="17" r="1.7" fill="#dc2626" />
          <ellipse cx="8" cy="13.5" rx="1.6" ry="1.2" fill="#16a34a" />
        </svg>
      )}

      {type === 'pumpkinpie' && (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <polygon points="3,14 21,9 19,17 5,19" fill="#d97706" />
          <polygon points="3,14 21,9 19,14 5,16" fill="#ea580c" />
          <path d="M3,14 L5,19 L19,17 L21,9" fill="none" stroke="#92400e" strokeWidth="1.4" strokeLinejoin="round" />
          <ellipse cx="12" cy="11.5" rx="2.6" ry="1.8" fill="#fef3c7" />
          <circle cx="12" cy="10" r="1.4" fill="#ffffff" />
        </svg>
      )}

      {type === 'haybale' && (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <rect x="2" y="4" width="20" height="16" rx="2" fill="#eab308" stroke="#a16207" strokeWidth="1" />
          <line x1="2" y1="8" x2="22" y2="8" stroke="#ca8a04" strokeWidth="1" />
          <line x1="2" y1="16" x2="22" y2="16" stroke="#ca8a04" strokeWidth="1" />
          <rect x="7" y="4" width="1.6" height="16" fill="#78350f" />
          <rect x="15.4" y="4" width="1.6" height="16" fill="#78350f" />
          <line x1="4" y1="12" x2="20" y2="12" stroke="#fef08a" strokeWidth="1" strokeDasharray="3 2" />
        </svg>
      )}

      {type === 'chaser' && (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          {/* Spikes */}
          <polygon points="3,6 6,1 9,6" fill="#ef4444" />
          <polygon points="9,6 12,0 15,6" fill="#ef4444" />
          <polygon points="15,6 18,1 21,6" fill="#ef4444" />
          {/* Body */}
          <rect x="2" y="6" width="20" height="15" rx="3" fill="#991b1b" stroke="#ef4444" strokeWidth="1" />
          {/* Angry glowing eyes */}
          <polygon points="5,11 10,13 5,14" fill="#ffffff" />
          <polygon points="19,11 14,13 19,14" fill="#ffffff" />
          <circle cx="8" cy="13" r="1.2" fill="#ef4444" />
          <circle cx="16" cy="13" r="1.2" fill="#ef4444" />
          {/* Feet */}
          <rect x="5" y="21" width="4" height="2" rx="1" fill="#0f172a" />
          <rect x="15" y="21" width="4" height="2" rx="1" fill="#0f172a" />
        </svg>
      )}

      {type === 'hopper' && (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          {/* Spring feet */}
          <path d="M6,22 L8,18 L6,16 M18,22 L16,18 L18,16" stroke="#94a3b8" strokeWidth="2" fill="none" />
          {/* Dome slime body */}
          <rect x="3" y="5" width="18" height="12" rx="5" fill="#10b981" stroke="#6ee7b7" strokeWidth="1" />
          <circle cx="9" cy="4" r="1.5" fill="#a7f3d0" />
          <circle cx="15" cy="4" r="1.5" fill="#a7f3d0" />
          <circle cx="9" cy="10" r="2.2" fill="#ffffff" />
          <circle cx="15" cy="10" r="2.2" fill="#ffffff" />
          <circle cx="9.5" cy="10" r="1" fill="#064e3b" />
          <circle cx="15.5" cy="10" r="1" fill="#064e3b" />
        </svg>
      )}

      {type === 'flyer' && (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          {/* Wings */}
          <polygon points="6,12 1,6 3,15" fill="#c084fc" />
          <polygon points="18,12 23,6 21,15" fill="#c084fc" />
          {/* Core */}
          <ellipse cx="12" cy="12" rx="6.5" ry="5.5" fill="#7e22ce" stroke="#d8b4fe" strokeWidth="1" />
          <circle cx="10" cy="11.5" r="1.5" fill="#fef08a" />
          <circle cx="14" cy="11.5" r="1.5" fill="#fef08a" />
        </svg>
      )}

      {type === 'turret' && (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          {/* Base */}
          <rect x="4" y="18" width="16" height="4" rx="1" fill="#475569" />
          {/* Housing */}
          <rect x="6" y="7" width="12" height="11" rx="3" fill="#ea580c" stroke="#fdba74" strokeWidth="1" />
          {/* Barrel */}
          <rect x="13" y="10" width="9" height="4" rx="1" fill="#1e293b" stroke="#94a3b8" strokeWidth="0.8" />
          <circle cx="21" cy="12" r="1.5" fill="#fef08a" />
          <circle cx="12" cy="12" r="2.2" fill="#38bdf8" />
        </svg>
      )}

      {type === 'spikeball' && (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          {/* Spikes */}
          <polygon points="12,1 14,5 10,5" fill="#e2e8f0" />
          <polygon points="12,23 14,19 10,19" fill="#e2e8f0" />
          <polygon points="1,12 5,10 5,14" fill="#e2e8f0" />
          <polygon points="23,12 19,10 19,14" fill="#e2e8f0" />
          <polygon points="4,4 8,6 6,8" fill="#e2e8f0" />
          <polygon points="20,4 16,6 18,8" fill="#e2e8f0" />
          <polygon points="4,20 8,18 6,16" fill="#e2e8f0" />
          <polygon points="20,20 16,18 18,16" fill="#e2e8f0" />
          {/* Core */}
          <circle cx="12" cy="12" r="6.5" fill="#e11d48" stroke="#fda4af" strokeWidth="1" />
          <circle cx="12" cy="12" r="2.2" fill="#0f172a" />
        </svg>
      )}

      {type === 'coinvault' && (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <rect x="3" y="2" width="18" height="20" rx="3" fill="#334155" stroke="#facc15" strokeWidth="1.5" />
          <rect x="6" y="5" width="12" height="14" rx="1.5" fill="#0f172a" />
          <circle cx="12" cy="12" r="4" fill="none" stroke="#eab308" strokeWidth="1.5" />
          <rect x="9.5" y="10.5" width="5" height="4" rx="1" fill="#facc15" />
          <path d="M10.5,10.5 A1.5,1.5 0 0,1 13.5,10.5" fill="none" stroke="#fef08a" strokeWidth="1.2" />
        </svg>
      )}

      {type === 'arrow' && (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <polygon points="3,9 13,9 13,5 21,12 13,19 13,15 3,15" fill="#38bdf8" />
        </svg>
      )}

      {type === 'portal' && (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <ellipse cx="12" cy="12" rx="7.5" ry="10" fill="#083344" stroke="#22d3ee" strokeWidth="2" />
          <ellipse cx="12" cy="12" rx="4.8" ry="7" fill="#0e7490" stroke="#a5f3fc" strokeWidth="1.2" />
          <ellipse cx="12" cy="12" rx="2.2" ry="3.6" fill="#ecfeff" />
        </svg>
      )}

      {type === 'gravityflip' && (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <rect x="2.5" y="2.5" width="19" height="19" rx="4" fill="#31105f" stroke="#a78bfa" strokeWidth="1.5" />
          <polygon points="12,5 16.5,10 13.8,10 13.8,12 10.2,12 10.2,10 7.5,10" fill="#38bdf8" />
          <polygon points="12,19 16.5,14 13.8,14 13.8,12 10.2,12 10.2,14 7.5,14" fill="#e879f9" />
        </svg>
      )}
    </div>
  );
};
