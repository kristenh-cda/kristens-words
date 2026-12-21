import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { Mode } from '@/data/words';
import { GameWordPicker, type GameTarget } from '@/components/games/GameWordPicker';
import { GameRoundCue, pickRoundWords } from '@/components/games/GameRoundCue';

type Props = {
  mode: Mode;
  game: 'dress-up' | 'sundae';
  onClose: () => void;
};

export function CreativeActivityGame({ mode, game, onClose }: Props) {
  const [targets, setTargets] = useState<GameTarget[]>([]);
  const [started, setStarted] = useState(false);
  const [wordsPerTurn, setWordsPerTurn] = useState(1);
  const [words, setWords] = useState<GameTarget[] | null>(null);
  const [waiting, setWaiting] = useState(false);
  const iframe = useRef<HTMLIFrameElement>(null);
  const delay = useRef<number | null>(null);

  useEffect(() => {
    const handleMessage = (event: MessageEvent<{ type?: string }>) => {
      if (event.origin !== location.origin || event.source !== iframe.current?.contentWindow ||
          event.data?.type !== 'activity-drop' || !targets.length) return;
      setWords(pickRoundWords(targets, wordsPerTurn));
      setWaiting(true);
    };
    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
      if (delay.current !== null) window.clearTimeout(delay.current);
    };
  }, [targets, wordsPerTurn]);

  const title = game === 'dress-up' ? 'Dress Up Studio' : 'Ice Cream Sundae';
  if (!started) {
    return <GameWordPicker mode={mode} title={title} onClose={onClose} onSelect={(selected, count) => {
      setTargets(selected);
      setWordsPerTurn(count);
      setStarted(true);
    }} onPlayWithoutWords={() => setStarted(true)} />;
  }

  return (
    <div className="fixed inset-0 z-50 bg-white">
      <iframe ref={iframe} title={title} src={`/${game === 'dress-up' ? 'dress-up-studio' : 'ice-cream-sundae'}.html${targets.length ? '?embedded=1' : ''}`} className="h-full w-full border-0" />
      <button onClick={onClose} aria-label={`Exit ${title}`} className="absolute right-3 top-3 z-10 rounded-full bg-white p-2 text-slate-700 shadow-lg">
        <X className="h-5 w-5" />
      </button>
      {waiting && !words && <div className="absolute inset-0 z-20" />}
      {words && <GameRoundCue words={words} onClose={() => {
        setWords(null);
        iframe.current?.contentWindow?.postMessage({ type: 'resume-activity-drop' }, location.origin);
        delay.current = window.setTimeout(() => {
          setWaiting(false);
          delay.current = null;
        }, 330);
      }} />}
    </div>
  );
}
