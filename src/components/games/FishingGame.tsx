import { useEffect, useRef, useState } from 'react';
import type { Mode } from '@/data/words';
import { GameWordPicker, type GameTarget } from '@/components/games/GameWordPicker';
import { GameRoundCue, pickRoundWords } from '@/components/games/GameRoundCue';

type Props = {
  mode: Mode;
  onClose: () => void;
};

export function FishingGame({ mode, onClose }: Props) {
  const [phase, setPhase] = useState<'words' | 'game'>('words');
  const [targets, setTargets] = useState<GameTarget[]>([]);
  const [wordsPerRound, setWordsPerRound] = useState(1);
  const [roundWords, setRoundWords] = useState<GameTarget[]>([]);
  const [showRoundCue, setShowRoundCue] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const handleMessage = (event: MessageEvent<{ type?: string }>) => {
      if (event.source !== iframeRef.current?.contentWindow || event.origin !== window.location.origin) return;
      if (event.data?.type === 'prepare-round') {
        if (!targets.length) {
          iframeRef.current?.contentWindow?.postMessage({ type: 'resume-round' }, window.location.origin);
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
  }, [onClose, targets, wordsPerRound]);

  if (phase === 'words') {
    return (
      <GameWordPicker
        mode={mode}
        title="Fishing"
        onSelect={(selected, count) => {
          setTargets(selected);
          setWordsPerRound(count);
          setPhase('game');
        }}
        onClose={onClose}
        onPlayWithoutWords={() => { setTargets([]); setPhase('game'); }}
      />
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-sky-300">
      <iframe
        ref={iframeRef}
        title="Fishing game"
        src="/fishing.html?embedded=1"
        onLoad={() => {
          if (!targets.length) {
            iframeRef.current?.contentWindow?.postMessage({ type: 'resume-round' }, window.location.origin);
            return;
          }
          setRoundWords(pickRoundWords(targets, wordsPerRound));
          setShowRoundCue(true);
        }}
        className="h-full w-full border-0"
      />
      {showRoundCue && (
        <GameRoundCue
          words={roundWords}
          onClose={() => {
            setShowRoundCue(false);
            iframeRef.current?.contentWindow?.postMessage({ type: 'resume-round' }, window.location.origin);
          }}
        />
      )}
    </div>
  );
}
