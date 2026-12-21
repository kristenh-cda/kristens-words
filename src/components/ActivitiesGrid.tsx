import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

type Props = {
  onClose: () => void;
  onLaunchSpinner: () => void;
  onLaunchMemory: () => void;
  onLaunchTicTacToe: () => void;
  onLaunchConnectFour: () => void;
  onLaunchDice: () => void;
  onLaunchDots: () => void;
  onLaunchBattleship: () => void;
  onLaunchWhackAMole: () => void;
  onLaunchHiddenTreasure: () => void;
  onLaunchFeedPuppy: () => void;
  onLaunchBoardGame: () => void;
  onLaunchOddOneOut: () => void;
  onLaunchFishing: () => void;
  onLaunchDressUp: () => void;
  onLaunchSundae: () => void;
};

type Activity = {
  name: string;
  icon: React.ReactNode;
  launch?: () => void;
};

const SLICE_COLORS = ['#f87171', '#fbbf24', '#34d399', '#38bdf8', '#fb923c', '#a3e635', '#f472b6', '#22d3ee'];

function polar(cx: number, cy: number, r: number, angleDeg: number): [number, number] {
  const a = (angleDeg * Math.PI) / 180;
  return [cx + r * Math.sin(a), cy - r * Math.cos(a)];
}

