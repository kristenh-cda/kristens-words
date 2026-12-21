import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, X } from 'lucide-react';
import type { CSSProperties } from 'react';
import type { Mode } from '@/data/words';
import { DataPillWidget } from '@/components/DataPillWidget';
import { GameTargetImage, GameWordCard, GameWordPicker, type GameTarget } from '@/components/games/GameWordPicker';

type Props = {
  mode: Mode;
  onClose: () => void;
};

type FoodItem = { name: string; emoji: string };
type FeedingSlot = { key: string; target: GameTarget | null };
type Animal = 'dog' | 'cat' | 'bunny';
type FoodCategory = 'fresh' | 'meat' | 'yummy' | 'mixed';

const FRESH_FOODS: FoodItem[] = [
  { name: 'red apple', emoji: '🍎' }, { name: 'orange', emoji: '🍊' }, { name: 'watermelon slice', emoji: '🍉' },
  { name: 'banana', emoji: '🍌' }, { name: 'grapes', emoji: '🍇' }, { name: 'blueberries', emoji: '🫐' },
  { name: 'strawberry', emoji: '🍓' }, { name: 'cherry', emoji: '🍒' }, { name: 'broccoli', emoji: '🥦' },
  { name: 'peas', emoji: '🫛' }, { name: 'lettuce', emoji: '🥬' }, { name: 'cucumber', emoji: '🥒' },
  { name: 'bell pepper', emoji: '🫑' }, { name: 'corn', emoji: '🌽' }, { name: 'carrot', emoji: '🥕' },
  { name: 'avocado', emoji: '🥑' },
];
const MEAT_FOODS: FoodItem[] = [
  { name: 'bone', emoji: '🦴' }, { name: 'meat on bone', emoji: '🍖' }, { name: 'chicken leg', emoji: '🍗' },
  { name: 'steak', emoji: '🥩' }, { name: 'bacon', emoji: '🥓' }, { name: 'hot dog', emoji: '🌭' },
  { name: 'hamburger', emoji: '🍔' }, { name: 'taco', emoji: '🌮' },
];
const YUMMY_FOODS: FoodItem[] = [
  { name: 'donut', emoji: '🍩' }, { name: 'cupcake', emoji: '🧁' }, { name: 'popcorn', emoji: '🍿' },
  { name: 'cookie', emoji: '🍪' }, { name: 'birthday cake', emoji: '🎂' }, { name: 'ice cream cone', emoji: '🍦' },
  { name: 'lollipop', emoji: '🍭' }, { name: 'chocolate bar', emoji: '🍫' }, { name: 'candy', emoji: '🍬' },
  { name: 'pizza', emoji: '🍕' }, { name: 'fries', emoji: '🍟' }, { name: 'hamburger', emoji: '🍔' },
  { name: 'hot dog', emoji: '🌭' }, { name: 'pancakes', emoji: '🥞' }, { name: 'waffle', emoji: '🧇' },
  { name: 'pretzel', emoji: '🥨' }, { name: 'sandwich', emoji: '🥪' }, { name: 'taco', emoji: '🌮' },
  { name: 'spaghetti', emoji: '🍝' },
];
const FOOD_CATEGORIES: Record<FoodCategory, FoodItem[]> = {
  fresh: FRESH_FOODS,
  meat: MEAT_FOODS,
  yummy: YUMMY_FOODS,
  mixed: [...new Map([...FRESH_FOODS, ...MEAT_FOODS, ...YUMMY_FOODS].map((food) => [food.name, food])).values()],
};
const CATEGORY_OPTIONS: { id: FoodCategory; label: string; emoji: string; description: string }[] = [
  { id: 'yummy', label: 'Yummy', emoji: '🍕', description: 'Sweet and savory favorites' },
  { id: 'fresh', label: 'Fresh', emoji: '🍓', description: 'Fruit and vegetables' },
  { id: 'meat', label: 'Meat', emoji: '🍗', description: 'Meaty treats' },
  { id: 'mixed', label: 'Mixed', emoji: '🍽️', description: 'A mix of every food' },
];
const ANIMAL_OPTIONS: { id: Animal; label: string; emoji: string }[] = [
  { id: 'dog', label: 'Puppy', emoji: '🐶' },
  { id: 'cat', label: 'Kitten', emoji: '🐱' },
  { id: 'bunny', label: 'Bunny', emoji: '🐰' },
];

