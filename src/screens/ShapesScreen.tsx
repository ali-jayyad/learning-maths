import React, { useEffect, useRef, useState } from 'react';
import { Lightbulb, Volume2 } from 'lucide-react';
import {
  ANIMALS,
  PRAISE_PHRASES,
  RETRY_PHRASES,
  ShapeKind,
  SHAPES_CATALOG,
} from '../game/catalog';
import {
  ActivityDifficulty,
  generateShapeRound,
  pickOne,
  ROUND_LENGTH,
  ROUND_TROPHY_BONUS,
  ShapeRound,
} from '../game/mathLogic';
import { ShapeCharacterSvg } from '../components/ShapeCharacterSvg';
import { StarIcon } from '../components/StorybookArt';
import { AnimalCompanion, CompanionMood } from '../components/AnimalCompanion';
import { RoundProgressBar } from '../components/RoundProgressBar';
import { RoundCelebration } from '../components/RoundCelebration';
import {
  playGentleRetrySfx,
  playSuccessChimeSfx,
  speakFeedback,
  speakGameIntro,
  speakText,
} from '../utils/audio';

interface ShapesScreenProps {
  initialDifficulty: ActivityDifficulty;
  voiceEnabled: boolean;
  soundEnabled: boolean;
  onChangeDifficulty: (diff: ActivityDifficulty) => void;
  onRoundComplete: (stars: number) => {
    newStickerIds: string[];
    newBadgeIds: string[];
    leveledUp: boolean;
    newDifficulty: ActivityDifficulty;
  };
  onGentleRetry: () => void;
  onGoHub: () => void;
}