function slicePath(cx: number, cy: number, r: number, start: number, end: number): string {
  const [x1, y1] = polar(cx, cy, r, start);
  const [x2, y2] = polar(cx, cy, r, end);
  const large = end - start > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z`;
}

function SpinnerIcon() {
  const n = 8;
  const step = 360 / n;
  return (
    <svg viewBox="0 0 64 64" className="w-[78%] h-[78%]">
      {Array.from({ length: n }, (_, i) => (
        <path
          key={i}
          d={slicePath(32, 34, 22, i * step, (i + 1) * step)}
          fill={SLICE_COLORS[i % SLICE_COLORS.length]}
          stroke="#ffffff"
          strokeWidth="1.5"
        />
      ))}
      <circle cx="32" cy="34" r="21.5" fill="none" stroke="#374151" strokeWidth="2.5" />
      <circle cx="32" cy="34" r="4" fill="#374151" />
      {/* Pointer triangle at the top */}
      <path d="M32 3 L27 12 L37 12 Z" fill="#374151" />
    </svg>
  );
}

function MemoryIcon() {
  const cards = [
    { x: 8, y: 8 },
    { x: 26, y: 8 },
    { x: 44, y: 8 },
    { x: 8, y: 30 },
    { x: 26, y: 30 },
    { x: 44, y: 30 },
  ];
  const backs = ['#f87171', '#38bdf8', '#34d399', '#fbbf24', '#f472b6', '#38bdf8'];
  return (
    <svg viewBox="0 0 64 64" className="w-[78%] h-[78%]">
      {cards.map((c, i) => (
        <g key={i}>
          <rect
            x={c.x}
            y={c.y}
            width={16}
            height={20}
            rx={3}
            fill={backs[i]}
            stroke="#ffffff"
            strokeWidth="1.5"
          />
          <circle cx={c.x + 8} cy={c.y + 10} r={4.5} fill="none" stroke="#ffffff" strokeWidth="1.5" opacity="0.85" />
        </g>
      ))}
    </svg>
  );
}

function TicTacToeIcon() {
  return (
    <svg viewBox="0 0 64 64" className="w-[78%] h-[78%]">
      <g stroke="#374151" strokeWidth="4" strokeLinecap="round">
        <line x1="22" y1="8" x2="22" y2="56" />
        <line x1="42" y1="8" x2="42" y2="56" />
        <line x1="8" y1="22" x2="56" y2="22" />
        <line x1="8" y1="42" x2="56" y2="42" />
      </g>
      <g strokeWidth="3" strokeLinecap="round" fill="none">
        <path d="M11 11 L19 19 M19 11 L11 19" stroke="#ef4444" />
        <circle cx="32" cy="32" r="5" stroke="#2563eb" />
        <path d="M45 45 L53 53 M53 45 L45 53" stroke="#ef4444" />
      </g>
    </svg>
  );
}

function ConnectFourIcon() {
  const holes: { x: number; y: number; token?: string }[] = [];
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 5; col++) {
      const token =
        row === 3 && col === 2
          ? '#dc2626'
          : row === 3 && col === 3
            ? '#1f2937'
            : row === 2 && col === 2
              ? '#dc2626'
              : undefined;
      holes.push({ x: 7 + col * 11, y: 7 + row * 11, token });
    }
  }
  return (
    <svg viewBox="0 0 64 64" className="w-[78%] h-[78%]">
      <rect x="2" y="2" width="60" height="52" rx="4" fill="#2563eb" stroke="#1e40af" strokeWidth="1.5" />
      {holes.map((h, i) => (
        <g key={i}>
          <circle cx={h.x + 3.5} cy={h.y + 3.5} r={3.8} fill={h.token ?? '#eff6ff'} />
          {h.token && <circle cx={h.x + 3.5} cy={h.y + 3.5} r={3.8} fill="none" stroke="#ffffff" strokeWidth="0.8" opacity="0.5" />}
        </g>
      ))}
      {/* Legs */}
      <rect x="8" y="54" width="6" height="8" rx="1.5" fill="#1e40af" />
      <rect x="50" y="54" width="6" height="8" rx="1.5" fill="#1e40af" />
    </svg>
  );
}

function DiceIcon() {
  return (
    <svg viewBox="0 0 64 64" className="w-[78%] h-[78%]">
      {/* Single die */}
      <rect x="10" y="10" width="44" height="44" rx="9" fill="#f8f9fa" stroke="#374151" strokeWidth="2.5" />
      <circle cx="23" cy="23" r="4.5" fill="#374151" />
      <circle cx="41" cy="41" r="4.5" fill="#ef4444" />
      <circle cx="23" cy="41" r="4.5" fill="#ef4444" />
      <circle cx="41" cy="23" r="4.5" fill="#374151" />
    </svg>
  );
}

function DotsAndBoxesIcon() {
  const dots: { x: number; y: number }[] = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) dots.push({ x: 10 + c * 15, y: 10 + r * 15 });
  return (
    <svg viewBox="0 0 64 64" className="w-[78%] h-[78%]">
      <line x1="10" y1="10" x2="25" y2="10" stroke="#ef4444" strokeWidth="4" strokeLinecap="round" />
      <line x1="10" y1="10" x2="10" y2="25" stroke="#ef4444" strokeWidth="4" strokeLinecap="round" />
      <line x1="10" y1="25" x2="25" y2="25" stroke="#ef4444" strokeWidth="4" strokeLinecap="round" />
      <line x1="25" y1="10" x2="25" y2="25" stroke="#ef4444" strokeWidth="4" strokeLinecap="round" />
      <rect x="12.5" y="12.5" width="10" height="10" rx="2" fill="#ef4444" opacity="0.4" />
      <line x1="25" y1="10" x2="40" y2="10" stroke="#3b82f6" strokeWidth="4" strokeLinecap="round" />
      <line x1="40" y1="10" x2="40" y2="25" stroke="#3b82f6" strokeWidth="4" strokeLinecap="round" />
      <rect x="27.5" y="12.5" width="10" height="10" rx="2" fill="#3b82f6" opacity="0.4" />
      {dots.map((d, i) => (
        <circle key={i} cx={d.x} cy={d.y} r="3" fill="#374151" />
      ))}
    </svg>
  );
}

function WhackAMoleIcon() {
  return (
    <svg viewBox="0 0 64 64" className="w-[78%] h-[78%]">
      {/* Mound */}
      <ellipse cx="30" cy="52" rx="24" ry="8" fill="#16a34a" />
      <ellipse cx="30" cy="48" rx="18" ry="6" fill="#4d7c0f" />
      {/* Hole */}
      <ellipse cx="30" cy="48" rx="12" ry="4" fill="#1c1917" />
      {/* Word card popping out */}
      <rect x="20" y="22" width="20" height="18" rx="3" fill="#ffffff" stroke="#374151" strokeWidth="1.5" />
      <circle cx="30" cy="31" r="5" fill="#34d399" />
      <rect x="23" y="37" width="14" height="2" rx="1" fill="#d1d5db" />
    </svg>
  );
}

function TreasureChestIcon() {
  return (
    <svg viewBox="0 0 64 64" className="h-[78%] w-[78%]" aria-hidden="true">
      <ellipse cx="32" cy="56" rx="25" ry="4" fill="#78350f" opacity=".22" />
      <path d="M10 28a22 18 0 0 1 44 0v7H10z" fill="#d97706" stroke="#78350f" strokeWidth="3" />
      <path d="M16 27a16 12 0 0 1 32 0" fill="none" stroke="#fcd34d" strokeWidth="3" />
      <rect x="8" y="31" width="48" height="23" rx="5" fill="#92400e" stroke="#451a03" strokeWidth="3" />
      <path d="M14 34v17m36-17v17" stroke="#fbbf24" strokeWidth="4" />
      <rect x="28" y="34" width="8" height="12" rx="3" fill="#facc15" stroke="#92400e" strokeWidth="2" />
      <path d="m32 4 3.4 7 7.7 1.1-5.6 5.4 1.3 7.6-6.8-3.6-6.8 3.6 1.3-7.6-5.6-5.4 7.7-1.1z" fill="#38bdf8" stroke="#fff" strokeWidth="1.5" />
    </svg>
  );
}

function PuppyIcon() {
  return (
    <svg viewBox="0 0 64 64" className="h-[78%] w-[78%]" aria-hidden="true">
      <path d="M17 20Q5 12 9 35q2 9 12 7M47 20q12-8 8 15-2 9-12 7" fill="#b86b24" stroke="#5c3a21" strokeWidth="3" />
      <circle cx="32" cy="29" r="20" fill="#e69d45" stroke="#5c3a21" strokeWidth="3" />
      <circle cx="24" cy="26" r="2.6" fill="#1e293b" />
      <circle cx="40" cy="26" r="2.6" fill="#1e293b" />
      <ellipse cx="32" cy="37" rx="12" ry="9" fill="#fff3d6" />
      <ellipse cx="32" cy="39" rx="5" ry="4" fill="#7f1d1d" />
      <ellipse cx="32" cy="34" rx="4" ry="2.8" fill="#1e293b" />
      <path d="M27 50q5 5 10 0" fill="none" stroke="#ef4444" strokeWidth="4" strokeLinecap="round" />
      <path d="M52 51l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#fbbf24" />
    </svg>
  );
}

function BoardGameIcon() {
  return (
    <svg viewBox="0 0 64 64" className="h-[78%] w-[78%]" aria-hidden="true">
      <path d="M9 49Q20 38 29 47t17-2q8-5 9-19M10 27q7-11 17-4t15-4q6-7 12-10" fill="none" stroke="#d6b88d" strokeWidth="8" strokeLinecap="round" />
      <path d="M9 49Q20 38 29 47t17-2q8-5 9-19M10 27q7-11 17-4t15-4q6-7 12-10" fill="none" stroke="#f5e6c8" strokeWidth="4" strokeLinecap="round" />
      {[{ x: 9, y: 49, c: '#ef4444' }, { x: 29, y: 47, c: '#3b82f6' }, { x: 47, y: 45, c: '#22c55e' }, { x: 55, y: 26, c: '#facc15' }, { x: 54, y: 9, c: '#a855f7' }].map((point) => (
        <circle key={`${point.x}-${point.y}`} cx={point.x} cy={point.y} r="5" fill={point.c} stroke="white" strokeWidth="2" />
      ))}
      <text x="54" y="12" textAnchor="middle" fontSize="7" fontWeight="bold" fill="#fff">★</text>
    </svg>
  );
}

function OddOneOutIcon() {
  return (
    <svg viewBox="0 0 64 64" className="h-[78%] w-[78%]" aria-hidden="true">
      <rect x="7" y="7" width="21" height="21" rx="6" fill="#dbeafe" stroke="#60a5fa" strokeWidth="2" />
      <rect x="36" y="7" width="21" height="21" rx="6" fill="#dcfce7" stroke="#4ade80" strokeWidth="2" />
      <rect x="7" y="36" width="21" height="21" rx="6" fill="#fce7f3" stroke="#f472b6" strokeWidth="2" />
      <rect x="36" y="36" width="21" height="21" rx="6" fill="#fef3c7" stroke="#f59e0b" strokeWidth="2" />
      <circle cx="17.5" cy="17.5" r="5" fill="#3b82f6" />
      <circle cx="46.5" cy="17.5" r="5" fill="#22c55e" />
      <circle cx="17.5" cy="46.5" r="5" fill="#ec4899" />
      <path d="M42 47h9M46.5 42.5v9" stroke="#d97706" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

function BattleshipIcon() {
  return (
    <svg viewBox="0 0 64 64" className="h-[78%] w-[78%]" aria-hidden="true">
      <path d="M7 46c5-4 9 4 14 0s9 4 14 0 9 4 14 0 7 0 8-1v9H7z" fill="#7dd3fc" />
      <path d="M9 34h46l-6 10H16z" fill="#0284c7" stroke="#164e63" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M20 34v-9h24v9M27 25v-7h10v7M32 18v-6" fill="#cbd5e1" stroke="#334155" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M7 49c5-4 9 4 14 0s9 4 14 0 9 4 14 0 7 0 8-1" fill="none" stroke="#0284c7" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

function FishingIcon() {
  return (
    <svg viewBox="0 0 64 64" className="h-[78%] w-[78%]" aria-hidden="true">
      <path d="M7 49c8-4 14 4 22 0s14-4 28 0v9H7z" fill="#38bdf8" />
      <path d="M8 48c8-4 14 4 22 0s14-4 27 0" fill="none" stroke="#0284c7" strokeWidth="3" strokeLinecap="round" />
      <path d="M10 40Q10 10 43 9" fill="none" stroke="#a16207" strokeWidth="4" strokeLinecap="round" />
      <path d="M43 9v20q0 7 6 7t5-5" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" />
      <ellipse cx="39" cy="50" rx="9" ry="5" fill="#fb923c" />
      <path d="m31 50-6-4v8z" fill="#f97316" />
      <circle cx="43" cy="49" r="1.3" fill="#1e293b" />
    </svg>
  );
}

function DressUpIcon() {
  return (
    <svg viewBox="0 0 64 64" className="h-[78%] w-[78%]" aria-hidden="true">
      <path d="M17 19Q10 10 17 7q7 3 8 10M47 19Q54 10 47 7q-7 3-8 10" fill="#facc15" stroke="#46324b" strokeWidth="2.5" />
      <path d="M32 12C14 12 8 23 9 38q1 18 23 18t23-18C56 23 50 12 32 12z" fill="#2dd4bf" stroke="#46324b" strokeWidth="3" />
      <path d="M26 30h12" stroke="#46324b" strokeWidth="3" />
      {[20, 44].map((x) => (
        <g key={x} transform={`translate(${x} 30)`}>
          <path d="M0-12 3.4-4 12-3 5.5 3 7 11 0 7-7 11-5.5 3-12-3-3.4-4z" fill="#ec4899" stroke="#46324b" strokeWidth="2" strokeLinejoin="round" />
          <path d="M0-7 2-2.5 7-2 3 1.5 4 6 0 4-4 6-3 1.5-7-2-2-2.5z" fill="#fde047" />
        </g>
      ))}
      <path d="M25 46q7 7 14 0" fill="none" stroke="#46324b" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

function SundaeIcon() {
  return (
    <svg viewBox="0 0 64 64" className="h-[78%] w-[78%]" aria-hidden="true">
      <path d="M19 38h26L32 60z" fill="#eab676" stroke="#78350f" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="m23 43 14 10m-9-12 12 8m-14-2 9-6m-7 11 14-10" stroke="#b7793f" strokeWidth="1.5" />
      <path d="M17 37c-2-10 5-18 15-18s17 8 15 18q-4 5-8 1-3 5-7 0-4 5-7 0-4 4-8-1z" fill="#f9a8d4" stroke="#374151" strokeWidth="2.5" />
      <path d="M19 29q2-9 13-10 11 1 13 10-4 3-7 0-3 5-6 0-3 5-6 0-3 3-7 0z" fill="#7c4a35" />
      <circle cx="32" cy="16" r="5" fill="#ef4444" stroke="#374151" strokeWidth="2" />
      <path d="M32 11q1-5 6-6" fill="none" stroke="#16a34a" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function ActivitiesGrid({ onClose, onLaunchSpinner, onLaunchMemory, onLaunchTicTacToe, onLaunchConnectFour, onLaunchDice, onLaunchDots, onLaunchBattleship, onLaunchWhackAMole, onLaunchHiddenTreasure, onLaunchFeedPuppy, onLaunchBoardGame, onLaunchOddOneOut, onLaunchFishing, onLaunchDressUp, onLaunchSundae }: Props) {
  const gridSpaceRef = useRef<HTMLDivElement>(null);
  const [gridLayout, setGridLayout] = useState({ columns: 5, tileSize: 44 });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const ACTIVITIES: Activity[] = [
    { name: 'Memory', icon: <MemoryIcon />, launch: onLaunchMemory },
    { name: 'Spinner', icon: <SpinnerIcon />, launch: onLaunchSpinner },
    { name: 'Dice', icon: <DiceIcon />, launch: onLaunchDice },
    { name: 'Tic Tac Toe', icon: <TicTacToeIcon />, launch: onLaunchTicTacToe },
    { name: 'Connect 4', icon: <ConnectFourIcon />, launch: onLaunchConnectFour },
    { name: 'Dots and Boxes', icon: <DotsAndBoxesIcon />, launch: onLaunchDots },
    { name: 'Battleship', icon: <BattleshipIcon />, launch: onLaunchBattleship },
    { name: 'Board Game', icon: <BoardGameIcon />, launch: onLaunchBoardGame },
    { name: 'Odd One Out', icon: <OddOneOutIcon />, launch: onLaunchOddOneOut },
    { name: 'Whack a Mole', icon: <WhackAMoleIcon />, launch: onLaunchWhackAMole },
    { name: 'Hidden Treasure', icon: <TreasureChestIcon />, launch: onLaunchHiddenTreasure },
    { name: 'Feed the Puppy', icon: <PuppyIcon />, launch: onLaunchFeedPuppy },
    { name: 'Fishing', icon: <FishingIcon />, launch: onLaunchFishing },
    { name: 'Dress Up Studio', icon: <DressUpIcon />, launch: onLaunchDressUp },
    { name: 'Ice Cream Sundae', icon: <SundaeIcon />, launch: onLaunchSundae },
  ];

  const activityCount = ACTIVITIES.length;
  useEffect(() => {
    const space = gridSpaceRef.current;
    if (!space) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const gap = 8;
      let best = { columns: 5, tileSize: 0 };
      for (let columns = 1; columns <= 5; columns += 1) {
        const rows = Math.ceil(activityCount / columns);
        const tileSize = Math.min((width - gap * (columns - 1)) / columns, (height - gap * (rows - 1)) / rows);
        if (tileSize >= best.tileSize) best = { columns, tileSize };
      }
      setGridLayout({ columns: best.columns, tileSize: Math.max(44, Math.floor(best.tileSize)) });
    });
    observer.observe(space);
    return () => observer.disconnect();
  }, [activityCount]);

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex flex-col">
      <header className="shrink-0 px-4 py-3 flex items-center justify-between border-b border-white/10">
        <div>
          <h2 className="text-white font-bold text-lg">Activities</h2>
        </div>
        <button
          onClick={onClose}
          className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
          title="Close"
        >
          <X className="w-5 h-5" />
        </button>
      </header>

      <div className="flex-1 min-h-0 p-4 sm:p-6">
        <div ref={gridSpaceRef} className="flex h-full w-full overflow-auto">
          <div className="m-auto grid shrink-0 gap-2" style={{ gridTemplateColumns: `repeat(${gridLayout.columns}, ${gridLayout.tileSize}px)` }}>
            {ACTIVITIES.map((activity) => {
              const playable = Boolean(activity.launch);
              return (
                <button
                  key={activity.name}
                  onClick={activity.launch}
                  disabled={!playable}
                  className="group relative flex aspect-square min-h-0 min-w-0 flex-col text-left bg-white rounded-xl overflow-hidden shadow-lg ring-1 ring-gray-200 transition-all duration-200 disabled:cursor-default enabled:hover:shadow-xl enabled:hover:scale-[1.03] enabled:active:scale-[0.98]"
                >
                  <div className="relative flex min-h-0 flex-1 items-center justify-center w-full">
                    <div className="relative flex items-center justify-center h-full max-w-full aspect-square">{activity.icon}</div>
                  </div>
                  <div className="w-full px-1 pb-1 text-center">
                    <h3 className="text-[10px] sm:text-sm font-bold text-gray-800 leading-tight">{activity.name}</h3>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