function chooseFoods(category: FoodCategory): FoodItem[] {
  const options = FOOD_CATEGORIES[category];
  if (category === 'meat') {
    return Array.from({ length: 10 }, () => options[Math.floor(Math.random() * options.length)]);
  }
  const shuffled = [...options];
  for (let index = shuffled.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled.slice(0, 10);
}

export function FeedThePuppyGame({ mode, onClose }: Props) {
  const [setupStep, setSetupStep] = useState<'character' | 'words' | 'game'>('character');
  const [animal, setAnimal] = useState<Animal>('dog');
  const [foodCategory, setFoodCategory] = useState<FoodCategory>('yummy');
  const [popOnFinish, setPopOnFinish] = useState(false);
  const [targets, setTargets] = useState<GameTarget[]>([]);
  const [wordsPerTurn, setWordsPerTurn] = useState(1);
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [consumed, setConsumed] = useState<Set<string>>(new Set());
  const [fedCount, setFedCount] = useState(0);
  const [dragging, setDragging] = useState<FeedingSlot | null>(null);
  const [cardTarget, setCardTarget] = useState<GameTarget | null>(null);
  const [pendingGrowth, setPendingGrowth] = useState(false);
  const [correct, setCorrect] = useState(0);
  const [tries, setTries] = useState(0);
  const [showData, setShowData] = useState(true);
  const [pillLeft, setPillLeft] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const [popping, setPopping] = useState(false);
  const [confettiLaunches, setConfettiLaunches] = useState<{ x: number; y: number; dx: number; dy: number; fall: number; drift: number; delay: number; color: string }[]>([]);
  const [popOrigin, setPopOrigin] = useState<{ x: number; y: number; size: number } | null>(null);
  const characterRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ target: FeedingSlot; pointerId: number } | null>(null);
  const dragElementRef = useRef<HTMLButtonElement | null>(null);
  const growthTimer = useRef<number | null>(null);

  useEffect(() => () => {
    if (growthTimer.current !== null) window.clearTimeout(growthTimer.current);
  }, []);

  const reset = () => {
    if (growthTimer.current !== null) window.clearTimeout(growthTimer.current);
    growthTimer.current = null;
    setPendingGrowth(false);
    setTargets([]);
    setFoods([]);
    setConsumed(new Set());
    setFedCount(0);
    setDragging(null);
    setCardTarget(null);
    setCorrect(0);
    setTries(0);
    setCelebrating(false);
    setPopping(false);
    setConfettiLaunches([]);
    setPopOrigin(null);
    setSetupStep('words');
  };

  useEffect(() => {
    if (!celebrating || !characterRef.current) return;
    const bounds = characterRef.current.getBoundingClientRect();
    if (popOnFinish) {
      const timeout = window.setTimeout(() => setPopping(true), 600);
      return () => window.clearTimeout(timeout);
    }

    const cannonPositions = [0.12, 0.5, 0.88];
    const launches = Array.from({ length: 150 }, (_, index) => {
      const cannon = index % cannonPositions.length;
      const spread = (Math.random() - 0.5) * (cannon === 1 ? 0.9 : 0.7);
      const baseAngle = cannon === 0 ? -2.35 : cannon === 1 ? -Math.PI / 2 : -0.79;
      const angle = baseAngle + spread;
      const distance = 170 + Math.random() * 260;
      return {
        x: bounds.left + bounds.width * cannonPositions[cannon],
        y: bounds.top + bounds.height * 0.42,
        dx: Math.cos(angle) * distance,
        dy: Math.sin(angle) * distance,
        fall: 380 + Math.random() * 620,
        drift: (Math.random() - 0.5) * 220,
        delay: Math.random() * 1200,
        color: ['#fbbf24', '#f43f5e', '#38bdf8', '#34d399', '#c084fc', '#fb923c'][index % 6],
      };
    });
    setConfettiLaunches(launches);
  }, [celebrating, popOnFinish]);

  useEffect(() => {
    if (!popping || !characterRef.current) return;
    const bounds = characterRef.current.getBoundingClientRect();
    setPopOrigin({
      x: bounds.left + bounds.width / 2,
      y: bounds.top + bounds.height / 2,
      size: Math.max(bounds.width, bounds.height),
    });
    const launches = Array.from({ length: 240 }, (_, index) => {
      const angle = (index / 240) * Math.PI * 2 + (Math.random() - 0.5) * 0.2;
      const distance = 130 + Math.random() * 420;
      return {
        x: bounds.left + bounds.width / 2,
        y: bounds.top + bounds.height / 2,
        dx: Math.cos(angle) * distance,
        dy: Math.sin(angle) * distance,
        fall: 250 + Math.random() * 620,
        drift: (Math.random() - 0.5) * 220,
        delay: Math.random() * 100,
        color: ['#fbbf24', '#f43f5e', '#38bdf8', '#34d399', '#c084fc', '#fb923c'][index % 6],
      };
    });
    setConfettiLaunches(launches);
  }, [popping]);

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
      const character = characterRef.current?.getBoundingClientRect();
      if (!target || !character) return;
      if (event.clientX >= character.left - 24 && event.clientX <= character.right + 24 &&
        event.clientY >= character.top - 24 && event.clientY <= character.bottom + 24) {
        setConsumed((current) => new Set(current).add(target.key));
        if (target.target) {
          setCardTarget(target.target);
        } else {
          setPendingGrowth(true);
          growthTimer.current = window.setTimeout(() => {
            setFedCount((count) => Math.min(count + 1, 10));
            if (consumed.size + 1 === 10) setCelebrating(true);
            setPendingGrowth(false);
            growthTimer.current = null;
          }, 300);
        }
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
  }, [dragging, consumed]);

  const finishCard = () => {
    if (!cardTarget || growthTimer.current !== null) return;
    setCardTarget(null);
    setPendingGrowth(true);
    growthTimer.current = window.setTimeout(() => {
      setFedCount((count) => Math.min(count + 1, 10));
      if (consumed.size === 10) setCelebrating(true);
      setPendingGrowth(false);
      growthTimer.current = null;
    }, 300);
  };

  if (setupStep === 'character') {
    return (
      <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm text-slate-800">
        <section className="relative my-auto flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-8">
          <button onClick={onClose} aria-label="Exit Feed the Puppy" title="Exit" className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100">
            <X className="h-5 w-5" />
          </button>
          <h1 className="text-center text-2xl font-black text-slate-800 sm:text-3xl">Choose your character</h1>
          <div className="mt-5 grid grid-cols-3 gap-3 sm:gap-5">
            {ANIMAL_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setAnimal(option.id)}
                aria-pressed={animal === option.id}
                className={`flex min-h-28 flex-col items-center justify-center gap-2 rounded-2xl border-4 p-3 transition sm:min-h-40 ${animal === option.id ? 'border-sky-500 bg-sky-50 shadow-lg' : 'border-transparent bg-white hover:border-sky-200'}`}
              >
                <span className="text-5xl sm:text-7xl" aria-hidden="true">{option.emoji}</span>
                <span className="font-bold">{option.label}</span>
              </button>
            ))}
          </div>

          <h2 className="mt-7 text-center text-xl font-black text-slate-800">Choose the food</h2>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {CATEGORY_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setFoodCategory(option.id)}
                aria-pressed={foodCategory === option.id}
                className={`flex min-h-24 flex-col items-center justify-center rounded-2xl border-4 p-3 transition ${foodCategory === option.id ? 'border-emerald-500 bg-emerald-50 shadow-md' : 'border-transparent bg-white hover:border-emerald-200'}`}
              >
                <span className="text-3xl" aria-hidden="true">{option.emoji}</span>
                <span className="mt-1 font-bold">{option.label}</span>
                <span className="text-center text-xs text-slate-500">{option.description}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={popOnFinish}
            onClick={() => setPopOnFinish((enabled) => !enabled)}
            className="mt-5 flex w-full items-center justify-between rounded-2xl bg-amber-50 px-4 py-3 text-left ring-1 ring-amber-200"
          >
            <span>
              <span className="block font-bold">Pop at full size</span>
              <span className="block text-sm text-slate-600">A confetti burst and all the eaten food rains down.</span>
            </span>
            <span className={`relative ml-4 h-7 w-12 shrink-0 rounded-full transition ${popOnFinish ? 'bg-amber-500' : 'bg-slate-300'}`}>
              <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${popOnFinish ? 'left-6' : 'left-1'}`} />
            </span>
          </button>
          <button
            type="button"
            onClick={() => setSetupStep('words')}
            className="mt-6 w-full rounded-xl bg-slate-900 px-6 py-3 font-bold text-white shadow hover:bg-slate-800"
          >
            Choose word lists
          </button>
        </section>
      </div>
    );
  }

  if (setupStep === 'words') {
    return (
      <GameWordPicker
        mode={mode}
        title="Feed the Puppy"
        requiredCount={10}
        onSelect={(selected, count) => {
          setTargets(selected);
          setWordsPerTurn(count);
          setFoods(chooseFoods(foodCategory));
          setConsumed(new Set());
          setFedCount(0);
          setCorrect(0);
          setTries(0);
          setCelebrating(false);
          setPopping(false);
          setSetupStep('game');
        }}
        onClose={() => setSetupStep('character')}
        onPlayWithoutWords={() => {
          setTargets([]);
          setFoods(chooseFoods(foodCategory));
          setConsumed(new Set());
          setFedCount(0);
          setCorrect(0);
          setTries(0);
          setCelebrating(false);
          setPopping(false);
          setSetupStep('game');
        }}
      />
    );
  }

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-gradient-to-b from-sky-300 via-sky-200 to-emerald-200 text-slate-800">
      <style>{`
        @keyframes puppy-tail-wag { 0%,100% { transform: rotate(-12deg); } 50% { transform: rotate(18deg); } }
        @keyframes puppy-breathe { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
        @keyframes puppy-dance { 0%,100% { transform: rotate(-5deg); } 50% { transform: rotate(5deg); } }
        @keyframes puppy-pop { 0% { transform: scale(1); opacity: 1; } 45% { transform: scale(1.18); opacity: 1; } 58% { transform: scale(1.28); opacity: 1; } 62% { transform: scale(1.42); opacity: 0; } 100% { transform: scale(1.42); opacity: 0; } }
        @keyframes puppy-pop-ring { 0% { transform: translate(-50%,-50%) scale(.08); opacity: 1; border-width: 22px; } 100% { transform: translate(-50%,-50%) scale(3); opacity: 0; border-width: 0; } }
        @keyframes puppy-inflate { 0%,100% { transform: scale(1); } 35% { transform: scale(1.04); } 68% { transform: scale(1.1); } }
        @keyframes puppy-confetti-burst { 0% { transform: translate(0,0) scale(.15) rotate(0); opacity: 0; } 8% { opacity: 1; } 25% { transform: translate(calc(var(--burst-x) * .55),calc(var(--burst-y) * .55)) scale(1.1) rotate(180deg); opacity: 1; } 100% { transform: translate(calc(var(--burst-x) + var(--burst-drift)),calc(var(--burst-y) + var(--burst-fall))) scale(.6) rotate(900deg); opacity: 0; } }
        .puppy-tail-wag { transform-origin: 178px 178px; animation: puppy-tail-wag .35s ease-in-out infinite; }
        .puppy-breathe { animation: puppy-breathe 1.5s ease-in-out infinite; }
        .puppy-dance { animation: puppy-dance .55s ease-in-out infinite; transform-origin: 50% 100%; }
        .puppy-pop { animation: puppy-pop .48s cubic-bezier(.15,.7,.25,1) forwards; transform-origin: 50% 50%; }
        .puppy-inflate { animation: puppy-inflate .55s ease-in-out infinite; transform-origin: 50% 75%; }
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
          {celebrating && confettiLaunches.map((launch, index) => {
            const style = {
              '--burst-x': `${launch.dx}px`,
              '--burst-y': `${launch.dy}px`,
              '--burst-drift': `${launch.drift}px`,
              '--burst-fall': `${launch.fall}px`,
              left: `${launch.x}px`,
              top: `${launch.y}px`,
              animationDelay: `${launch.delay}ms`,
              backgroundColor: launch.color,
            } as CSSProperties;
            return <span key={`burst-${index}`} className={`pointer-events-none fixed z-[9] ${index % 3 === 0 ? 'h-3 w-2' : index % 3 === 1 ? 'h-2 w-2 rounded-full' : 'h-2 w-3'} animate-[puppy-confetti-burst_2.8s_cubic-bezier(.2,.6,.35,1)_forwards]`} style={style} />;
          })}
          <div className={`relative z-10 w-[min(70vw,460px)] sm:w-[min(48vw,560px)] ${popping ? 'puppy-pop' : celebrating && popOnFinish ? 'puppy-inflate' : celebrating ? 'puppy-dance' : ''}`}>
            <div ref={characterRef} className="transition-transform duration-500 ease-out" style={{ transform: `scale(${0.7 + Math.min(fedCount, 10) * 0.06})`, transformOrigin: '50% 100%' }}>
              <svg viewBox="0 0 240 270" className={`w-full overflow-visible drop-shadow-xl ${cardTarget || popping ? '' : 'puppy-breathe'}`} role="img" aria-label={`${animal === 'dog' ? 'Puppy' : animal === 'cat' ? 'Kitten' : 'Bunny'} ready for a treat`}>
              {animal === 'dog' ? <>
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
                ? <path d="M104 133Q120 153 136 133" fill="none" stroke="#5c3a21" strokeWidth="4" strokeLinecap="round" />
                : <ellipse cx="120" cy="135" rx="20" ry="15" fill={dragging ? '#7f1d1d' : '#fb7185'} stroke="#5c3a21" strokeWidth="4" />}
              <ellipse cx="120" cy="112" rx="11" ry="8" fill="#1e293b" />
              <ellipse cx="116" cy="109" rx="4" ry="2.5" fill="white" opacity=".75" />
              <path d="M103 151Q120 164 137 151" fill="none" stroke="#5c3a21" strokeWidth="4" strokeLinecap="round" />
              <path d="M81 160Q120 177 159 160" fill="none" stroke="#ef4444" strokeWidth="9" strokeLinecap="round" />
              <circle cx="120" cy="171" r="8" fill="#facc15" stroke="#5c3a21" strokeWidth="3" />
              </> : animal === 'cat' ? <>
                <g className={cardTarget ? '' : 'puppy-tail-wag'}>
                  <path d="M170 201Q209 208 208 178Q207 160 194 171Q188 187 166 182Z" fill="#bd7e58" stroke="#633f34" strokeWidth="5" />
                </g>
                <path d="M76 190Q62 214 72 240L100 240L108 207M164 190Q178 214 168 240L140 240L132 207" fill="#d99b70" stroke="#633f34" strokeWidth="6" strokeLinejoin="round" />
                <ellipse cx="120" cy="194" rx="47" ry="48" fill="#e8b18d" stroke="#633f34" strokeWidth="6" />
                <ellipse cx="90" cy="234" rx="18" ry="8" fill="#f7e8d9" stroke="#633f34" strokeWidth="4" />
                <ellipse cx="150" cy="234" rx="18" ry="8" fill="#f7e8d9" stroke="#633f34" strokeWidth="4" />
                <path d="M65 93L70 36Q72 23 84 34L111 61M175 93L170 36Q168 23 156 34L129 61" fill="#d99b70" stroke="#633f34" strokeWidth="6" strokeLinejoin="round" />
                <path d="M76 63L82 47L101 66M164 63L158 47L139 66" fill="#f5a8b7" />
                <circle cx="120" cy="105" r="63" fill="#e8b18d" stroke="#633f34" strokeWidth="6" />
                <ellipse cx="84" cy="119" rx="12" ry="7" fill="#fb7185" opacity=".55" />
                <ellipse cx="156" cy="119" rx="12" ry="7" fill="#fb7185" opacity=".55" />
                <ellipse cx="94" cy="94" rx="8" ry="10" fill="#1e293b" />
                <ellipse cx="146" cy="94" rx="8" ry="10" fill="#1e293b" />
                <circle cx="97" cy="90" r="3" fill="white" />
                <circle cx="149" cy="90" r="3" fill="white" />
                <ellipse cx="120" cy="126" rx="34" ry="24" fill="#fff3e8" />
                <path d="M114 119L120 124L126 119Q120 112 114 119Z" fill="#633f34" />
                <path d="M120 124V134M120 134Q113 142 107 135M120 134Q127 142 133 135" fill="none" stroke="#633f34" strokeWidth="3" strokeLinecap="round" />
                <path d="M82 130L104 133M81 140L103 140M158 130L136 133M159 140L137 140" stroke="#633f34" strokeWidth="2" />
              </> : <>
                <path d="M76 190Q62 214 72 240L100 240L108 207M164 190Q178 214 168 240L140 240L132 207" fill="#eee9df" stroke="#696257" strokeWidth="6" strokeLinejoin="round" />
                <ellipse cx="120" cy="194" rx="47" ry="48" fill="#f1ece2" stroke="#696257" strokeWidth="6" />
                <ellipse cx="90" cy="234" rx="18" ry="8" fill="white" stroke="#696257" strokeWidth="4" />
                <ellipse cx="150" cy="234" rx="18" ry="8" fill="white" stroke="#696257" strokeWidth="4" />
                <path d="M76 82Q40 52 50 11Q55 -2 65 15L99 72M164 82Q200 52 190 11Q185 -2 175 15L141 72" fill="#f1ece2" stroke="#696257" strokeWidth="6" strokeLinejoin="round" />
                <path d="M65 54Q54 31 62 20L88 75M175 54Q186 31 178 20L152 75" fill="#f4a8ba" />
                <ellipse cx="120" cy="105" rx="62" ry="64" fill="#f1ece2" stroke="#696257" strokeWidth="6" />
                <ellipse cx="83" cy="119" rx="12" ry="7" fill="#fb7185" opacity=".55" />
                <ellipse cx="157" cy="119" rx="12" ry="7" fill="#fb7185" opacity=".55" />
                <circle cx="94" cy="94" r="9" fill="#1e293b" />
                <circle cx="146" cy="94" r="9" fill="#1e293b" />
                <circle cx="97" cy="91" r="3" fill="white" />
                <circle cx="149" cy="91" r="3" fill="white" />
                <path d="M114 124Q120 118 126 124Q120 132 114 124Z" fill="#f28da5" stroke="#696257" strokeWidth="1.5" />
                <path d="M120 130V137M120 137Q113 145 106 138M120 137Q127 145 134 138" fill="none" stroke="#696257" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
              </>}
              </svg>
            </div>
          </div>
        </section>

        <aside aria-label="Food to feed the puppy" className="relative z-20 grid max-h-[34vh] w-full shrink-0 grid-cols-5 gap-1 overflow-y-auto sm:h-full sm:max-h-full sm:w-[min(36vw,460px)] sm:grid-cols-2 sm:grid-rows-5 sm:place-content-center sm:gap-1">
          {foods.map((food, index) => {
            const target: FeedingSlot = { key: `food-${index}`, target: targets[index] ?? null };
            const eaten = consumed.has(target.key);
            return (
              <div key={target.key} className="relative aspect-square min-h-12 min-w-0 sm:h-[15vh] sm:max-h-[148px] sm:w-[15vh] sm:max-w-[148px] sm:aspect-auto">
                {!eaten && food && (
                  <button
                    ref={(element) => {
                      if (dragging?.key === target.key) dragElementRef.current = element;
                    }}
                    type="button"
                    disabled={!!cardTarget || pendingGrowth || celebrating}
                    aria-label={`Drag ${food.name} to puppy`}
                    onPointerDown={(event) => {
                      if (cardTarget || pendingGrowth || celebrating) return;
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

      {popping && popOrigin && (
        <div
          className="pointer-events-none fixed z-[8] rounded-full border-[10px] border-white bg-white/70 shadow-[0_0_70px_35px_rgba(255,255,255,.75)] animate-[puppy-pop-ring_.55s_ease-out_forwards]"
          style={{ left: popOrigin.x, top: popOrigin.y, width: popOrigin.size * 0.3, height: popOrigin.size * 0.3 }}
          aria-hidden="true"
        />
      )}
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
          targets={targets}
          wordsPerTurn={wordsPerTurn}
          onClose={finishCard}
          onCorrect={() => { setCorrect((value) => value + 1); finishCard(); }}
          onTryAgain={() => { setTries((value) => value + 1); finishCard(); }}
        />
      )}
    </div>
  );
}
