import { useEffect, useRef, useState } from 'react';
import { FlashcardView } from '@/components/FlashcardView';
import type { GameTarget } from '@/components/games/GameWordPicker';

export function pickRoundWords(targets: GameTarget[], count: number, first?: GameTarget): GameTarget[] {
  const distinct = new Map<string, GameTarget>();
  for (const target of targets) distinct.set(target.word.trim().toLowerCase(), target);
  if (first) distinct.set(first.word.trim().toLowerCase(), first);
  if (count > distinct.size) throw new Error('Not enough distinct words for this turn');
  const choices = [...distinct.values()].filter((target) => target.word.trim().toLowerCase() !== first?.word.trim().toLowerCase());
  for (let index = choices.length - 1; index > 0; index--) {
    const swap = Math.floor(Math.random() * (index + 1));
    [choices[index], choices[swap]] = [choices[swap], choices[index]];
  }
  return first ? [first, ...choices.slice(0, count - 1)] : choices.slice(0, count);
}

export function GameCards({ words }: { words: GameTarget[] }) {
  const gridRef = useRef<HTMLDivElement>(null);
  const [columns, setColumns] = useState(1);
  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const update = () => {
      let best = 1;
      let bestSize = 0;
      for (let cols = 1; cols <= words.length; cols++) {
        const rows = Math.ceil(words.length / cols);
        const size = Math.min(grid.clientWidth / cols, grid.clientHeight / rows);
        if (size > bestSize) { best = cols; bestSize = size; }
      }
      setColumns(best);
    };
    const observer = new ResizeObserver(update);
    observer.observe(grid);
    update();
    return () => observer.disconnect();
  }, [words.length]);
  return (
    <div ref={gridRef} className="grid h-full min-h-0 w-full gap-2 sm:gap-3" style={{
      gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
      gridTemplateRows: `repeat(${Math.ceil(words.length / columns)}, minmax(0, 1fr))`,
    }}>
      {words.map((target, index) => (
        <div key={target.key} className="flex min-h-0 min-w-0 flex-col [&_h2]:text-[clamp(0.65rem,2vw,1.25rem)] [&_h2]:leading-tight">
          <div className="min-h-0 flex-1">
            <FlashcardView slot={target} index={index} total={words.length} seen={false} fullscreen showCardCount={false} onSeen={() => {}} />
          </div>
        </div>
      ))}
    </div>
  );
}
