import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { Mode } from '@/data/words';
import { GameWordPicker, type GameTarget } from '@/components/games/GameWordPicker';
import { GameCards, pickRoundWords } from '@/components/games/GameCards';

type Props = {
  mode: Mode;
  onClose: () => void;
};

type TurnCue = {
  turnId: number;
  player: string;
  color: string;
  words: GameTarget[];
};

export function BattleshipGame({ mode, onClose }: Props) {
  const [targets, setTargets] = useState<GameTarget[]>([]);
  const [wordsPerTurn, setWordsPerTurn] = useState(1);
  const [turn, setTurn] = useState<TurnCue | null>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== iframeRef.current?.contentWindow) return;
      const data = event.data;
      if (data?.type === 'battleship-exit') {
        onClose();
        return;
      }
      if (data?.type !== 'battleship-turn' || !Number.isSafeInteger(data.turnId) ||
          typeof data.player !== 'string' || typeof data.color !== 'string' ||
          !/^#[0-9a-f]{6}$/i.test(data.color)) return;
      setTurn({
        turnId: data.turnId,
        player: data.player,
        color: data.color,
        words: pickRoundWords(targets, wordsPerTurn),
      });
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [onClose, targets, wordsPerTurn]);

  if (!targets.length) {
    return (
      <GameWordPicker
        mode={mode}
        title="Battleship"
        onClose={onClose}
        onSelect={(selected, count) => {
          setTargets(selected);
          setWordsPerTurn(count);
        }}
      />
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-sky-100">
      <iframe ref={iframeRef} title="Battleship game" src="/battleship.html?embedded=1" className="min-h-0 w-full flex-1 border-0" />
      {turn && (
        <div className="fixed inset-0 z-[80] flex flex-col gap-2 p-3 sm:p-5" style={{ backgroundColor: turn.color }}>
          <div className="flex shrink-0 items-center justify-between gap-3">
            <div className="min-w-0 rounded-full bg-white px-4 py-2 text-lg font-bold text-slate-900 shadow">
              <span className="break-words">{turn.player}&apos;s turn</span>
            </div>
            <button
              onClick={() => {
                iframeRef.current?.contentWindow?.postMessage({ type: 'battleship-resume', turnId: turn.turnId }, window.location.origin);
                setTurn(null);
              }}
              aria-label="Close round preview and play"
              title="Close and play"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-slate-700 shadow hover:bg-slate-100"
            >
              <X className="h-6 w-6" />
            </button>
          </div>
          <section aria-label={`${turn.player}'s flashcards`} className="mx-auto min-h-0 w-full max-w-6xl flex-1 overflow-hidden rounded-2xl bg-white p-2 shadow-xl sm:p-4">
            <GameCards words={turn.words} />
          </section>
        </div>
      )}
    </div>
  );
}
