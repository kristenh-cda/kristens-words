import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ImageOff, Minus, PlayCircle, Shuffle, Undo2, X } from 'lucide-react';
import { categories, findCategory, findSubcategory, languageCategories, type Mode, type SelectableSource, type SoundCategory } from '@/data/words';
import { FlashcardImage } from '@/components/FlashcardImage';
import { MixedModePicker } from '@/components/MixedModePicker';
import { formatWordDisplay } from '@/lib/formatters';
import { r2ImagePaths, rememberSuccess } from '@/lib/images';
import { GameCards, pickRoundWords } from '@/components/games/GameCards';

export type GameTarget = {
  key: string;
  word: string;
  category: SoundCategory;
  subId: string;
  groupId: string | null;
};

export function WordsPerTurn({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  return (
    <label className="mb-3 flex shrink-0 items-center gap-3 text-sm font-semibold text-gray-700">
      Words per turn
      <select value={value} onChange={(event) => onChange(Number(event.target.value))} className="rounded-lg border border-gray-300 bg-white px-3 py-1.5">
        {Array.from({ length: 12 }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1}</option>)}
      </select>
      <span className="font-normal text-gray-500">Select at least {value} different words.</span>
    </label>
  );
}

type Props = {
  mode: Mode;
  title: string;
  requiredCount?: number;
  onSelect: (targets: GameTarget[], wordsPerTurn: number) => void;
  onPlayWithoutWords?: () => void;
  onClose: () => void;
};

function categoryForSource(source: SelectableSource): SoundCategory {
  return findCategory(source.categoryId) ?? categories[0] ?? languageCategories[0];
}

export function GameTargetImage({ target, className = '' }: { target: GameTarget; className?: string }) {
  const sub = useMemo(() => findSubcategory(target.category, target.subId), [target]);
  const plan = useMemo(() => r2ImagePaths(target.word, target.category, sub, target.groupId), [target, sub]);
  const [stage, setStage] = useState(0);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setStage(0);
    setFailed(false);
  }, [plan]);
  const attempt = plan.attempts[Math.min(stage, plan.attempts.length - 1)];
  if (!attempt?.url || failed) {
    return <div className={`flex items-center justify-center text-gray-300 ${className}`}><ImageOff className="h-10 w-10" /></div>;
  }
  return (
    <img
      key={attempt.url}
      src={attempt.url}
      alt={target.word}
      loading="eager"
      className={`${className} object-contain`}
      onLoad={() => rememberSuccess(plan.sound, plan.position, attempt.stage, plan.wordKey)}
      onError={() => setStage((previous) => {
        const next = Math.min(previous + 1, plan.attempts.length - 1);
        if (next === previous) setFailed(true);
        return next;
      })}
    />
  );
}

export function GameWordCard({
  target,
  targets,
  wordsPerTurn = 1,
  onClose,
  onCancel,
  onCorrect,
  onTryAgain,
}: {
  target: GameTarget;
  targets?: GameTarget[];
  wordsPerTurn?: number;
  onClose: () => void;
  onCancel?: () => void;
  onCorrect: () => void;
  onTryAgain: () => void;
}) {
  const [words] = useState(() => pickRoundWords(targets ?? [target], wordsPerTurn, target));
  return createPortal(
    <div className="fixed inset-0 z-[100] flex flex-col bg-gray-900/30">
      <div className="flex min-h-0 flex-1 items-center justify-center p-4">
        <div className="relative h-full w-full max-w-6xl pt-10">
          {onCancel && <button onClick={onCancel} aria-label="Undo move" title="Undo move" className="absolute left-2 top-1 z-10 flex h-9 items-center justify-center gap-1 rounded-full bg-white px-3 text-sm font-medium text-gray-600 shadow-md"><Undo2 className="h-5 w-5" /> Undo</button>}
          <button onClick={onClose} aria-label="Close word card" className="absolute right-2 top-2 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white/90 text-gray-600 shadow-md hover:bg-white">
            <X className="h-5 w-5" />
          </button>
          <GameCards words={words} />
        </div>
      </div>
      <div className="flex shrink-0 items-center justify-center gap-4 px-4 py-5">
        <button onClick={onCorrect} aria-label="Correct" className="flex h-14 w-14 items-center justify-center rounded-full bg-green-500 text-white shadow-lg hover:bg-green-600">
          <Check className="h-7 w-7" />
        </button>
        <button onClick={onTryAgain} aria-label="Try again" className="flex h-14 w-14 items-center justify-center rounded-full bg-orange-500 text-white shadow-lg hover:bg-orange-600">
          <Minus className="h-7 w-7" />
        </button>
      </div>
    </div>,
    document.body,
  );
}