export function ShapesScreen({
  initialDifficulty,
  voiceEnabled,
  soundEnabled,
  onChangeDifficulty,
  onRoundComplete,
  onGentleRetry,
  onGoHub,
}: ShapesScreenProps) {
  const [difficulty, setDifficulty] = useState<ActivityDifficulty>(initialDifficulty);
  const [round, setRound] = useState<ShapeRound>(() =>
    generateShapeRound(initialDifficulty)
  );
  const [step, setStep] = useState(1);
  const [completed, setCompleted] = useState(0);
  const [status, setStatus] = useState<'playing' | 'success' | 'retry'>('playing');
  const [feedback, setFeedback] = useState('');
  const [mood, setMood] = useState<CompanionMood>('idle');
  const [wrongChoice, setWrongChoice] = useState<ShapeKind | null>(null);
  const [showFinale, setShowFinale] = useState(false);
  const [earnedStickers, setEarnedStickers] = useState<string[]>([]);
  const [earnedBadges, setEarnedBadges] = useState<string[]>([]);

  const hasIntroRef = useRef(false);

  useEffect(() => {
    setDifficulty(initialDifficulty);
  }, [initialDifficulty]);

  useEffect(() => {
    if (!hasIntroRef.current) {
      hasIntroRef.current = true;
      speakGameIntro('shapes', round.prompt, voiceEnabled);
    } else {
      speakFeedback('next', voiceEnabled, { thenText: round.prompt });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round]);

  const startFreshSeries = (diff = difficulty) => {
    setDifficulty(diff);
    onChangeDifficulty(diff);
    setStep(1);
    setCompleted(0);
    setEarnedStickers([]);
    setEarnedBadges([]);
    setShowFinale(false);
    setRound(generateShapeRound(diff));
    setStatus('playing');
    setFeedback('');
    setMood('idle');
    setWrongChoice(null);
  };

  const advanceQuestion = () => {
    if (completed >= ROUND_LENGTH) {
      setShowFinale(true);
      return;
    }
    setStep((s) => s + 1);
    setRound(generateShapeRound(difficulty, round.target));
    setStatus('playing');
    setFeedback('');
    setMood('idle');
    setWrongChoice(null);
  };

  const handlePick = (shape: ShapeKind) => {
    if (status === 'success') return;
    if (shape === round.target) {
      playSuccessChimeSfx(soundEnabled);
      const praise = pickOne(PRAISE_PHRASES);
      setStatus('success');
      setMood('happy');
      setWrongChoice(null);
      const nextDone = completed + 1;
      setCompleted(nextDone);
      const isLast = nextDone >= ROUND_LENGTH;
      const out = onRoundComplete(isLast ? 1 + ROUND_TROPHY_BONUS : 1);
      if (out.newStickerIds.length) {
        setEarnedStickers((p) => Array.from(new Set([...p, ...out.newStickerIds])));
      }
      if (out.newBadgeIds.length) {
        setEarnedBadges((p) => Array.from(new Set([...p, ...out.newBadgeIds])));
      }
      if (out.leveledUp) setDifficulty(out.newDifficulty);
      const levelMsg = out.leveledUp ? ' Level Up! Now playing with all 8 shapes!' : '';
      const spoke = speakFeedback('praise', voiceEnabled, {
        alsoLevelUp: out.leveledUp,
        thenClipId: isLast ? 'milestone_trophy' : undefined,
      });
      setFeedback(`${spoke} You found the ${round.targetName}!${levelMsg}`);
      if (isLast) {
        window.setTimeout(() => setShowFinale(true), 900);
      }
    } else {
      playGentleRetrySfx(soundEnabled);
      onGentleRetry();
      setStatus('retry');
      setMood('encourage');
      setWrongChoice(shape);
      const pickedName =
        SHAPES_CATALOG.find((s) => s.kind === shape)?.name ?? shape;
      const msg = `That is a ${pickedName}. ${round.hint}`;
      setFeedback(msg);
      speakFeedback('retry', voiceEnabled, { thenText: msg });
    }
  };

  const handleHint = () => {
    setMood('hint');
    setFeedback(round.hint);
    speakText(round.hint, true);
  };

  return (
    <main className="w-full max-w-5xl mx-auto px-4 sm:px-6 pb-10 pt-2">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex flex-wrap items-center gap-3">
          <RoundProgressBar
            currentStep={step}
            totalSteps={ROUND_LENGTH}
            completedCount={completed}
          />
          <div className="flex items-center gap-1.5 bg-[#F0FDFA] p-1.5 rounded-2xl border-2 border-[#99F6E4]">
            <button
              type="button"
              onClick={() => startFreshSeries('easy')}
              className={`px-3.5 py-1.5 rounded-xl font-display font-bold text-sm cursor-pointer ${
                difficulty === 'easy'
                  ? 'bg-[#0D9488] text-white'
                  : 'text-[#115E59]'
              }`}
            >
              5 Shapes
            </button>
            <button
              type="button"
              onClick={() => startFreshSeries('medium')}
              className={`px-3.5 py-1.5 rounded-xl font-display font-bold text-sm cursor-pointer ${
                difficulty === 'medium'
                  ? 'bg-[#0D9488] text-white'
                  : 'text-[#115E59]'
              }`}
            >
              All 8
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleHint}
            className="toy-btn flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-[#FEF3C7] text-[#92400E] font-display font-bold text-sm sm:text-base border-2 border-[#FBBF24] shadow-[0_4px_0_#D97706] cursor-pointer"
          >
            <Lightbulb className="w-5 h-5" />
            <span>Hint</span>
          </button>
          <button
            type="button"
            onClick={() => speakText(round.prompt, true)}
            className="toy-btn flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-[#E0F2FE] text-[#0369A1] font-display font-bold text-sm sm:text-base border-2 border-[#7DD3FC] shadow-[0_4px_0_#38BDF8] cursor-pointer"
          >
            <Volume2 className="w-5 h-5" />
            <span>Listen</span>
          </button>
        </div>
      </div>

      <section className="rounded-[32px] bg-[#FFFDF8] border-3 border-[#5EEAD4] shadow-[0_10px_0_#0D948822,0_16px_30px_rgba(74,48,24,0.08)] p-5 sm:p-8">
        <div className="flex flex-col sm:flex-row items-center gap-4 mb-6">
          <AnimalCompanion
            animal={ANIMALS.oliver}
            mood={mood}
            bgColor="#F0FDFA"
            borderColor="#5EEAD4"
          />
          <div className="flex-1 text-center sm:text-left">
            <h1 className="font-display font-bold text-3xl sm:text-4xl text-[#3A2514]">
              {round.prompt}
            </h1>
            <p className="text-[#6B5038] font-bold text-base mt-1">
              Tap the matching friendly shape!
            </p>
          </div>
        </div>

        {/* Shape Choice Cards */}
        <div
          className={`grid gap-4 sm:gap-5 mb-6 ${
            round.choices.length === 4
              ? 'grid-cols-2 md:grid-cols-4'
              : 'grid-cols-1 sm:grid-cols-3'
          }`}
        >
          {round.choices.map((kind) => {
            const def = SHAPES_CATALOG.find((s) => s.kind === kind)!;
            const isWinner = status === 'success' && kind === round.target;
            const isWrong = wrongChoice === kind;

            return (
              <button
                key={kind}
                type="button"
                onClick={() => handlePick(kind)}
                aria-label={`Shape ${def.name}`}
                style={{
                  backgroundColor: isWinner ? '#DCFCE7' : def.bgHex,
                  borderColor: isWinner
                    ? '#22C55E'
                    : isWrong
                      ? '#FBBF24'
                      : def.colorHex,
                }}
                className={`toy-card rounded-[28px] border-4 p-5 sm:p-6 flex flex-col items-center justify-center gap-3 cursor-pointer ${
                  isWinner
                    ? 'scale-105 shadow-[0_8px_0_#15803D33]'
                    : isWrong
                      ? 'anim-wiggle'
                      : 'shadow-[0_7px_0_rgba(74,48,24,0.08)]'
                }`}
              >
                <ShapeCharacterSvg
                  kind={kind}
                  className="w-24 h-24 sm:w-28 sm:h-28"
                />
                {!round.askByTrait || status === 'success' || isWrong ? (
                  <span className="font-display font-bold text-xl text-[#3A2514]">
                    {def.name}
                  </span>
                ) : (
                  <span className="font-display font-bold text-base text-[#786A5A]">
                    Tap me!
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col items-center gap-4">
          {feedback && (
            <div
              className={`rounded-2xl px-6 py-3 font-display font-bold text-lg sm:text-xl border-2 text-center anim-pop-in ${
                status === 'success'
                  ? 'bg-[#DCFCE7] border-[#4ADE80] text-[#14532D]'
                  : 'bg-[#FEF3C7] border-[#FBBF24] text-[#78350F]'
              }`}
            >
              {feedback}
            </div>
          )}

          {status === 'success' && completed < ROUND_LENGTH && (
            <button
              type="button"
              onClick={advanceQuestion}
              className="toy-btn flex items-center gap-2 px-8 py-4 rounded-3xl bg-[#10B981] text-white font-display font-bold text-2xl border-4 border-white shadow-[0_7px_0_#047857] cursor-pointer"
            >
              <StarIcon className="w-7 h-7" />
              <span>Next Puzzle!</span>
            </button>
          )}
        </div>
      </section>

      {showFinale && (
        <RoundCelebration
          animal={ANIMALS.oliver}
          gameTitle="Shape Match"
          roundStarsEarned={ROUND_LENGTH}
          unlockedStickerIds={earnedStickers}
          unlockedBadgeIds={earnedBadges}
          onPlayAgain={() => startFreshSeries()}
          onGoHub={onGoHub}
        />
      )}
    </main>
  );
}
