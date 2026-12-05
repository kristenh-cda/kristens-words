import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, RotateCcw, X } from 'lucide-react';
import type { Mode } from '@/data/words';
import { DataPillWidget } from '@/components/DataPillWidget';
import { GameTargetImage, GameWordCard, GameWordPicker, type GameTarget } from '@/components/games/GameWordPicker';

type Props = {
  mode: Mode;
  onClose: () => void;
};

type FoodItem = { name: string; emoji: string };
const FOOD_OPTIONS: FoodItem[] = [
  { name: 'apple', emoji: '🍎' }, { name: 'banana', emoji: '🍌' }, { name: 'carrot', emoji: '🥕' },
  { name: 'cheese', emoji: '🧀' }, { name: 'cookie', emoji: '🍪' }, { name: 'donut', emoji: '🍩' },
  { name: 'strawberry', emoji: '🍓' }, { name: 'watermelon', emoji: '🍉' }, { name: 'pretzel', emoji: '🥨' },
  { name: 'corn', emoji: '🌽' }, { name: 'cherries', emoji: '🍒' }, { name: 'orange', emoji: '🍊' },
  { name: 'peach', emoji: '🍑' }, { name: 'bread', emoji: '🍞' }, { name: 'pancakes', emoji: '🥞' },
  { name: 'cupcake', emoji: '🧁' }, { name: 'peanuts', emoji: '🥜' }, { name: 'blueberries', emoji: '🫐' },
  { name: 'broccoli', emoji: '🥦' }, { name: 'avocado', emoji: '🥑' },
];

