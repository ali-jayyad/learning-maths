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
  getHintPhaseByWeights,
  pickOne,
  ROUND_LENGTH,
  ROUND_TROPHY_BONUS,
  ShapeRound,
} from '../game/mathLogic';
import { useVoiceHintSync } from '../hooks/useVoiceHintSync';
import { ShapeCharacterSvg } from '../components/ShapeCharacterSvg';
import { StarIcon } from '../components/StorybookArt';
import { AnimalCompanion, CompanionMood } from '../components/AnimalCompanion';
import { RoundProgressBar } from '../components/RoundProgressBar';
import { RoundCelebration } from '../components/RoundCelebration';
import { GameAudioControls, GameLayoutShell } from '../components/GameLayoutShell';
import { AnimatedNextButton } from '../components/AnimatedNextButton';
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
  audioControls?: GameAudioControls;
  showControls?: boolean;
  onToggleControls?: () => void;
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
  audioControls,
  showControls,
  onToggleControls,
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
  const hintSync = useVoiceHintSync();
  const shapeHintPhase = getHintPhaseByWeights(
    hintSync.progress ?? -1,
    [0.62, 0.38],
    hintSync.isActive
  );

  const hasIntroRef = useRef(false);

  useEffect(() => {
    setDifficulty(initialDifficulty);
  }, [initialDifficulty]);

  useEffect(() => {
    hintSync.clearHint();
    if (!hasIntroRef.current) {
      hasIntroRef.current = true;
      speakGameIntro('shapes', round.prompt, voiceEnabled);
    } else {
      speakFeedback('next', voiceEnabled, { thenText: round.prompt });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round]);

  const startFreshSeries = (diff = difficulty) => {
    hintSync.clearHint();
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
    hintSync.clearHint();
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
      hintSync.clearHint();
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
      const article = pickedName === 'Oval' ? 'an' : 'a';
      const wrongLabel = `That is ${article} ${pickedName}.`;
      setFeedback(`${wrongLabel} ${round.hint}`);
      hintSync.playRetryWithHint(round.hint, voiceEnabled);
    }
  };

  const handleHint = () => {
    if (status === 'success') return;
    setMood('hint');
    setFeedback(round.hint);
    hintSync.playHint(round.hint);
  };

  const bottomControls = (
    <div className="flex items-center gap-1 bg-[#F0FDFA] p-1 rounded-xl border border-[#99F6E4]">
      <button
        type="button"
        onClick={() => startFreshSeries('easy')}
        className={`px-2.5 sm:px-3 py-1 rounded-lg font-display font-bold text-xs sm:text-sm cursor-pointer whitespace-nowrap ${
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
        className={`px-2.5 sm:px-3 py-1 rounded-lg font-display font-bold text-xs sm:text-sm cursor-pointer whitespace-nowrap ${
          difficulty === 'medium'
            ? 'bg-[#0D9488] text-white'
            : 'text-[#115E59]'
        }`}
      >
        All 8
      </button>
    </div>
  );

  return (
    <>
      <GameLayoutShell
        bottomControls={bottomControls}
        audioControls={audioControls}
        showControls={showControls}
        onToggleControls={onToggleControls}
      >
        <section className="rounded-[28px] bg-[#FFFDF8] border-3 border-[#5EEAD4] shadow-[0_8px_0_#0D948822,0_14px_24px_rgba(74,48,24,0.08)] p-3 sm:p-6 flex flex-col gap-3.5 sm:gap-5">
          {/* Compact Top Play Header */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-3">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <AnimalCompanion
                animal={ANIMALS.oliver}
                mood={mood}
                bgColor="#F0FDFA"
                borderColor="#5EEAD4"
                size="sm"
              />
              <h1 className="font-display font-bold text-lg sm:text-3xl text-[#3A2514] leading-tight">
                {round.prompt}
              </h1>
            </div>
            <div className="self-end sm:self-auto shrink-0">
              <RoundProgressBar
                currentStep={step}
                totalSteps={ROUND_LENGTH}
                completedCount={completed}
                compact
              />
            </div>
          </div>

          {/* Visible Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2 -mt-1">
            <button
              type="button"
              onClick={handleHint}
              disabled={status === 'success'}
              data-testid="shapes-hint-btn"
              className={`toy-btn flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl font-display font-bold text-xs sm:text-sm border-2 whitespace-nowrap ${
                status === 'success'
                  ? 'bg-[#F5F5F4] text-[#A8A29E] border-[#E7E5E4] opacity-60 cursor-not-allowed'
                  : 'bg-[#FEF3C7] text-[#92400E] border-[#FBBF24] shadow-[0_3px_0_#F59E0B] cursor-pointer'
              }`}
            >
              <Lightbulb className="w-4 h-4 shrink-0" strokeWidth={2.5} />
              <span>Hint</span>
            </button>
            <button
              type="button"
              onClick={() => speakText(round.prompt, true)}
              data-testid="shapes-listen-btn"
              className="toy-btn flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl bg-[#E0F2FE] text-[#0369A1] font-display font-bold text-xs sm:text-sm border-2 border-[#7DD3FC] shadow-[0_3px_0_#38BDF8] cursor-pointer whitespace-nowrap"
            >
              <Volume2 className="w-4 h-4 shrink-0" strokeWidth={2.5} />
              <span>Listen</span>
            </button>
          </div>

          {/* Shape Choice Cards */}
          <div
            data-testid="shapes-grid"
            data-hint-phase={shapeHintPhase ?? 'none'}
            className={
              status === 'success'
                ? 'flex justify-center'
                : `grid gap-2.5 sm:gap-5 ${
                    round.choices.length === 4
                      ? 'grid-cols-2 md:grid-cols-4'
                      : 'grid-cols-3'
                  }`
            }
          >
            {round.choices
              .filter((kind) => status !== 'success' || kind === round.target)
              .map((kind) => {
                const def = SHAPES_CATALOG.find((s) => s.kind === kind)!;
                const isWinner = status === 'success' && kind === round.target;
                const isWrong = wrongChoice === kind;
                const isHintTarget =
                  status !== 'success' && shapeHintPhase === 1 && kind === round.target;
                const isHintScan = status !== 'success' && shapeHintPhase === 0;

                return (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => handlePick(kind)}
                    data-testid={`shape-choice-${kind}`}
                    data-hint-highlighted={isHintTarget || isHintScan ? 'true' : 'false'}
                    aria-label={`Shape ${def.name}`}
                    style={{
                      backgroundColor: isWinner ? '#DCFCE7' : def.bgHex,
                      borderColor: isWinner
                        ? '#22C55E'
                        : isHintTarget
                          ? '#F59E0B'
                          : isWrong
                            ? '#FBBF24'
                            : def.colorHex,
                    }}
                    className={`toy-card rounded-[22px] sm:rounded-[28px] border-3 sm:border-4 p-3 sm:p-5 flex flex-col items-center justify-center gap-1.5 sm:gap-3 cursor-pointer ${
                      isWinner
                        ? 'scale-105 shadow-[0_6px_0_#15803D33] anim-pop-in w-full max-w-[240px]'
                        : isHintTarget
                          ? 'anim-hint-bounce ring-4 ring-[#FDE047] shadow-[0_6px_0_#D9770633]'
                          : isHintScan
                            ? 'anim-hint-bounce-soft shadow-[0_6px_0_rgba(74,48,24,0.08)]'
                            : isWrong
                              ? 'anim-wiggle'
                              : 'shadow-[0_6px_0_rgba(74,48,24,0.08)]'
                    }`}
                  >
                    <ShapeCharacterSvg
                      kind={kind}
                      className="w-16 h-16 sm:w-26 sm:h-26"
                    />
                    {!round.askByTrait || status === 'success' || isWrong ? (
                      <span className="font-display font-bold text-base sm:text-xl text-[#3A2514]">
                        {def.name}
                      </span>
                    ) : (
                      <span className="font-display font-bold text-xs sm:text-base text-[#786A5A]">
                        Tap me!
                      </span>
                    )}
                  </button>
                );
              })}
          </div>

          <div className="flex flex-col items-center gap-2.5">
            {status !== 'success' && feedback && (
              <div
                className="rounded-2xl px-4 py-2 font-display font-bold text-sm sm:text-lg border-2 text-center anim-pop-in bg-[#FEF3C7] border-[#FBBF24] text-[#78350F]"
              >
                {feedback}
              </div>
            )}

            {status === 'success' && completed < ROUND_LENGTH && (
              <AnimatedNextButton
                label="Next Puzzle!"
                onClick={advanceQuestion}
                voiceEnabled={voiceEnabled}
                variant="emerald"
              />
            )}
          </div>
        </section>
      </GameLayoutShell>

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
    </>
  );
}
