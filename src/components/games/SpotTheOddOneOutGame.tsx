import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, X } from 'lucide-react';
import type { Mode } from '@/data/words';
import { GameWordPicker, type GameTarget } from '@/components/games/GameWordPicker';
import { GameRoundCue, pickRoundWords } from '@/components/games/GameRoundCue';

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

export function SpotTheOddOneOutGame({ mode, onClose }: Props) {
  const [phase, setPhase] = useState<Phase>('words');
  const [targets, setTargets] = useState<GameTarget[]>([]);
  const [wordsPerRound, setWordsPerRound] = useState(1);
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [gridSize, setGridSize] = useState<number>(12);
  const [roundWords, setRoundWords] = useState<GameTarget[]>([]);
  const [showRoundCue, setShowRoundCue] = useState(false);
  const [iframeReady, setIframeReady] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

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
        if (!targets.length) {
          sendToGame({ type: 'resume-round' });
          return;
        }
        setRoundWords(pickRoundWords(targets, wordsPerRound));
        setShowRoundCue(true);
      } else if (event.data?.type === 'close-game') {
        onClose();
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onClose, sendToGame, targets, wordsPerRound]);

  const resumeRound = () => {
    setShowRoundCue(false);
    sendToGame({ type: 'resume-round' });
  };

  if (phase === 'words') {
    return (
      <GameWordPicker
        mode={mode}
        title="Odd One Out"
        onSelect={(selected, count) => {
          setTargets(selected);
          setWordsPerRound(count);
          setPhase('settings');
        }}
        onClose={onClose}
        onPlayWithoutWords={() => { setTargets([]); setPhase('settings'); }}
      />
    );
  }

  if (phase === 'settings') {
    return (
      <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
        <section className="flex max-h-[92dvh] w-full max-w-md flex-col overflow-y-auto rounded-2xl bg-white shadow-2xl">
          <header className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
            <div>
              <h2 className="font-bold text-gray-900">Odd One Out</h2>
              <p className="text-sm text-gray-500">Choose your game settings.</p>
            </div>
            <button onClick={onClose} aria-label="Close settings" className="flex h-9 w-9 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100">
              <X className="h-5 w-5" />
            </button>
          </header>
          <div className="px-5 py-6">
            <h3 className="text-center text-sm font-semibold text-gray-700">Difficulty</h3>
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
              {targets.length ? `${targets.length} word${targets.length === 1 ? '' : 's'} selected.` : 'Playing without target words.'}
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
        title="Odd One Out game"
        src="/spot-the-odd-one-out.html?embedded=1"
        onLoad={() => setIframeReady(true)}
        className="h-full w-full border-0"
      />

      {showRoundCue && <GameRoundCue words={roundWords} onClose={resumeRound} belowHeader />}
    </div>
  );
}