function chooseFoods(): FoodItem[] {
  const shuffled = [...FOOD_OPTIONS];
  for (let index = shuffled.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled.slice(0, 10);
}

export function FeedThePuppyGame({ mode, onClose }: Props) {
  const [targets, setTargets] = useState<GameTarget[]>([]);
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [consumed, setConsumed] = useState<Set<string>>(new Set());
  const [fedCount, setFedCount] = useState(0);
  const [dragging, setDragging] = useState<GameTarget | null>(null);
  const [cardTarget, setCardTarget] = useState<GameTarget | null>(null);
  const [correct, setCorrect] = useState(0);
  const [tries, setTries] = useState(0);
  const [showData, setShowData] = useState(true);
  const [pillLeft, setPillLeft] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const mouthRef = useRef<SVGGraphicsElement | null>(null);
  const dragRef = useRef<{ target: GameTarget; pointerId: number } | null>(null);
  const dragElementRef = useRef<HTMLButtonElement | null>(null);

  const reset = () => {
    setTargets([]);
    setFoods([]);
    setConsumed(new Set());
    setFedCount(0);
    setDragging(null);
    setCardTarget(null);
    setCorrect(0);
    setTries(0);
    setCelebrating(false);
  };

  useEffect(() => {
    if (!dragging) return;
    const onMove = (event: PointerEvent) => {
      if (event.pointerId !== dragRef.current?.pointerId) return;
      const element = dragElementRef.current;
      if (element) {
        element.style.left = `${event.clientX}px`;
        element.style.top = `${event.clientY}px`;
      }
    };
    const onUp = (event: PointerEvent) => {
      if (event.pointerId !== dragRef.current?.pointerId) return;
      const target = dragRef.current?.target;
      const element = dragElementRef.current;
      dragRef.current = null;
      dragElementRef.current = null;
      if (element) {
        element.style.left = '';
        element.style.top = '';
        element.style.width = '';
        element.style.height = '';
      }
      setDragging(null);
      const mouth = mouthRef.current?.getBoundingClientRect();
      if (!target || !mouth) return;
      const centerX = mouth.left + mouth.width / 2;
      const centerY = mouth.top + mouth.height / 2;
      if (Math.hypot(event.clientX - centerX, event.clientY - centerY) < Math.max(mouth.width, mouth.height) * 0.9) {
        setConsumed((current) => new Set(current).add(target.key));
        setCardTarget(target);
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
  }, [dragging]);

  const finishCard = () => {
    if (!cardTarget) return;
    setCardTarget(null);
    setFedCount((count) => Math.min(count + 1, 10));
    if (consumed.size === 10) setCelebrating(true);
  };

  if (targets.length === 0) {
    return (
      <GameWordPicker
        mode={mode}
        title="Feed the Puppy"
        requiredCount={10}
        onSelect={(selected) => {
          setTargets(selected);
          setFoods(chooseFoods());
          setConsumed(new Set());
          setFedCount(0);
          setCorrect(0);
          setTries(0);
          setCelebrating(false);
        }}
        onClose={onClose}
      />
    );
  }

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-gradient-to-b from-sky-300 via-sky-200 to-emerald-200 text-slate-800">
      <style>{`
        @keyframes puppy-tail-wag { 0%,100% { transform: rotate(-12deg); } 50% { transform: rotate(18deg); } }
        @keyframes puppy-breathe { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
        @keyframes puppy-dance { 0%,100% { transform: rotate(-5deg); } 50% { transform: rotate(5deg); } }
        @keyframes puppy-confetti { to { transform: translateY(110vh) rotate(620deg); opacity: 0; } }
        .puppy-tail-wag { transform-origin: 178px 178px; animation: puppy-tail-wag .35s ease-in-out infinite; }
        .puppy-breathe { animation: puppy-breathe 1.5s ease-in-out infinite; }
        .puppy-dance { animation: puppy-dance .55s ease-in-out infinite; transform-origin: 50% 100%; }
        .puppy-frozen *, .puppy-frozen { animation-play-state: paused !important; }
      `}</style>
      <div className="absolute right-3 top-3 z-30 flex gap-2">
        <button onClick={reset} aria-label="Choose words again" title="Choose words again" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/80 bg-white text-gray-700 shadow-md hover:bg-gray-50">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <button onClick={onClose} aria-label="Exit Feed the Puppy" title="Exit" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/80 bg-white text-gray-700 shadow-md hover:bg-gray-50">
          <X className="h-5 w-5" />
        </button>
      </div>

      <main className="relative flex h-full flex-col items-center justify-between gap-2 px-3 pb-3 pt-16 sm:flex-row sm:justify-center sm:gap-0 sm:px-8 sm:pt-12">
        <section className={`relative flex min-h-0 flex-1 items-end justify-center sm:h-full sm:justify-end sm:pr-2 ${cardTarget ? 'puppy-frozen' : ''}`}>
          <div className="absolute bottom-3 left-1/2 h-7 w-56 -translate-x-1/2 rounded-[50%] bg-emerald-900/25 blur-sm sm:left-[60%] sm:h-8 sm:w-72" />
          <div className={`relative z-10 w-[min(70vw,460px)] sm:w-[min(48vw,560px)] ${celebrating ? 'puppy-dance' : ''}`}>
            <div className="transition-transform duration-500 ease-out" style={{ transform: `scale(${0.7 + Math.min(fedCount, 10) * 0.06})`, transformOrigin: '50% 100%' }}>
              <svg viewBox="0 0 240 270" className={`w-full overflow-visible drop-shadow-xl ${cardTarget ? '' : 'puppy-breathe'}`} role="img" aria-label="Puppy ready for a treat">
              <g className={cardTarget ? '' : 'puppy-tail-wag'}>
                <path d="M176 177Q210 160 210 137Q209 124 199 128Q188 146 166 151Z" fill="#b86b24" stroke="#5c3a21" strokeWidth="5" />
              </g>
              <path d="M75 186Q48 207 61 237Q66 250 83 246L99 212M165 186Q192 207 179 237Q174 250 157 246L141 212" fill="#b86b24" stroke="#5c3a21" strokeWidth="6" strokeLinejoin="round" />
              <path d="M69 151Q61 157 60 183Q57 218 83 232Q120 253 157 232Q183 218 180 183Q179 157 171 151Q154 138 120 138Q86 138 69 151Z" fill="#e69d45" stroke="#5c3a21" strokeWidth="6" />
              <ellipse cx="120" cy="196" rx="39" ry="39" fill="#fff3d6" />
              <path d="M85 211Q80 239 95 242M155 211Q160 239 145 242" fill="none" stroke="#5c3a21" strokeWidth="8" strokeLinecap="round" />
              <ellipse cx="95" cy="242" rx="17" ry="8" fill="#fff3d6" stroke="#5c3a21" strokeWidth="4" />
              <ellipse cx="145" cy="242" rx="17" ry="8" fill="#fff3d6" stroke="#5c3a21" strokeWidth="4" />
              <path d="M72 79Q39 49 34 95Q30 128 70 145M168 79Q201 49 206 95Q210 128 170 145" fill="#b86b24" stroke="#5c3a21" strokeWidth="6" />
              <ellipse cx="120" cy="105" rx="62" ry="66" fill="#e69d45" stroke="#5c3a21" strokeWidth="6" />
              <ellipse cx="81" cy="119" rx="12" ry="7" fill="#fb7185" opacity=".55" />
              <ellipse cx="159" cy="119" rx="12" ry="7" fill="#fb7185" opacity=".55" />
              <circle cx="93" cy="91" r="9" fill="#1e293b" />
              <circle cx="147" cy="91" r="9" fill="#1e293b" />
              <circle cx="96" cy="88" r="3" fill="white" />
              <circle cx="150" cy="88" r="3" fill="white" />
              <ellipse cx="120" cy="126" rx="36" ry="27" fill="#fff3d6" />
              {celebrating
                ? <path ref={(element) => { mouthRef.current = element; }} d="M104 133Q120 153 136 133" fill="none" stroke="#5c3a21" strokeWidth="4" strokeLinecap="round" />
                : <ellipse ref={(element) => { mouthRef.current = element; }} cx="120" cy="135" rx="20" ry="15" fill={dragging ? '#7f1d1d' : '#fb7185'} stroke="#5c3a21" strokeWidth="4" />}
              <ellipse cx="120" cy="112" rx="11" ry="8" fill="#1e293b" />
              <ellipse cx="116" cy="109" rx="4" ry="2.5" fill="white" opacity=".75" />
              <path d="M103 151Q120 164 137 151" fill="none" stroke="#5c3a21" strokeWidth="4" strokeLinecap="round" />
              <path d="M81 160Q120 177 159 160" fill="none" stroke="#ef4444" strokeWidth="9" strokeLinecap="round" />
              <circle cx="120" cy="171" r="8" fill="#facc15" stroke="#5c3a21" strokeWidth="3" />
              </svg>
            </div>
          </div>
          {celebrating && (
            <div className="pointer-events-none absolute inset-0 z-20 flex items-start justify-center pt-10">
              <div className="rounded-3xl border-4 border-amber-300 bg-white/95 px-6 py-3 text-center shadow-xl">
                <h2 className="text-2xl font-black text-amber-600 sm:text-4xl">YAY! Super Puppy! 🎉</h2>
                <p className="font-semibold text-slate-600">All 10 yummy treats eaten!</p>
              </div>
            </div>
          )}
        </section>

        <aside aria-label="Food to feed the puppy" className="relative z-20 grid max-h-[34vh] w-full shrink-0 grid-cols-5 gap-1 overflow-y-auto sm:h-full sm:max-h-full sm:w-[min(36vw,460px)] sm:grid-cols-2 sm:grid-rows-5 sm:place-content-center sm:gap-1">
          {targets.map((target, index) => {
            const food = foods[index];
            const eaten = consumed.has(target.key);
            return (
              <div key={target.key} className="relative aspect-square min-h-12 min-w-0 sm:h-[15vh] sm:max-h-[148px] sm:w-[15vh] sm:max-w-[148px] sm:aspect-auto">
                {!eaten && food && (
                  <button
                    ref={(element) => {
                      if (dragging?.key === target.key) dragElementRef.current = element;
                    }}
                    type="button"
                    disabled={!!cardTarget || celebrating}
                    aria-label={`Drag ${food.name} to puppy`}
                    onPointerDown={(event) => {
                      if (cardTarget || celebrating) return;
                      event.preventDefault();
                      dragRef.current = { target, pointerId: event.pointerId };
                      dragElementRef.current = event.currentTarget;
                      const { width, height } = event.currentTarget.getBoundingClientRect();
                      event.currentTarget.style.left = `${event.clientX}px`;
                      event.currentTarget.style.top = `${event.clientY}px`;
                      event.currentTarget.style.width = `${width}px`;
                      event.currentTarget.style.height = `${height}px`;
                      setDragging(target);
                    }}
                    className={`flex aspect-square min-h-12 min-w-0 touch-none items-center justify-center p-0 sm:h-full sm:w-full sm:aspect-auto ${dragging?.key === target.key ? 'fixed z-[90] -translate-x-1/2 -translate-y-1/2' : 'absolute inset-0 cursor-grab active:cursor-grabbing'}`}
                  >
                    <span className="text-5xl drop-shadow-sm sm:text-7xl" aria-hidden="true">{food.emoji}</span>
                  </button>
                )}
              </div>
            );
          })}
        </aside>
      </main>

      {celebrating && Array.from({ length: 32 }, (_, index) => (
        <span key={index} className="pointer-events-none fixed top-0 z-[80] h-3 w-2 animate-[puppy-confetti_3.5s_ease-in_forwards]" style={{ left: `${(index * 37) % 100}%`, backgroundColor: ['#fbbf24', '#f43f5e', '#38bdf8', '#34d399', '#c084fc'][index % 5], animationDelay: `${(index % 8) * 80}ms` }} />
      ))}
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
          onClose={finishCard}
          onCorrect={() => { setCorrect((value) => value + 1); finishCard(); }}
          onTryAgain={() => { setTries((value) => value + 1); finishCard(); }}
        />
      )}
    </div>
  );
}