export function GameWordPicker({ mode, title, requiredCount, onSelect, onPlayWithoutWords, onClose }: Props) {
  const [step, setStep] = useState<'lists' | 'words'>('lists');
  const [pool, setPool] = useState<GameTarget[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [wordsPerTurn, setWordsPerTurn] = useState(1);
  const maxSelection = requiredCount === undefined ? Infinity : requiredCount * wordsPerTurn;
  const minSelection = Math.max(requiredCount ?? 1, wordsPerTurn);

  const selectedTargets = useMemo(
    () => pool.filter((target) => selected.has(target.key)),
    [pool, selected],
  );

  const setWordPool = (words: string[], sources: SelectableSource[]) => {
    const seen = new Set<string>();
    const targets: GameTarget[] = [];
    for (const source of sources) {
      for (const word of source.words) {
        if (!words.includes(word)) continue;
        const key = word.trim().toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        targets.push({
          key,
          word,
          category: categoryForSource(source),
          subId: source.subId,
          groupId: source.groupId,
        });
      }
    }
    setPool(targets);
    setSelected(new Set(requiredCount === undefined ? targets.map((target) => target.key) : []));
    setStep('words');
  };

  const toggleWord = (key: string) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else if (next.size < maxSelection) next.add(key);
      return next;
    });
  };

  const randomPick = () => {
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    const count = requiredCount === undefined ? shuffled.length : maxSelection;
    setSelected(new Set(shuffled.slice(0, count).map((target) => target.key)));
  };

  const canStart = selectedTargets.length >= minSelection && selectedTargets.length <= maxSelection;

  if (step === 'lists') {
    return (
      <MixedModePicker
        mode={mode}
        heading={title}
        subheading="Choose the word lists to use in this game."
        onStart={setWordPool}
        onClose={onClose}
        secondaryAction={onPlayWithoutWords ? { label: 'Play without target words', onClick: onPlayWithoutWords } : undefined}
      />
    );
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <section className="flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <header className="flex items-center justify-between border-b border-gray-200 px-5 py-3 sm:px-6">
          <div>
            <h2 className="font-bold text-gray-900">{title}</h2>
            <p className="text-sm text-gray-500">
              {requiredCount === undefined ? 'Choose words for the game.' : `Choose ${requiredCount} to ${maxSelection} words.`}
              {' '}({selectedTargets.length} selected)
            </p>
          </div>
          <button onClick={onClose} aria-label="Close word picker" className="flex h-9 w-9 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100">
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex min-h-0 flex-1 flex-col px-4 py-3 sm:px-6">
          <WordsPerTurn value={wordsPerTurn} onChange={(count) => {
              setWordsPerTurn(count);
              if (requiredCount !== undefined) setSelected((current) => new Set([...current].slice(0, requiredCount * count)));
            }} />
          <div className="mb-3 flex shrink-0 items-center justify-between">
            <button onClick={() => setStep('lists')} className="rounded-lg px-3 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-100">
              Back to lists
            </button>
            <button onClick={requiredCount === undefined && selected.size === pool.length ? () => setSelected(new Set()) : randomPick} className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-sm font-semibold text-sky-700 hover:bg-sky-100 disabled:opacity-40">
              <Shuffle className="h-4 w-4" /> {requiredCount ? `Random ${Math.min(maxSelection, pool.length)}` : selected.size === pool.length && pool.length > 0 ? 'Unselect all' : 'Select all'}
            </button>
          </div>
          {requiredCount !== undefined && selectedTargets.length >= minSelection && selectedTargets.length < maxSelection && (
            <p className="mb-2 text-sm text-amber-700">Words will repeat across turns; each turn still uses different words.</p>
          )}
          <div className="min-h-0 flex-1 overflow-y-auto">
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-7 lg:grid-cols-8">
              {pool.map((target) => {
                const active = selected.has(target.key);
                const disabled = !active && selected.size >= maxSelection;
                return (
                  <button
                    key={target.key}
                    onClick={() => toggleWord(target.key)}
                    disabled={disabled}
                    aria-pressed={active}
                    className={`relative overflow-hidden rounded-lg border-2 transition-all ${active ? 'border-green-500 ring-2 ring-green-200' : 'border-gray-100 hover:border-gray-300'} ${disabled ? 'cursor-not-allowed opacity-35' : ''}`}
                  >
                    <div className="aspect-square bg-gray-50">
                      <FlashcardImage word={target.word} category={target.category} subId={target.subId} groupId={target.groupId} />
                    </div>
                    <span className="block truncate px-1 py-1 text-center text-[10px] leading-tight text-gray-600">
                      {formatWordDisplay(target.word, target.category.id, target.subId)}
                    </span>
                    {active && <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-green-500 text-white"><Check className="h-3 w-3" /></span>}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        <footer className="flex items-center justify-between border-t border-gray-200 bg-gray-50 px-5 py-3 sm:px-6">
          <span className="text-sm text-gray-500">
            {`${selectedTargets.length} selected`}
          </span>
          <button
            onClick={() => onSelect(selectedTargets, wordsPerTurn)}
            disabled={!canStart}
            className="inline-flex items-center gap-2 rounded-xl bg-gray-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <PlayCircle className="h-4 w-4" /> Start game
          </button>
        </footer>
      </section>
    </div>
  );
}
