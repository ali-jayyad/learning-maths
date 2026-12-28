import React, { useEffect, useRef, useState } from 'react';
import { Lightbulb, Volume2 } from 'lucide-react';
import { ANIMALS, PRAISE_PHRASES, RETRY_PHRASES } from '../game/catalog';
import {
  ActivityDifficulty,
  CompareRound,
  generateCompareRound,
  getHintPhaseByWeights,
  numberWord,
  pickOne,
  pluralizeItem,
  ROUND_LENGTH,
  ROUND_TROPHY_BONUS,
} from '../game/mathLogic';
import { buildCompareHintSequence, HINT_VOCABULARY_CLIP_IDS } from '../game/hintSequences';
import { useVoiceHintSync } from '../hooks/useVoiceHintSync';
import { CollectibleItemSvg, StarIcon } from '../components/StorybookArt';
import { AnimalCompanion, CompanionMood } from '../components/AnimalCompanion';
import { RoundProgressBar } from '../components/RoundProgressBar';
import { RoundCelebration } from '../components/RoundCelebration';
import { GameAudioControls, GameLayoutShell } from '../components/GameLayoutShell';
import { AnimatedNextButton } from '../components/AnimatedNextButton';
import {
  playBasketDropSfx,
  playGentleRetrySfx,
  playSuccessChimeSfx,
  preloadVoiceClipsByIds,
  speakFeedback,
  speakGameIntro,
  speakText,
} from '../utils/audio';

