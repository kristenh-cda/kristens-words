import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, RotateCcw, X } from 'lucide-react';
import type { Mode } from '@/data/words';
import { DataPillWidget } from '@/components/DataPillWidget';
import { GameTargetImage, GameWordCard, GameWordPicker, type GameTarget } from '@/components/games/GameWordPicker';

type Props = {
  mode: Mode;
  onClose: () => void;
};

type Player = { name: string; emoji: string; position: number };
type BoardTile = { x: number; y: number };
type Phase = 'roll' | 'move' | 'over';

const ANIMAL_EMOJIS = ['🐶', '🐱', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐸', '🐵', '🐷', '🐮', '🐧', '🐤', '🦄', '🐢', '🦋', '🐙', '🦖'];

const PATH: BoardTile[] = [
  { x: 8, y: 84 }, { x: 17, y: 77 }, { x: 27, y: 84 }, { x: 38, y: 86 },
  { x: 49, y: 78 }, { x: 60, y: 84 }, { x: 72, y: 85 }, { x: 83, y: 76 },
  { x: 90, y: 62 }, { x: 81, y: 50 }, { x: 69, y: 54 }, { x: 57, y: 47 },
  { x: 45, y: 53 }, { x: 33, y: 47 }, { x: 21, y: 53 }, { x: 11, y: 42 },
  { x: 16, y: 26 }, { x: 28, y: 19 }, { x: 41, y: 25 }, { x: 54, y: 17 },
  { x: 68, y: 23 }, { x: 85, y: 18 },
];

const COLORS = [
  { id: 'red', name: 'Red', bg: '#ef4444', border: '#b91c1c' },
  { id: 'blue', name: 'Blue', bg: '#3b82f6', border: '#1d4ed8' },
  { id: 'green', name: 'Green', bg: '#22c55e', border: '#15803d' },
  { id: 'yellow', name: 'Yellow', bg: '#facc15', border: '#ca8a04' },
  { id: 'purple', name: 'Purple', bg: '#a855f7', border: '#7e22ce' },
  { id: 'orange', name: 'Orange', bg: '#f97316', border: '#c2410c' },
];

const INITIAL_PLAYERS: Player[] = [
  { name: 'Player 1', emoji: '🐰', position: 0 },
  { name: 'Player 2', emoji: '🦊', position: 0 },
];

function pathCurve(points: BoardTile[]): string {
  let path = `M ${points[0].x} ${points[0].y}`;
  for (let index = 0; index < points.length - 1; index++) {
    const p0 = points[Math.max(0, index - 1)];
    const p1 = points[index];
    const p2 = points[index + 1];
    const p3 = points[Math.min(points.length - 1, index + 2)];
    path += ` C ${p1.x + (p2.x - p0.x) / 6} ${p1.y + (p2.y - p0.y) / 6}, ${p2.x - (p3.x - p1.x) / 6} ${p2.y - (p3.y - p1.y) / 6}, ${p2.x} ${p2.y}`;
  }
  return path;
}

function nextTileForColor(position: number, colorIndex: number): number {
  for (let index = position + 1; index < PATH.length - 1; index++) {
    if ((index - 1) % COLORS.length === colorIndex) return index;
  }
  return PATH.length - 1;
}

export function BoardGame({ mode, onClose }: Props) {
  const [targets, setTargets] = useState<GameTarget[]>([]);
  const [started, setStarted] = useState(false);
  const [wordsPerTurn, setWordsPerTurn] = useState(1);
  const [players, setPlayers] = useState<Player[]>(INITIAL_PLAYERS);
  const [playerSetup, setPlayerSetup] = useState(true);
  const [firstPlayer, setFirstPlayer] = useState(0);
  const [currentPlayer, setCurrentPlayer] = useState(0);
  const [phase, setPhase] = useState<Phase>('roll');
  const [rolledColor, setRolledColor] = useState<number | null>(null);
  const [targetTile, setTargetTile] = useState<number | null>(null);
  const [rolling, setRolling] = useState(false);
  const [drag, setDrag] = useState<{ pointerId: number; x: number; y: number } | null>(null);
  const [cardTarget, setCardTarget] = useState<GameTarget | null>(null);
  const [winner, setWinner] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);
  const [tries, setTries] = useState(0);
  const [showData, setShowData] = useState(true);
  const [pillLeft, setPillLeft] = useState(false);
  const tileRefs = useRef<(HTMLDivElement | null)[]>([]);
  const dragPointer = useRef<number | null>(null);
  const rollInterval = useRef<number | null>(null);
  const connectedPath = useMemo(() => pathCurve(PATH), []);

  useEffect(() => () => {
    if (rollInterval.current !== null) window.clearInterval(rollInterval.current);
  }, []);

  const reset = () => {
    if (rollInterval.current !== null) {
      window.clearInterval(rollInterval.current);
      rollInterval.current = null;
    }
    setTargets([]);
    setStarted(false);
    setPlayers(INITIAL_PLAYERS);
    setPlayerSetup(true);
    setFirstPlayer(0);
    setCurrentPlayer(0);
    setPhase('roll');
    setRolledColor(null);
    setTargetTile(null);
    setCardTarget(null);
    setWinner(null);
    setRolling(false);
    setCorrect(0);
    setTries(0);
  };

  const roll = () => {
    if (phase !== 'roll' || rolling) return;
    setRolling(true);
    let ticks = 0;
    rollInterval.current = window.setInterval(() => {
      ticks += 1;
      if (ticks < 15) {
        setRolledColor(Math.floor(Math.random() * COLORS.length));
        return;
      }

      if (rollInterval.current !== null) {
        window.clearInterval(rollInterval.current);
        rollInterval.current = null;
      }
      const colorIndex = Math.floor(Math.random() * COLORS.length);
      setRolledColor(colorIndex);
      setTargetTile(nextTileForColor(players[currentPlayer].position, colorIndex));
      setPhase('move');
      setRolling(false);
    }, 75);
  };

  const completeMove = (tileIndex: number) => {
    setPlayers((current) => current.map((player, index) => index === currentPlayer ? { ...player, position: tileIndex } : player));
    const finished = tileIndex === PATH.length - 1;
    if (finished) {
      setWinner(currentPlayer);
      setPhase('over');
      return;
    }
    if (targets.length) {
      setCardTarget(targets[(tileIndex - 1) % targets.length]);
    } else {
      setCurrentPlayer((index) => (index + 1) % players.length);
      setRolledColor(null);
      setTargetTile(null);
      setPhase('roll');
    }
  };

  useEffect(() => {
    if (!drag) return;
    const onMove = (event: PointerEvent) => {
      if (event.pointerId === dragPointer.current) setDrag({ pointerId: event.pointerId, x: event.clientX, y: event.clientY });
    };
    const onUp = (event: PointerEvent) => {
      if (event.pointerId !== dragPointer.current) return;
      dragPointer.current = null;
      setDrag(null);
      if (targetTile === null) return;
      const rect = tileRefs.current[targetTile]?.getBoundingClientRect();
      if (!rect) return;
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      if (Math.hypot(event.clientX - centerX, event.clientY - centerY) < Math.max(rect.width, rect.height) * 1.05) {
        completeMove(targetTile);
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [drag, targetTile, players, currentPlayer, targets]);

  const dismissCard = () => {
    setCardTarget(null);
    setCurrentPlayer((index) => (index + 1) % players.length);
    setRolledColor(null);
    setTargetTile(null);
    setPhase('roll');
  };

  if (!started) {
    return (
      <GameWordPicker
        mode={mode}
        title="Color Path Board Game"
        onSelect={(selected, count) => {
          setTargets(selected);
          setStarted(true);
          setWordsPerTurn(count);
          setPlayers(INITIAL_PLAYERS);
          setPlayerSetup(true);
          setFirstPlayer(0);
          setCurrentPlayer(0);
          setPhase('roll');
          setWinner(null);
          setCorrect(0);
          setTries(0);
        }}
        onClose={onClose}
        onPlayWithoutWords={() => { setTargets([]); setStarted(true); }}
      />
    );
  }

  if (playerSetup) {
    return (
      <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
        <section className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
          <header className="flex items-center justify-between border-b border-gray-200 px-5 py-4 sm:px-6">
            <div>
              <h2 className="font-bold text-gray-900">Customize players</h2>
              <p className="text-sm text-gray-500">Choose names and cute animal characters.</p>
            </div>
            <button onClick={onClose} aria-label="Close player setup" className="flex h-9 w-9 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100"><X className="h-5 w-5" /></button>
          </header>
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
            {players.map((player, index) => (
              <section key={index} className={`rounded-2xl border-2 p-4 ${firstPlayer === index ? 'border-indigo-300 bg-indigo-50/50' : 'border-gray-200'}`}>
                <div className="mb-3 flex items-center gap-3">
                  <span className="text-4xl" aria-hidden="true">{player.emoji}</span>
                  <label className="min-w-0 flex-1">
                    <span className="mb-1 block text-xs font-semibold text-gray-500">Player {index + 1} name</span>
                    <input
                      type="text"
                      maxLength={20}
                      value={player.name}
                      onChange={(event) => setPlayers((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, name: event.target.value } : item))}
                      placeholder={`Player ${index + 1}`}
                      className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setFirstPlayer(index)}
                    aria-pressed={firstPlayer === index}
                    className={`self-end rounded-lg px-3 py-2 text-xs font-semibold ${firstPlayer === index ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                  >
                    {firstPlayer === index ? 'Goes first' : 'Go first'}
                  </button>
                </div>
                <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10">
                  {ANIMAL_EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setPlayers((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, emoji } : item))}
                      aria-label={`Player ${index + 1}: ${emoji}`}
                      aria-pressed={player.emoji === emoji}
                      className={`flex aspect-square items-center justify-center rounded-lg text-xl transition hover:bg-indigo-100 ${player.emoji === emoji ? 'bg-indigo-100 ring-2 ring-indigo-400' : 'bg-gray-50'}`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </div>
          <footer className="flex items-center justify-between border-t border-gray-200 bg-gray-50 px-5 py-4 sm:px-6">
            <button onClick={() => { setTargets([]); setStarted(false); setPlayerSetup(true); }} className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100">Back</button>
            <button
              onClick={() => { setCurrentPlayer(firstPlayer); setPlayerSetup(false); setPhase('roll'); }}
              className="rounded-xl bg-gray-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-gray-800"
            >
              Start game
            </button>
          </footer>
        </section>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col overflow-hidden text-slate-800">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ background: 'linear-gradient(180deg,#bae6fd 0%,#e0f2fe 22%,#bbf7d0 24%,#86efac 58%,#4ade80 100%)' }}
      />
      <style>{`
        @keyframes board-confetti-fall { to { transform: translateY(110vh) rotate(720deg); opacity: 0; } }
      `}</style>
      <header className="relative z-20 mx-2 mt-2 flex shrink-0 items-center justify-between gap-2 rounded-3xl border border-white/60 bg-white/80 px-2 py-2 shadow-md backdrop-blur-sm sm:mx-4 sm:mt-3 sm:px-5">
        {players.map((player, index) => (
          <div key={player.name} className={`flex items-center gap-1.5 rounded-2xl border-2 px-2 py-1.5 sm:gap-2 sm:px-3 ${currentPlayer === index ? (index === 0 ? 'border-indigo-500 bg-indigo-50' : 'border-rose-500 bg-rose-50') : 'border-transparent opacity-60'}`}>
            <span className="text-2xl sm:text-3xl">{player.emoji}</span>
            <span className="hidden text-xs font-extrabold text-slate-600 sm:inline">{player.name}</span>
          </div>
        ))}
        <div className="flex min-w-0 flex-1 items-center justify-center gap-2 sm:gap-3">
          <button
            onClick={roll}
            disabled={phase !== 'roll' || rolling}
            aria-label="Roll color die"
            className={`h-12 w-12 shrink-0 rounded-xl border-4 border-white shadow-lg transition-[background-color,transform,box-shadow] duration-75 disabled:cursor-default sm:h-14 sm:w-14 ${rolling ? 'z-10' : 'hover:scale-105 active:scale-95'}`}
            style={{
              backgroundColor: rolledColor === null ? '#f1f5f9' : COLORS[rolledColor].bg,
              boxShadow: rolling ? '0 0 0 4px rgba(255,255,255,.65), 0 0 18px rgba(59,130,246,.45)' : undefined,
            }}
          >
            {rolledColor === null && <span className="text-[9px] font-black uppercase tracking-wide text-slate-500">Roll</span>}
          </button>
          <div className="hidden min-w-0 sm:block">
            <div className="truncate text-sm font-bold">{phase === 'roll' ? `${players[currentPlayer].name}'s turn` : `Move to ${targetTile === PATH.length - 1 ? 'Finish' : COLORS[rolledColor ?? 0].name}`}</div>
            <div className="text-xs text-slate-500">{phase === 'roll' ? 'Tap the die to roll' : 'Drag your animal to the glowing spot'}</div>
          </div>
        </div>
        <div className="flex gap-1.5">
          <button onClick={reset} title="Choose words again" aria-label="Choose words again" className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 sm:h-10 sm:w-10"><ArrowLeft className="h-5 w-5" /></button>
          <button onClick={reset} title="Restart" aria-label="Restart" className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 sm:h-10 sm:w-10"><RotateCcw className="h-5 w-5" /></button>
          <button onClick={onClose} title="Exit" aria-label="Exit" className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 sm:h-10 sm:w-10"><X className="h-5 w-5" /></button>
        </div>
      </header>

      <main className="relative z-10 my-1 min-h-0 flex-1 p-2">
        <div className="relative h-full w-full overflow-hidden">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full">
            <path d="M0 24 Q24 17 52 23 T100 20 L100 100 L0 100Z" fill="#86efac" />
            <path d="M0 39 Q32 31 66 38 T100 35 L100 100 L0 100Z" fill="#6ee7b7" opacity=".7" />
            <path d={connectedPath} fill="none" stroke="#d6b88d" strokeWidth="5.2" strokeLinecap="round" strokeLinejoin="round" />
            <path d={connectedPath} fill="none" stroke="#f5e6c8" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {PATH.map((point, index) => {
            const color = index === 0 || index === PATH.length - 1 ? null : COLORS[(index - 1) % COLORS.length];
            const target = index > 0 && index < PATH.length - 1 ? targets[(index - 1) % targets.length] : null;
            const active = phase === 'move' && targetTile === index;
            return (
              <div
                key={index}
                ref={(element) => { tileRefs.current[index] = element; }}
                data-tile-index={index}
                className={`absolute z-10 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-b-4 shadow-md sm:h-16 sm:w-16 ${active ? 'z-20 ring-4 ring-white ring-offset-2 ring-offset-slate-900 scale-110' : ''}`}
                style={{ left: `${point.x}%`, top: `${point.y}%`, backgroundColor: color?.bg ?? (index === 0 ? '#cbd5e1' : '#fbbf24'), borderBottomColor: color?.border ?? (index === 0 ? '#94a3b8' : '#d97706') }}
              >
                {target && <GameTargetImage target={target} className="h-[72%] w-[72%] drop-shadow-sm" />}
              </div>
            );
          })}
          {players.map((player, index) => {
            const point = PATH[player.position];
            const isActive = index === currentPlayer && phase === 'move' && !cardTarget;
            const offset = players.length > 1 && players[0].position === players[1].position
              ? index === 0 ? -2.4 : 2.4
              : 0;
            const isDragging = index === currentPlayer && drag !== null;
            return (
              <button
                key={player.name}
                type="button"
                aria-label={`Move ${player.name}`}
                disabled={!isActive || !!drag}
                onPointerDown={(event) => {
                  if (!isActive) return;
                  event.preventDefault();
                  dragPointer.current = event.pointerId;
                  setDrag({ pointerId: event.pointerId, x: event.clientX, y: event.clientY });
                }}
                className={`absolute z-30 -translate-x-1/2 -translate-y-1/2 touch-none text-[4.5rem] drop-shadow-md sm:text-[5.5rem] ${isActive ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'}`}
                style={{ left: `${point.x + offset}%`, top: `${point.y - 2}%`, opacity: isDragging ? 0 : 1 }}
              >
                <span className={isActive ? 'inline-block animate-bounce' : 'inline-block'}>{player.emoji}</span>
              </button>
            );
          })}
        </div>
      </main>

      {drag && (
        <div className="pointer-events-none fixed z-[90] -translate-x-1/2 -translate-y-1/2 text-[4.5rem] drop-shadow-xl sm:text-[5.5rem]" style={{ left: drag.x, top: drag.y }}>
          {players[currentPlayer].emoji}
        </div>
      )}
      <DataPillWidget
        correct={correct}
        tries={tries}
        dockedLeft={pillLeft}
        onToggleSide={() => setPillLeft((current) => !current)}
        visible={showData}
        onToggleVisible={() => setShowData((current) => !current)}
      />
      {cardTarget && (
        <GameWordCard
          target={cardTarget}
          targets={targets}
          wordsPerTurn={wordsPerTurn}
          onClose={dismissCard}
          onCorrect={() => { setCorrect((value) => value + 1); dismissCard(); }}
          onTryAgain={() => { setTries((value) => value + 1); dismissCard(); }}
        />
      )}
      {phase === 'over' && winner !== null && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            {Array.from({ length: 64 }, (_, index) => (
              <span
                key={index}
                className="absolute -top-4 h-3 w-2 rounded-sm"
                style={{
                  left: `${(index * 47) % 100}%`,
                  backgroundColor: ['#fbbf24', '#f43f5e', '#38bdf8', '#34d399', '#c084fc', '#fb923c'][index % 6],
                  animation: `board-confetti-fall ${2.4 + (index % 7) * 0.22}s ${(index % 9) * 0.12}s linear forwards`,
                }}
              />
            ))}
          </div>
          <div className="w-full max-w-sm rounded-3xl border-2 border-amber-200 bg-white p-8 text-center shadow-2xl">
            <div className="mb-3 text-6xl">{players[winner].emoji}</div>
            <h2 className="mb-2 text-3xl font-bold text-slate-800">{players[winner].name} Wins!</h2>
            <p className="mb-6 font-semibold text-slate-500">Reached the finish line first!</p>
            <button onClick={() => { setPlayers(INITIAL_PLAYERS); setPlayerSetup(true); setFirstPlayer(0); setCurrentPlayer(0); setPhase('roll'); setWinner(null); setRolledColor(null); setTargetTile(null); }} className="w-full rounded-2xl bg-emerald-500 py-3 font-bold text-white hover:bg-emerald-600">Play again</button>
            <button onClick={reset} className="mt-2 w-full rounded-2xl bg-slate-100 py-3 text-sm font-bold text-slate-700 hover:bg-slate-200">Choose new words</button>
          </div>
        </div>
      )}
    </div>
  );
}
