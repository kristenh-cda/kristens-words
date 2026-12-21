import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Gem,
  ImageOff,
  Minus,
  PlayCircle,
  RotateCcw,
  Shuffle as ShuffleIcon,
  X,
} from 'lucide-react';
import { createPortal } from 'react-dom';
import {
  findCategory,
  findSubcategory,
  slugifyWord,
  type Mode,
  type SelectableSource,
  type SoundCategory,
} from '@/data/words';
import { DataPillWidget } from '@/components/DataPillWidget';
import { FlashcardImage } from '@/components/FlashcardImage';
import { GameWordCard, WordsPerTurn } from '@/components/games/GameWordPicker';
import { MixedModePicker } from '@/components/MixedModePicker';
import { r2ImagePaths, rememberSuccess } from '@/lib/images';
import { formatWordDisplay } from '@/lib/formatters';

type Props = {
  mode: Mode;
  onClose: () => void;
};

type Target = {
  key: string;
  word: string;
  category: SoundCategory;
  subId: string;
  groupId: string | null;
  label: string;
};

type ChestSkin = {
  body: string;
  shadow: string;
  lid: string;
  highlight: string;
  trim: string;
};

type RevealPhase = 'opening' | 'growing' | 'ready';
type ChestTarget = Target | null;

const BOX_COUNT_OPTIONS = [9, 12, 15] as const;
const CHEST_SKINS: ChestSkin[] = [
  { body: '#92400e', shadow: '#451a03', lid: '#b45309', highlight: '#fbbf24', trim: '#fcd34d' },
  { body: '#6d28d9', shadow: '#3b0764', lid: '#7c3aed', highlight: '#c4b5fd', trim: '#fde047' },
  { body: '#047857', shadow: '#022c22', lid: '#059669', highlight: '#6ee7b7', trim: '#a7f3d0' },
  { body: '#0369a1', shadow: '#082f49', lid: '#0284c7', highlight: '#7dd3fc', trim: '#e2e8f0' },
  { body: '#be123c', shadow: '#4c0519', lid: '#e11d48', highlight: '#fda4af', trim: '#fef08a' },
  { body: '#334155', shadow: '#0f172a', lid: '#475569', highlight: '#cbd5e1', trim: '#38bdf8' },
  { body: '#c2410c', shadow: '#431407', lid: '#ea580c', highlight: '#fdba74', trim: '#fed7aa' },
  { body: '#be185d', shadow: '#500724', lid: '#db2777', highlight: '#f9a8d4', trim: '#ffffff' },
  { body: '#0f766e', shadow: '#042f2e', lid: '#0d9488', highlight: '#5eead4', trim: '#fcd34d' },
  { body: '#312e81', shadow: '#1e1b4b', lid: '#3730a3', highlight: '#a5b4fc', trim: '#c084fc' },
];

function shuffled<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function TargetImage({ target, className = '' }: { target: Target; className?: string }) {
  const sub = useMemo(() => findSubcategory(target.category, target.subId), [target]);
  const plan = useMemo(
    () => r2ImagePaths(target.word, target.category, sub, target.groupId),
    [target, sub],
  );
  const imageRef = useRef<HTMLImageElement>(null);
  const [stage, setStage] = useState(0);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setStage(0);
    setReady(false);
    setFailed(false);
  }, [plan]);

  const attempt = plan.attempts[Math.min(stage, plan.attempts.length - 1)];
  useEffect(() => {
    const image = imageRef.current;
    if (image?.complete && image.naturalWidth > 0) setReady(true);
  }, [attempt?.url]);

  const noImage = !attempt || attempt.stage === 'placeholder' || attempt.stage === 'icon' || failed;
  if (noImage) {
    return (
      <div className={`flex items-center justify-center text-gray-300 ${className}`} aria-label={`No image for ${target.word}`}>
        <ImageOff className="h-10 w-10" aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      key={attempt.url}
      ref={imageRef}
      src={attempt.url ?? undefined}
      alt={target.word}
      loading="eager"
      decoding="async"
      onLoad={() => {
        setReady(true);
        if (attempt.stage !== 'placeholder' && attempt.stage !== 'icon') {
          rememberSuccess(plan.sound, plan.position, attempt.stage, plan.wordKey);
        }
      }}
      onError={() => {
        setReady(false);
        setStage((previous) => {
          const next = Math.min(previous + 1, plan.attempts.length - 1);
          if (next === previous) setFailed(true);
          return next;
        });
      }}
      className={`${className} object-contain transition-opacity duration-200 ${ready ? 'opacity-100' : 'opacity-0'}`}
    />
  );
}

