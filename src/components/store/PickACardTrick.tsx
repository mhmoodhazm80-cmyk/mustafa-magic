import { useState } from 'react';
import { Eye, RotateCcw } from 'lucide-react';
import { MagicOrnamentRule, SuitIcon, type SuitName } from '../MagicVisuals';

interface MagicCardDef {
  id: string;
  rank: string;
  suit: SuitName;
  suitColor: string;
  nameAr: string;
}

const INITIAL_CARDS: MagicCardDef[] = [
  { id: 'c1', rank: 'K', suit: 'spade', suitColor: 'text-[#f3efe6]', nameAr: 'ملك البستوني' },
  { id: 'c2', rank: 'Q', suit: 'heart', suitColor: 'text-[#d45b5b]', nameAr: 'ملكة القلوب' },
  { id: 'c3', rank: 'A', suit: 'diamond', suitColor: 'text-[#d45b5b]', nameAr: 'آس الديناري' },
  { id: 'c4', rank: 'J', suit: 'club', suitColor: 'text-[#f3efe6]', nameAr: 'ولد السباتي' },
  { id: 'c5', rank: 'K', suit: 'heart', suitColor: 'text-[#d45b5b]', nameAr: 'ملك القلوب' },
];

// The second set replaces every card silently so whichever card the visitor picked vanishes.
const REVEAL_CARDS: MagicCardDef[] = [
  { id: 'r1', rank: 'K', suit: 'club', suitColor: 'text-[#f3efe6]', nameAr: 'ملك السباتي' },
  { id: 'r2', rank: 'Q', suit: 'spade', suitColor: 'text-[#f3efe6]', nameAr: 'ملكة البستوني' },
  { id: 'r3', rank: 'A', suit: 'heart', suitColor: 'text-[#d45b5b]', nameAr: 'آس القلوب' },
  { id: 'r4', rank: 'J', suit: 'diamond', suitColor: 'text-[#d45b5b]', nameAr: 'ولد الديناري' },
];

type TrickStep = 'pick' | 'shuffling' | 'reveal';

export function PickACardTrick({ onExploreShop }: { onExploreShop: () => void }) {
  const [step, setStep] = useState<TrickStep>('pick');
  const [flipped, setFlipped] = useState(false);

  const handlePerformTrick = () => {
    setFlipped(true);
    setStep('shuffling');
    window.setTimeout(() => {
      setFlipped(false);
      setStep('reveal');
    }, 950);
  };

  const handleReset = () => {
    setFlipped(true);
    window.setTimeout(() => {
      setStep('pick');
      setFlipped(false);
    }, 450);
  };

  const activeCards = step === 'reveal' ? REVEAL_CARDS : INITIAL_CARDS;

  return (
    <section className="relative overflow-hidden border-y border-[#c9a44c]/18 bg-[#0d0d11]/72 backdrop-blur-[2px] py-20">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_60%_at_50%_50%,rgba(201,164,76,0.1)_0%,rgba(9,9,11,0)_75%)]" />

      <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
        <div className="inline-flex items-center gap-2 text-xs text-[#c9a44c]">
          <SuitIcon suit="spade" className="w-3.5 h-3.5" />
          <span>عرض تفاعلي مباشر على المسرح</span>
          <SuitIcon suit="spade" className="w-3.5 h-3.5" />
        </div>

        <h2 className="mt-3 font-display text-3xl sm:text-4xl font-bold text-[#f3efe6]">
          اختر ورقة في ذهنك... وسنُخفيها الآن
        </h2>

        <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-[#a69f92]">
          {step === 'pick' &&
            'ركز على ورقة واحدة فقط من الأوراق الخمس التالية واحفظها في ذهنك دون أن تضغط عليها، ثم اضغط على زر كشف الخدعة.'}
          {step === 'shuffling' && 'يجري الآن خلط الأوراق وسحب الورقة التي اخترتها...'}
          {step === 'reveal' &&
            'دقّق النظر في الأوراق الأربع المتبقية — الورقة التي اخترتها في ذهنك قد اختفت تماماً من المجموعة.'}
        </p>

        {/* Playing Cards Row */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-3 sm:gap-5">
          {activeCards.map((card, idx) => (
            <div
              key={`${step}-${card.id}`}
              className="perspective-1000 w-24 h-36 sm:w-32 sm:h-48"
              style={{
                transitionDelay: `${idx * 45}ms`,
              }}
            >
              <div
                className={`preserve-3d relative h-full w-full transition-transform duration-700 ${
                  flipped ? 'rotate-y-180' : ''
                }`}
              >
                {/* Card Front */}
                <div className="backface-hidden absolute inset-0 flex flex-col justify-between rounded-xl border border-[#c9a44c]/45 bg-gradient-to-b from-[#1a1a21] to-[#111116] p-2.5 sm:p-3.5 shadow-[0_18px_40px_rgba(0,0,0,0.45)]">
                  <div className={`flex flex-col items-start leading-none ${card.suitColor}`}>
                    <span className="font-mono-num text-sm sm:text-base font-bold">
                      {card.rank}
                    </span>
                    <SuitIcon suit={card.suit} className="mt-1 w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </div>

                  <div className={`self-center ${card.suitColor}`}>
                    <SuitIcon suit={card.suit} className="w-8 h-8 sm:w-11 sm:h-11 opacity-90" />
                  </div>

                  <div className={`self-end rotate-180 flex flex-col items-start leading-none ${card.suitColor}`}>
                    <span className="font-mono-num text-sm sm:text-base font-bold">
                      {card.rank}
                    </span>
                    <SuitIcon suit={card.suit} className="mt-1 w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </div>
                </div>

                {/* Card Back */}
                <div className="backface-hidden rotate-y-180 absolute inset-0 flex items-center justify-center rounded-xl border border-[#c9a44c]/70 bg-[#14110b] p-2">
                  <div className="flex h-full w-full items-center justify-center rounded-lg border border-dashed border-[#c9a44c]/45 text-[#c9a44c]">
                    <SuitIcon suit="spade" className="w-7 h-7" />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          {step === 'pick' ? (
            <button
              type="button"
              onClick={handlePerformTrick}
              className="brass-sheen inline-flex items-center gap-2 rounded-md bg-[#c9a44c] px-6 py-3 text-sm font-semibold text-[#09090b] transition-colors hover:bg-[#dfc071] cursor-pointer"
            >
              <Eye className="w-4 h-4" />
              <span>حفظت الورقة — أخفِها الآن</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={handleReset}
                disabled={step === 'shuffling'}
                className="inline-flex items-center gap-2 rounded-md border border-[#c9a44c]/45 bg-[#121216] px-5 py-3 text-sm text-[#dfc071] transition-colors hover:border-[#c9a44c] cursor-pointer disabled:opacity-50"
              >
                <RotateCcw className="w-4 h-4" />
                <span>إعادة الخدعة</span>
              </button>
              <button
                type="button"
                onClick={onExploreShop}
                className="brass-sheen inline-flex items-center gap-2 rounded-md bg-[#c9a44c] px-6 py-3 text-sm font-semibold text-[#09090b] transition-colors hover:bg-[#dfc071] cursor-pointer"
              >
                <span>تعلّم خدعاً أقوى في المتجر</span>
              </button>
            </>
          )}
        </div>

        <MagicOrnamentRule className="mx-auto mt-10 max-w-xs opacity-60" />
      </div>
    </section>
  );
}