interface CompareScreenProps {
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

export function CompareScreen({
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
}: CompareScreenProps) {
  const [difficulty, setDifficulty] = useState<ActivityDifficulty>(initialDifficulty);
  const [round, setRound] = useState<CompareRound>(() =>
    generateCompareRound(initialDifficulty)
  );
  const [step, setStep] = useState(1);
  const [completed, setCompleted] = useState(0);
  const [status, setStatus] = useState<'playing' | 'success' | 'retry'>('playing');
  const [feedback, setFeedback] = useState('');
  const [mood, setMood] = useState<CompanionMood>('idle');
  const [leftTapped, setLeftTapped] = useState<number[]>([]);
  const [rightTapped, setRightTapped] = useState<number[]>([]);
  const [wrongSide, setWrongSide] = useState<'left' | 'right' | null>(null);
  const [showFinale, setShowFinale] = useState(false);
  const [earnedStickers, setEarnedStickers] = useState<string[]>([]);
  const [earnedBadges, setEarnedBadges] = useState<string[]>([]);
  const hintSync = useVoiceHintSync();
  const compareHintPhase =
    hintSync.activeItemIndex !== null
      ? hintSync.activeItemIndex <= 2
        ? 0
        : hintSync.activeItemIndex <= 5
          ? 1
          : 2
      : getHintPhaseByWeights(
          hintSync.progress ?? -1,
          [0.36, 0.36, 0.28],
          hintSync.isActive
        );
  const activeHintSide =
    compareHintPhase === 0
      ? 'left'
      : compareHintPhase === 1
        ? 'right'
        : compareHintPhase === 2
          ? 'both'
          : 'none';

  const hasIntroRef = useRef(false);

  useEffect(() => {
    void preloadVoiceClipsByIds(HINT_VOCABULARY_CLIP_IDS);
  }, []);

  useEffect(() => {
    setDifficulty(initialDifficulty);
  }, [initialDifficulty]);

  useEffect(() => {
    hintSync.clearHint();
    if (!hasIntroRef.current) {
      hasIntroRef.current = true;
      speakGameIntro('compare', round.prompt, voiceEnabled);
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
    setRound(generateCompareRound(diff));
    setStatus('playing');
    setFeedback('');
    setMood('idle');
    setLeftTapped([]);
    setRightTapped([]);
    setWrongSide(null);
  };

  const advanceQuestion = () => {
    hintSync.clearHint();
    if (completed >= ROUND_LENGTH) {
      setShowFinale(true);
      return;
    }
    const prevKey = `${round.leftCount}v${round.rightCount}`;
    setStep((s) => s + 1);
    setRound(generateCompareRound(difficulty, prevKey));
    setStatus('playing');
    setFeedback('');
    setMood('idle');
    setLeftTapped([]);
    setRightTapped([]);
    setWrongSide(null);
  };

  const handleTapTreat = (
    e: React.MouseEvent,
    side: 'left' | 'right',
    idx: number
  ) => {
    e.stopPropagation();
    const list = side === 'left' ? leftTapped : rightTapped;
    const setter = side === 'left' ? setLeftTapped : setRightTapped;
    if (list.includes(idx)) return;
    const next = [...list, idx];
    setter(next);
    playBasketDropSfx(soundEnabled, next.length);
    speakText(numberWord(next.length), voiceEnabled, { rate: 1.0 });
  };

  const handlePickSide = (side: 'left' | 'right') => {
    if (status === 'success') return;
    if (side === round.answerSide) {
      hintSync.clearHint();
      playSuccessChimeSfx(soundEnabled);
      const praise = pickOne(PRAISE_PHRASES);
      setStatus('success');
      setMood('happy');
      setWrongSide(null);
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
      const levelMsg = out.leveledUp ? ' Level Up! Now comparing up to 10!' : '';
      if (out.leveledUp) setDifficulty(out.newDifficulty);
      const compareLine =
        round.mode === 'more'
          ? `${Math.max(round.leftCount, round.rightCount)} is more than ${Math.min(round.leftCount, round.rightCount)}!`
          : `${Math.min(round.leftCount, round.rightCount)} is fewer than ${Math.max(round.leftCount, round.rightCount)}!`;
      const spoke = speakFeedback('praise', voiceEnabled, {
        alsoLevelUp: out.leveledUp,
        thenClipId: isLast ? 'milestone_trophy' : undefined,
      });
      setFeedback(`${spoke} ${compareLine}${levelMsg}`);
      if (isLast) {
        window.setTimeout(() => setShowFinale(true), 900);
      }
    } else {
      playGentleRetrySfx(soundEnabled);
      onGentleRetry();
      setStatus('retry');
      setMood('encourage');
      setWrongSide(side);
      setFeedback(round.hint);
      hintSync.playRetryWithHintSequence(
        buildCompareHintSequence(round),
        round.hint,
        voiceEnabled
      );
    }
  };

  const handleHint = () => {
    if (status === 'success') return;
    setMood('hint');
    setFeedback(round.hint);
    hintSync.playHintSequence(buildCompareHintSequence(round), round.hint);
  };

  const renderPlate = (side: 'left' | 'right') => {
    const count = side === 'left' ? round.leftCount : round.rightCount;
    const item = side === 'left' ? round.leftItem : round.rightItem;
    const tapped = side === 'left' ? leftTapped : rightTapped;
    const isWinner = status === 'success' && round.answerSide === side;
    const isWrong = wrongSide === side;
    const isHintBounce =
      status !== 'success' && (activeHintSide === side || activeHintSide === 'both');
    const borderColor = isWinner
      ? '#22C55E'
      : isHintBounce
        ? '#F59E0B'
        : isWrong
          ? '#FBBF24'
          : side === 'left'
            ? '#FDA4AF'
            : '#7DD3FC';
    const bgColor = isWinner
      ? '#DCFCE7'
      : isHintBounce
        ? '#FEF3C7'
        : side === 'left'
          ? '#FFF1F2'
          : '#F0F9FF';

    return (
      <div
        data-testid={`compare-plate-${side}`}
        data-hint-highlighted={isHintBounce ? 'true' : 'false'}
        className={`flex-1 rounded-[24px] sm:rounded-[30px] border-3 sm:border-4 p-3 sm:p-5 flex flex-col items-center justify-between gap-2.5 sm:gap-4 transition-all ${
          isWinner
            ? 'scale-[1.02] shadow-[0_6px_0_#15803D33] anim-pop-in max-w-[360px] mx-auto w-full'
            : isHintBounce
              ? 'anim-hint-bounce ring-4 ring-[#FDE047]/80 shadow-[0_6px_0_#D9770633]'
              : isWrong
                ? 'anim-wiggle'
                : 'shadow-[0_6px_0_rgba(74,48,24,0.08)]'
        }`}
        style={{ backgroundColor: bgColor, borderColor }}
      >
        <div className="min-h-[82px] sm:min-h-[120px] flex flex-wrap items-center justify-center gap-1.5 sm:gap-2.5">
          {Array.from({ length: count }).map((_, idx) => {
            const ord = tapped.indexOf(idx);
            return (
              <button
                key={idx}
                type="button"
                onClick={(e) => handleTapTreat(e, side, idx)}
                aria-label={`Count ${side} ${pluralizeItem(item, 1)} ${idx + 1}`}
                className="relative w-10 h-10 sm:w-14 sm:h-14 hover:scale-110 transition-transform cursor-pointer"
              >
                <CollectibleItemSvg kind={item} className="w-full h-full" />
                {ord !== -1 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#FBBF24] border border-white text-[#451A03] font-display font-bold text-[10px] sm:text-xs flex items-center justify-center">
                    {ord + 1}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => handlePickSide(side)}
          data-testid={`compare-${side}`}
          className={`toy-btn w-full py-2.5 sm:py-3.5 rounded-2xl font-display font-bold text-lg sm:text-2xl text-white border-3 sm:border-4 border-white cursor-pointer ${
            isWinner
              ? 'bg-[#22C55E] shadow-[0_5px_0_#15803D]'
              : side === 'left'
                ? 'bg-[#E11D48] shadow-[0_5px_0_#9F1239]'
                : 'bg-[#0284C7] shadow-[0_5px_0_#075985]'
          }`}
        >
          {status === 'success'
            ? `${count} ${pluralizeItem(item, count)}!`
            : `This Plate!`}
        </button>
      </div>
    );
  };

  const bottomControls = (
    <div className="flex items-center gap-1 bg-[#FFF1F2] p-1 rounded-xl border border-[#FECDD3]">
      <button
        type="button"
        onClick={() => startFreshSeries('easy')}
        className={`px-2.5 sm:px-3 py-1 rounded-lg font-display font-bold text-xs sm:text-sm cursor-pointer whitespace-nowrap ${
          difficulty === 'easy'
            ? 'bg-[#E11D48] text-white'
            : 'text-[#9F1239]'
        }`}
      >
        1–6
      </button>
      <button
        type="button"
        onClick={() => startFreshSeries('medium')}
        className={`px-2.5 sm:px-3 py-1 rounded-lg font-display font-bold text-xs sm:text-sm cursor-pointer whitespace-nowrap ${
          difficulty === 'medium'
            ? 'bg-[#E11D48] text-white'
            : 'text-[#9F1239]'
        }`}
      >
        1–10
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
        <section className="rounded-[28px] bg-[#FFFDF8] border-3 border-[#FDA4AF] shadow-[0_8px_0_#E11D4822,0_14px_24px_rgba(74,48,24,0.08)] p-3 sm:p-5 flex flex-col gap-3">
          {/* Compact Top Play Header */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-3">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <AnimalCompanion
                animal={ANIMALS.pip}
                mood={mood}
                bgColor="#FFF1F2"
                borderColor="#FDA4AF"
                size="sm"
              />
              <h1 className="font-display font-bold text-lg sm:text-3xl text-[#3A2514] leading-tight">
                Which plate has{' '}
                <span
                  className={`inline-block px-2.5 py-0.5 rounded-xl border-2 ${
                    round.mode === 'more'
                      ? 'bg-[#DCFCE7] border-[#4ADE80] text-[#15803D]'
                      : 'bg-[#FEF3C7] border-[#FBBF24] text-[#B45309]'
                  }`}
                >
                  {round.mode.toUpperCase()}
                </span>
                ?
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
              data-testid="compare-hint-btn"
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
              data-testid="compare-listen-btn"
              className="toy-btn flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl bg-[#E0F2FE] text-[#0369A1] font-display font-bold text-xs sm:text-sm border-2 border-[#7DD3FC] shadow-[0_3px_0_#38BDF8] cursor-pointer whitespace-nowrap"
            >
              <Volume2 className="w-4 h-4 shrink-0" strokeWidth={2.5} />
              <span>Listen</span>
            </button>
          </div>

          <div
            data-testid="compare-plates"
            data-hint-active={activeHintSide}
            className="flex flex-col md:flex-row items-stretch justify-center gap-3 sm:gap-5"
          >
            {(status !== 'success' || round.answerSide === 'left') && renderPlate('left')}
            {(status !== 'success' || round.answerSide === 'right') && renderPlate('right')}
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
          animal={ANIMALS.pip}
          gameTitle="More or Fewer"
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
