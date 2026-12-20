import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, X } from 'lucide-react';
import type { Mode } from '@/data/words';
import { formatWordDisplay } from '@/lib/formatters';
import { GameTargetImage, GameWordPicker, type GameTarget } from '@/components/games/GameWordPicker';

type Props = {
  mode: Mode;
  onClose: () => void;
};

type Phase = 'words' | 'settings' | 'game';
type Difficulty = 'easy' | 'medium' | 'hard';

const DIFFICULTIES: { id: Difficulty; label: string }[] = [
  { id: 'easy', label: 'Easy' },
  { id: 'medium', label: 'Medium' },
  { id: 'hard', label: 'Hard' },
];
const GRID_SIZES = [9, 12, 15, 20] as const;

function shuffled<T>(items: T[]): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

function pickRoundWords(targets: GameTarget[], count: number): GameTarget[] {
  const round: GameTarget[] = [];
  while (round.length < count) {
    round.push(...shuffled(targets).slice(0, count - round.length));
  }
  return round;
}

export function SpotTheOddOneOutGame({ mode, onClose }: Props) {
  const [phase, setPhase] = useState<Phase>('words');
  const [targets, setTargets] = useState<GameTarget[]>([]);
  const [wordsPerRound, setWordsPerRound] = useState(1);
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [gridSize, setGridSize] = useState<number>(12);
  const [roundWords, setRoundWords] = useState<GameTarget[]>([]);
  const [showRoundCue, setShowRoundCue] = useState(false);
  const [cueColumns, setCueColumns] = useState(1);
  const [iframeReady, setIframeReady] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const cueGridRef = useRef<HTMLDivElement>(null);

  const sendToGame = useCallback((message:
    | { type: 'start-game'; difficulty: Difficulty; gridSize: number }
    | { type: 'resume-round' }
  ) => {
    iframeRef.current?.contentWindow?.postMessage(message, window.location.origin);
  }, []);

  useEffect(() => {
    if (phase === 'game' && iframeReady) {
      sendToGame({ type: 'start-game', difficulty, gridSize });
    }
  }, [difficulty, gridSize, iframeReady, phase, sendToGame]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent<{ type?: string }>) => {
      if (event.source !== iframeRef.current?.contentWindow || event.origin !== window.location.origin) return;
      if (event.data?.type === 'prepare-round') {
        setRoundWords(pickRoundWords(targets, wordsPerRound));
        setShowRoundCue(true);
      } else if (event.data?.type === 'close-game') {
        onClose();
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onClose, targets, wordsPerRound]);

  useEffect(() => {
    if (!showRoundCue || !cueGridRef.current) return;
    const grid = cueGridRef.current;
    const updateColumns = () => {
      const cardWidth = 132;
      setCueColumns(Math.max(1, Math.min(roundWords.length, Math.floor(grid.clientWidth / cardWidth))));
    };
    const observer = new ResizeObserver(updateColumns);
    observer.observe(grid);
    updateColumns();
    return () => observer.disconnect();
  }, [roundWords.length, showRoundCue]);

  const resumeRound = () => {
    setShowRoundCue(false);
    sendToGame({ type: 'resume-round' });
  };

  if (phase === 'words') {
    return (
      <GameWordPicker
        mode={mode}
        title="Spot the Odd One Out"
        onSelect={(selected) => {
          setTargets(selected);
          setPhase('settings');
        }}
        onClose={onClose}
      />
    );
  }

  if (phase === 'settings') {
    return (
      <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
        <section className="flex max-h-[92dvh] w-full max-w-md flex-col overflow-y-auto rounded-2xl bg-white shadow-2xl">
          <header className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
            <div>
              <h2 className="font-bold text-gray-900">Spot the Odd One Out</h2>
              <p className="text-sm text-gray-500">Choose your game settings.</p>
            </div>
            <button onClick={onClose} aria-label="Close settings" className="flex h-9 w-9 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100">
              <X className="h-5 w-5" />
            </button>
          </header>
          <div className="px-5 py-6">
            <h3 className="text-center text-sm font-semibold text-gray-700">Words per round</h3>
            <div className="mt-3 grid grid-cols-5 gap-2">
              {Array.from({ length: 10 }, (_, index) => index + 1).map((count) => (
                <button
                  key={count}
                  type="button"
                  aria-pressed={wordsPerRound === count}
                  onClick={() => setWordsPerRound(count)}
                  className={`h-11 rounded-xl border-2 font-bold transition ${wordsPerRound === count ? 'border-violet-600 bg-violet-600 text-white shadow-md' : 'border-gray-200 bg-white text-gray-700 hover:border-violet-300'}`}
                >
                  {count}
                </button>
              ))}
            </div>
            <h3 className="mt-6 text-center text-sm font-semibold text-gray-700">Difficulty</h3>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {DIFFICULTIES.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={difficulty === option.id}
                  onClick={() => setDifficulty(option.id)}
                  className={`rounded-xl border-2 px-3 py-2.5 text-sm font-bold transition ${difficulty === option.id ? 'border-violet-600 bg-violet-600 text-white shadow-md' : 'border-gray-200 bg-white text-gray-700 hover:border-violet-300'}`}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <h3 className="mt-6 text-center text-sm font-semibold text-gray-700">Grid size</h3>
            <div className="mt-3 grid grid-cols-4 gap-2">
              {GRID_SIZES.map((size) => (
                <button
                  key={size}
                  type="button"
                  aria-pressed={gridSize === size}
                  onClick={() => setGridSize(size)}
                  className={`rounded-xl border-2 px-2 py-2.5 text-sm font-bold transition ${gridSize === size ? 'border-violet-600 bg-violet-600 text-white shadow-md' : 'border-gray-200 bg-white text-gray-700 hover:border-violet-300'}`}
                >
                  {size}
                </button>
              ))}
            </div>
            <p className="mt-4 text-center text-xs text-gray-500">
              {targets.length} word{targets.length === 1 ? '' : 's'} selected. Words may repeat in a preview if needed.
            </p>
          </div>
          <footer className="border-t border-gray-200 bg-gray-50 px-5 py-4">
            <button
              type="button"
              onClick={() => setPhase('game')}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 font-semibold text-white shadow hover:bg-violet-700"
            >
              <Play className="h-4 w-4" /> Begin
            </button>
          </footer>
        </section>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950">
      <iframe
        ref={iframeRef}
        title="Spot the Odd One Out game"
        src="/spot-the-odd-one-out.html?embedded=1"
        onLoad={() => setIframeReady(true)}
        className="h-full w-full border-0"
      />

      {showRoundCue && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-2 backdrop-blur-sm sm:p-4">
          <section className="relative flex h-[92dvh] w-[min(96vw,72rem)] flex-col overflow-hidden rounded-2xl bg-white p-3 shadow-2xl sm:p-5">
            <button onClick={resumeRound} aria-label="Close round preview and play" title="Close and play" className="absolute right-1 top-1 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-gray-600 shadow-sm hover:bg-gray-100">
              <X className="h-6 w-6" />
            </button>
            <div
              ref={cueGridRef}
              className="grid min-h-0 flex-1 gap-2 sm:gap-3"
              style={{
                gridTemplateColumns: `repeat(${cueColumns}, minmax(0, 1fr))`,
                gridTemplateRows: `repeat(${Math.ceil(roundWords.length / cueColumns)}, minmax(0, 1fr))`,
              }}
            >
                {roundWords.map((target, index) => (
                  <article key={`${target.key}-${index}`} className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                    <div className="min-h-0 flex-1 bg-gray-50 p-1.5 sm:p-2">
                      <GameTargetImage target={target} className="h-full w-full" />
                    </div>
                    <p className="shrink-0 truncate px-1 py-1 text-center text-xs font-semibold text-gray-800 sm:text-sm">
                      {formatWordDisplay(target.word, target.category.id, target.subId)}
                    </p>
                  </article>
                ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
