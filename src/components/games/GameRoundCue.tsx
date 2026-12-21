import { X } from 'lucide-react';
import type { GameTarget } from '@/components/games/GameWordPicker';
import { GameCards } from '@/components/games/GameCards';
export { pickRoundWords } from '@/components/games/GameCards';

export function GameRoundCue({ words, onClose, belowHeader = false }: { words: GameTarget[]; onClose: () => void; belowHeader?: boolean }) {
  return (
    <div className={`fixed inset-x-0 bottom-0 z-[80] flex items-center justify-center bg-black/60 p-2 backdrop-blur-sm sm:p-4 ${belowHeader ? 'top-11' : 'top-0'}`}>
      <section className="relative flex h-full max-h-[92dvh] w-[min(96vw,72rem)] flex-col overflow-hidden rounded-2xl bg-white p-3 shadow-2xl sm:p-5">
        <button onClick={onClose} aria-label="Close round preview and play" title="Close and play" className="absolute right-1 top-1 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-gray-600 shadow-sm hover:bg-gray-100">
          <X className="h-6 w-6" />
        </button>
        <div className="min-h-0 flex-1 pt-9">
          <GameCards words={words} />
        </div>
      </section>
    </div>
  );
}