function TreasureChest({
  index,
  target,
  opened,
  winner,
  disabled,
  hideTargetImage,
  imageTucked,
  onClick,
  buttonRef,
}: {
  index: number;
  target: ChestTarget;
  opened: boolean;
  winner: boolean;
  disabled: boolean;
  hideTargetImage: boolean;
  imageTucked: boolean;
  onClick: () => void;
  buttonRef: (button: HTMLButtonElement | null) => void;
}) {
  const skin = CHEST_SKINS[index % CHEST_SKINS.length];

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={opened ? `Chest ${index + 1}: ${target?.word ?? (winner ? 'treasure' : 'empty')}` : `Open chest ${index + 1}`}
      className={`treasure-chest-button relative overflow-visible p-1 transition-transform duration-200 focus-visible:outline focus-visible:outline-4 focus-visible:outline-amber-300 ${
        opened ? 'cursor-default' : 'cursor-pointer hover:-translate-y-1 hover:scale-105 active:scale-95'
      } ${disabled && !opened ? 'opacity-70' : ''}`}
    >
      <svg viewBox="0 0 160 132" className="absolute inset-0 z-0 h-full w-full overflow-visible drop-shadow-md" aria-hidden="true">
        <ellipse cx="80" cy="122" rx="54" ry="7" fill="rgba(0,0,0,.4)" />
        <rect x="25" y="49" width="110" height="35" rx="7" fill="#17120e" stroke={skin.shadow} strokeWidth="3" />
        <rect x="30" y="53" width="100" height="25" rx="4" fill="#30241b" />
        <rect x="26" y="71" width="108" height="48" rx="8" fill={skin.body} stroke={skin.shadow} strokeWidth="3" />
        <line x1="28" y1="96" x2="132" y2="96" stroke={skin.shadow} strokeWidth="2.5" opacity=".5" />
        <rect x="34" y="72" width="10" height="46" fill={skin.trim} stroke={skin.shadow} strokeWidth="1.5" />
        <rect x="116" y="72" width="10" height="46" fill={skin.trim} stroke={skin.shadow} strokeWidth="1.5" />
      </svg>

      {target && opened && !hideTargetImage && (
        <div
          className="pointer-events-none absolute z-[1]"
          style={{
            left: imageTucked ? '31%' : '24%',
            top: imageTucked ? '35%' : '25%',
            width: imageTucked ? '38%' : '52%',
            height: imageTucked ? '20%' : '50%',
          }}
        >
          <TargetImage key={target.key} target={target} className="h-full w-full" />
        </div>
      )}

      {winner && opened && (
        <div className="pointer-events-none absolute left-[36%] top-[-12%] z-[1] flex h-[52%] w-[28%] items-center justify-center" aria-hidden="true">
          <Gem className="treasure-prize-gem h-full w-full fill-cyan-300 text-sky-700" />
        </div>
      )}

      {winner && opened && (
        <div className="pointer-events-none absolute inset-0 z-[3] overflow-visible" aria-hidden="true">
          {Array.from({ length: 24 }, (_, tokenIndex) => {
            const angle = (tokenIndex / 24) * Math.PI * 2;
            const x = 50 + Math.cos(angle) * 44;
            const y = 42 + Math.sin(angle) * 32;
            return (
              <span
                key={tokenIndex}
                className="treasure-token absolute"
                style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${(tokenIndex % 8) * 55}ms` }}
              >
                {tokenIndex % 2 === 0 ? (
                  <Gem className="h-7 w-7 fill-sky-300 text-white drop-shadow" />
                ) : (
                  <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-amber-200 bg-amber-400 text-xs font-black text-amber-900 shadow">
                    $
                  </span>
                )}
              </span>
            );
          })}
        </div>
      )}

      <svg viewBox="0 0 160 132" className="pointer-events-none absolute inset-0 z-[2] h-full w-full overflow-visible" aria-hidden="true">
        <g
          style={{
            transformOrigin: '80px 70px',
            transform: opened ? 'translate(-8px,-43px) rotate(-30deg) scaleY(.78)' : 'none',
            transition: 'transform 420ms cubic-bezier(.34,1.56,.64,1)',
          }}
        >
          <path d="M24 69V50c0-14 25-22 56-22s56 8 56 22v19z" fill={skin.lid} stroke={skin.shadow} strokeWidth="3" />
          <path d="M32 50c2-9 22-15 48-15s46 6 48 15" fill="none" stroke={skin.highlight} strokeWidth="4" strokeLinecap="round" opacity=".75" />
          <rect x="22" y="63" width="116" height="9" rx="4" fill={skin.trim} stroke={skin.shadow} strokeWidth="1.5" />
          <rect x="68" y="56" width="24" height="22" rx="6" fill={skin.trim} stroke={skin.shadow} strokeWidth="2" />
          <circle cx="80" cy="65" r="3.5" fill={skin.shadow} />
          <path d="M78 66h4l1 6h-6z" fill={skin.shadow} />
        </g>
      </svg>
    </button>
  );
}

export function HiddenTreasureGame({ mode, onClose }: Props) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [boxCount, setBoxCount] = useState<number>(BOX_COUNT_OPTIONS[0]);
  const [pool, setPool] = useState<Target[]>([]);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [wordsPerTurn, setWordsPerTurn] = useState(1);
  const [noWords, setNoWords] = useState(false);
  const [chestTargets, setChestTargets] = useState<ChestTarget[] | null>(null);
  const [treasureIndex, setTreasureIndex] = useState<number | null>(null);
  const [openedChests, setOpenedChests] = useState<Set<number>>(new Set());
  const [revealIndex, setRevealIndex] = useState<number | null>(null);
  const [revealPhase, setRevealPhase] = useState<RevealPhase | null>(null);
  const [anchorRect, setAnchorRect] = useState<DOMRect | null>(null);
  const [correct, setCorrect] = useState(0);
  const [tries, setTries] = useState(0);
  const [foundTreasure, setFoundTreasure] = useState(false);
  const [showData, setShowData] = useState(true);
  const [pillLeft, setPillLeft] = useState(false);
  const chestRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const timers = useRef<number[]>([]);
  const targetCount = boxCount - 1;

  useEffect(() => () => timers.current.forEach(window.clearTimeout), []);

  const schedule = (callback: () => void, delay: number) => {
    const timer = window.setTimeout(callback, delay);
    timers.current.push(timer);
  };

  const setWordPool = (sources: SelectableSource[]) => {
    const seen = new Set<string>();
    const targets: Target[] = [];
    for (const source of sources) {
      const category = findCategory(source.categoryId);
      if (!category) continue;
      for (const word of source.words) {
        const key = slugifyWord(word);
        if (seen.has(key)) continue;
        seen.add(key);
        targets.push({
          key,
          word,
          category,
          subId: source.subId,
          groupId: source.groupId,
          label: source.groupLabel ? `${source.subLabel} ${source.groupLabel}` : source.subLabel,
        });
      }
    }
    setPool(targets);
    setPicked(new Set());
    setStep(3);
  };

  const beginGame = (withoutWords = noWords) => {
    const selected = pool.filter((target) => picked.has(target.key));
    if (!withoutWords && selected.length < Math.max(targetCount, wordsPerTurn)) return;
    const arranged = withoutWords
      ? Array<ChestTarget>(boxCount).fill(null)
      : shuffled<ChestTarget>([...selected.slice(0, targetCount), null]);
    setChestTargets(arranged);
    setTreasureIndex(withoutWords ? Math.floor(Math.random() * boxCount) : arranged.findIndex((target) => target === null));
    setNoWords(withoutWords);
    setOpenedChests(new Set());
    setRevealIndex(null);
    setRevealPhase(null);
    setCorrect(0);
    setTries(0);
    setFoundTreasure(false);
    setStep(4);
  };

  const randomPick = () => {
    setPicked(new Set(shuffled(pool).slice(0, targetCount * wordsPerTurn).map((target) => target.key)));
  };

  const resetToStep1 = () => {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
    setStep(1);
    setNoWords(false);
    setPool([]);
    setPicked(new Set());
    setChestTargets(null);
    setTreasureIndex(null);
    setOpenedChests(new Set());
    setRevealIndex(null);
    setRevealPhase(null);
    setAnchorRect(null);
    setCorrect(0);
    setTries(0);
    setFoundTreasure(false);
  };

  const openChest = (index: number) => {
    if (revealIndex !== null || openedChests.has(index)) return;
    const target = chestTargets?.[index];
    setOpenedChests((current) => new Set(current).add(index));
    if (index === treasureIndex) {
      setFoundTreasure(true);
      return;
    }
    if (!target) return;
    const chest = chestRefs.current[index];
    if (!chest) return;
    setAnchorRect(chest.getBoundingClientRect());
    setRevealIndex(index);
    setRevealPhase('opening');
    schedule(() => setRevealPhase('growing'), 420);
    schedule(() => setRevealPhase('ready'), 940);
  };

  const closeReveal = () => {
    setRevealIndex(null);
    setRevealPhase(null);
    setAnchorRect(null);
  };

  const scoreChest = (wasCorrect: boolean) => {
    if (wasCorrect) setCorrect((value) => value + 1);
    else setTries((value) => value + 1);
    closeReveal();
  };

  const startNewRound = () => {
    beginGame(noWords);
  };

  const selectedCount = pool.reduce((count, target) => count + Number(picked.has(target.key)), 0);
  const activeTarget = revealIndex !== null ? chestTargets?.[revealIndex] : null;

  if (step === 1) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
        <div className="flex max-h-[90vh] w-full max-w-3xl flex-col rounded-2xl bg-white shadow-2xl">
          <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
            <div className="flex items-center gap-2">
              <Gem className="h-5 w-5 text-gray-700" />
              <h2 className="text-lg font-bold text-gray-900">Hidden Treasure</h2>
            </div>
            <button
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100"
              title="Close"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-6">
            <h3 className="mb-3 text-sm font-bold text-gray-700">How many treasure boxes?</h3>
            <div className="grid grid-cols-3 gap-3">
              {BOX_COUNT_OPTIONS.map((count) => (
                <button
                  key={count}
                  onClick={() => setBoxCount(count)}
                  className={`rounded-xl border-2 p-4 text-center transition-all ${
                    boxCount === count
                      ? 'border-gray-900 bg-gray-900 text-white'
                      : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <div className="text-2xl font-black">{count}</div>
                  <div className="text-xs opacity-70">boxes</div>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between rounded-b-2xl border-t border-gray-200 bg-gray-50 px-6 py-4">
            <span className="text-sm text-gray-500">
              {boxCount} boxes · {targetCount} target words + treasure
            </span>
            <button
              onClick={() => setStep(2)}
              className="rounded-xl bg-gray-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-gray-800"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (step === 2) {
    return (
      <div className="fixed inset-0 z-50">
        <MixedModePicker
          mode={mode}
          heading="Hidden Treasure"
          subheading="Select the sounds and positions for your treasure game."
          startLabel="Choose words"
          onStart={(_words, sources) => setWordPool(sources)}
          onClose={() => setStep(1)}
          secondaryAction={{ label: 'Play without target words', onClick: () => beginGame(true) }}
        />
      </div>
    );
  }

  if (step === 3) {
    const chosenTargets = pool;
    const poolHasEnoughWords = chosenTargets.length >= targetCount;
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
        <div className="flex max-h-[90vh] w-full max-w-3xl flex-col rounded-2xl bg-white shadow-2xl">
          <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
            <div className="flex items-center gap-2">
              <Gem className="h-5 w-5 text-gray-700" />
              <h2 className="text-lg font-bold text-gray-900">Hidden Treasure</h2>
            </div>
            <button
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-1 rounded-lg px-4 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-4">
            <WordsPerTurn value={wordsPerTurn} onChange={(count) => {
              setWordsPerTurn(count);
              setPicked((current) => new Set([...current].slice(0, targetCount * count)));
            }} />
            {selectedCount >= Math.max(targetCount, wordsPerTurn) && selectedCount < targetCount * wordsPerTurn && (
              <p className="mb-2 text-sm text-amber-700">Words will repeat across turns; each turn still uses different words.</p>
            )}
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-gray-700">
                Pick {targetCount} to {targetCount * wordsPerTurn} words <span className="font-normal text-gray-400">({selectedCount} selected)</span>
              </h3>
              <button
                onClick={randomPick}
                disabled={!poolHasEnoughWords}
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ShuffleIcon className="h-3.5 w-3.5" />
                Random
              </button>
            </div>
            {!poolHasEnoughWords && (
              <p className="mb-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                The selected lists contain fewer than {targetCount} unique words. Go back and choose additional lists.
              </p>
            )}
            <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-6">
              {chosenTargets.map((target) => {
                const on = picked.has(target.key);
                return (
                  <button
                    key={target.key}
                    onClick={() =>
                      setPicked((previous) => {
                        const next = new Set(previous);
                        if (next.has(target.key)) next.delete(target.key);
                        else if (next.size < targetCount * wordsPerTurn) next.add(target.key);
                        return next;
                      })
                    }
                    aria-pressed={on}
                    className={`relative overflow-hidden rounded-lg border-2 transition-all ${
                      on ? 'border-green-500 ring-2 ring-green-300' : 'border-gray-100 hover:border-gray-300'
                    }`}
                  >
                    <div className="aspect-square bg-gray-50">
                      <FlashcardImage
                        word={target.word}
                        category={target.category}
                        subId={target.subId}
                        groupId={target.groupId}
                      />
                    </div>
                    <span className="block truncate px-1 py-0.5 text-center text-[10px] leading-tight text-gray-500">
                      {formatWordDisplay(target.word, target.category.id, target.subId)}
                    </span>
                    {on && (
                      <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-green-500 text-white shadow">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-b-2xl border-t border-gray-200 bg-gray-50 px-6 py-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500">
                {selectedCount === 0
                  ? 'Tap cards to add words to the chests'
                  : `${selectedCount} target words selected`}
              </span>
              <button
                onClick={() => beginGame(false)}
                disabled={selectedCount < Math.max(targetCount, wordsPerTurn)}
                className="flex items-center gap-2 rounded-xl bg-gray-900 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <PlayCircle className="h-4 w-4" />
                Begin
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-white text-gray-900">
      <style>{`
        @keyframes treasure-confetti-fall {
          0% { opacity: 1; transform: translateY(-12vh) rotate(0deg) scale(1); }
          100% { opacity: 0; transform: translateY(105vh) rotate(620deg) scale(.65); }
        }
        @keyframes treasure-token-pop {
          0% { opacity: 0; transform: translateY(8px) scale(.1) rotate(-30deg); }
          18% { opacity: 1; transform: translateY(-10px) scale(1.3) rotate(20deg); }
          72% { opacity: 1; transform: translateY(-22px) scale(1) rotate(120deg); }
          100% { opacity: 0; transform: translateY(38px) scale(.5) rotate(240deg); }
        }
        @keyframes treasure-prize-gem-pop {
          0% { opacity: 0; transform: translateY(24px) scale(.12); }
          65% { opacity: 1; transform: translateY(-6px) scale(1.16); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes treasure-prize-gem-glow {
          from { filter: drop-shadow(0 0 7px rgba(34, 211, 238, .8)) drop-shadow(0 0 14px rgba(14, 165, 233, .55)); }
          to { filter: drop-shadow(0 0 12px rgba(34, 211, 238, 1)) drop-shadow(0 0 24px rgba(14, 165, 233, .95)); }
        }
        .treasure-confetti-piece { animation: treasure-confetti-fall 4s ease-in forwards; }
        .treasure-token { animation: treasure-token-pop 4.2s cubic-bezier(.2,.8,.2,1) forwards; }
        .treasure-prize-gem {
          animation: treasure-prize-gem-pop 700ms cubic-bezier(.2,.8,.2,1) both, treasure-prize-gem-glow 1.2s ease-in-out 700ms infinite alternate;
          filter: drop-shadow(0 0 7px rgba(34, 211, 238, .95)) drop-shadow(0 0 16px rgba(14, 165, 233, .75));
        }
        .treasure-chest-grid {
          display: grid;
          align-items: center;
          justify-items: center;
          gap: clamp(.25rem, 1.2vw, 1.25rem);
          width: 100%;
          height: 100%;
          min-height: 0;
        }
        .treasure-chest-position {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 100%;
          height: 100%;
          min-width: 0;
          min-height: 0;
        }
        .treasure-chest-button {
          width: min(100%, 30svh);
          max-width: 100%;
          max-height: 100%;
          aspect-ratio: 1.16;
        }
      `}</style>

      {foundTreasure && (
        <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden" aria-hidden="true">
          {Array.from({ length: 56 }, (_, index) => (
            <span
              key={index}
              className="treasure-confetti-piece absolute top-0 h-4 w-2.5 rounded-sm"
              style={{
                left: `${(index * 37) % 100}%`,
                backgroundColor: ['#fbbf24', '#f43f5e', '#38bdf8', '#34d399', '#c084fc'][index % 5],
                animationDelay: `${(index % 10) * 70}ms`,
              }}
            />
          ))}
        </div>
      )}

      <div className="absolute right-4 top-4 z-20 flex items-center gap-2">
        {foundTreasure && (
          <button
            onClick={startNewRound}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700 shadow-md transition-colors hover:bg-gray-50 active:scale-95"
            title="New round"
            aria-label="New round"
          >
            <RotateCcw className="h-5 w-5" />
          </button>
        )}
        <button
          onClick={resetToStep1}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700 shadow-md transition-colors hover:bg-gray-50 active:scale-95"
          title="Start over"
          aria-label="Start over"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <button
          onClick={onClose}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700 shadow-md transition-colors hover:bg-gray-50 active:scale-95"
          title="Exit"
          aria-label="Exit"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <main className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden px-2 pb-2 pt-14 sm:px-4 sm:pb-3 sm:pt-14">
        <div
          className="treasure-chest-grid"
          style={{
            gridTemplateColumns: `repeat(${boxCount / 3}, minmax(0, 1fr))`,
            gridTemplateRows: 'repeat(3, minmax(0, 1fr))',
          }}
        >
          {chestTargets?.map((target, index) => (
            <div key={index} className="treasure-chest-position relative">
              <TreasureChest
                index={index}
                target={target}
                opened={openedChests.has(index)}
                winner={index === treasureIndex}
                disabled={revealIndex !== null || foundTreasure}
                hideTargetImage={revealIndex === index && revealPhase !== 'opening'}
                imageTucked={revealIndex === index && revealPhase === 'opening'}
                buttonRef={(button) => { chestRefs.current[index] = button; }}
                onClick={() => openChest(index)}
              />
            </div>
          ))}
        </div>

        <DataPillWidget
          correct={correct}
          tries={tries}
          dockedLeft={pillLeft}
          onToggleSide={() => setPillLeft((current) => !current)}
          visible={showData}
          onToggleVisible={() => setShowData((current) => !current)}
        />
      </main>

      {revealIndex !== null && activeTarget && anchorRect && revealPhase === 'ready' && wordsPerTurn > 1 && (
        <GameWordCard target={activeTarget} targets={pool.filter((target) => picked.has(target.key))} wordsPerTurn={wordsPerTurn}
          onClose={closeReveal} onCorrect={() => scoreChest(true)} onTryAgain={() => scoreChest(false)} />
      )}
      {revealIndex !== null && activeTarget && anchorRect && revealPhase && (revealPhase !== 'ready' || wordsPerTurn === 1) &&
        createPortal(
          revealPhase === 'ready' ? (
            <div className="fixed inset-0 z-[100] flex flex-col bg-gray-900/30">
              <div className="flex min-h-0 flex-1 items-center justify-center p-4">
                <div className="relative flex w-full max-w-md flex-col overflow-hidden rounded-3xl bg-white shadow-xl ring-1 ring-gray-100">
                  <button
                    onClick={closeReveal}
                    className="absolute right-2 top-2 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white/90 text-gray-600 shadow-md transition-colors hover:bg-white active:scale-95"
                    title="Close"
                    aria-label="Close word card"
                  >
                    <X className="h-5 w-5" />
                  </button>
                  <div className="flex aspect-square max-h-[48svh] items-center justify-center overflow-hidden bg-white">
                    <div className="flex h-full w-full items-center justify-center p-4">
                      <TargetImage target={activeTarget} className="max-h-full max-w-full" />
                    </div>
                  </div>
                  <div className="shrink-0 px-6 py-3 text-center">
                    <h2 className="text-xl font-medium tracking-tight text-gray-800 sm:text-2xl">
                      {formatWordDisplay(activeTarget.word, activeTarget.category.id, activeTarget.subId)}
                    </h2>
                  </div>
                </div>
              </div>
              <div className="flex shrink-0 items-center justify-center gap-4 px-4 py-5">
                <button
                  onClick={() => scoreChest(true)}
                  className="flex h-14 w-14 items-center justify-center rounded-full bg-green-500 text-white shadow-lg transition-all hover:bg-green-600 active:scale-95"
                  title="Correct"
                  aria-label="Correct"
                >
                  <Check className="h-7 w-7" />
                </button>
                <button
                  onClick={() => scoreChest(false)}
                  className="flex h-14 w-14 items-center justify-center rounded-full bg-orange-500 text-white shadow-lg transition-all hover:bg-orange-600 active:scale-95"
                  title="Try again"
                  aria-label="Try again"
                >
                  <Minus className="h-7 w-7" />
                </button>
              </div>
            </div>
          ) : (
            <div className="pointer-events-none fixed inset-0 z-[100]" style={{ zIndex: 100 }}>
              <div
                className="fixed flex items-center justify-center overflow-hidden"
                style={
                  revealPhase === 'opening'
                    ? {
                        zIndex: 101,
                        left: anchorRect.left + anchorRect.width * 0.31,
                        top: anchorRect.top + anchorRect.height * 0.35,
                        width: anchorRect.width * 0.38,
                        height: anchorRect.height * 0.2,
                        transform: 'none',
                        opacity: 0,
                        transition: 'all 450ms cubic-bezier(.34,1.56,.64,1)',
                      }
                    : {
                        zIndex: 101,
                        left: '50%',
                        top: '50%',
                        width: 'min(88vw, 448px)',
                        height: 'min(48svh, 448px)',
                        transform: 'translate(-50%, -50%)',
                        opacity: 1,
                        transition: 'all 450ms cubic-bezier(.34,1.56,.64,1)',
                      }
                }
              >
                <TargetImage target={activeTarget} className="h-full w-full" />
              </div>
            </div>
          ),
          document.body,
        )}
    </div>
  );
}
