import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Volume2,
  X,
} from 'lucide-react';
import { AnimalCharacter, ANIMALS } from '../game/catalog';
import {
  clampStoryFrameIndex,
  FriendStory,
  StoryOverlayKind,
} from '../game/friendStories';
import { subscribeStoryProgress } from '../utils/audio';
import { NatureStickerSvg, StickerIconSvg } from './StorybookArt';

interface FriendStoryPopupProps {
  story: FriendStory;
  animal: AnimalCharacter;
  bounceSeq: number;
  onReplayAudio: () => void;
  onSwitchStory: () => void;
  onClose: () => void;
}

function CharacterCutout({
  animalId,
  sizeClass,
  className = '',
  flip = false,
}: {
  animalId: keyof typeof ANIMALS;
  sizeClass: string;
  className?: string;
  flip?: boolean;
}) {
  const char = ANIMALS[animalId];
  return (
    <div
      className={`rounded-full bg-[#FAF4E4]/92 border-3 border-[#FFFDF8] shadow-[0_6px_14px_rgba(74,48,24,0.16)] flex items-center justify-center overflow-hidden ${sizeClass} ${className}`}
    >
      <img
        src={char.image}
        alt={char.name}
        referrerPolicy="no-referrer"
        className={`w-[92%] h-[92%] object-contain mix-blend-multiply ${flip ? '-scale-x-100' : ''}`}
      />
    </div>
  );
}

function StorySceneOverlay({ kind }: { kind: StoryOverlayKind }) {
  if (kind === 'none') return null;

  switch (kind) {
    case 'morningDaisies':
      return (
        <div className="pointer-events-none absolute inset-0 flex items-end justify-between px-6 pb-4">
          <div className="flex items-end gap-2">
            <CharacterCutout animalId="pip" sizeClass="w-24 h-24 sm:w-28 sm:h-28" />
          </div>
          <div className="flex items-center gap-2 mb-2">
            <NatureStickerSvg icon="clover" className="w-12 h-12 sm:w-14 sm:h-14 drop-shadow-sm" />
            <StickerIconSvg icon="sun" className="w-12 h-12 sm:w-14 sm:h-14 drop-shadow-sm" />
          </div>
        </div>
      );

    case 'ribbonAndAnts':
      return (
        <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-end px-4">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-[#FFFDF8]/92 border-2 border-[#F9A8D4] shadow-sm">
            <svg viewBox="0 0 64 40" className="w-12 h-8" aria-hidden="true">
              <path
                d="M12 20 C20 6, 30 16, 32 20 C34 16, 44 6, 52 20 C44 26, 36 22, 32 20 C28 22, 20 26, 12 20 Z"
                fill="#F472B6"
                stroke="#BE185D"
                strokeWidth="2.5"
              />
              <circle cx="32" cy="20" r="4" fill="#FBCFE8" stroke="#BE185D" strokeWidth="2" />
              <path d="M29 24 L22 36 M35 24 L42 36" stroke="#BE185D" strokeWidth="3" strokeLinecap="round" />
            </svg>
            <NatureStickerSvg icon="ladybug" className="w-8 h-8" />
          </div>
        </div>
      );

    case 'antTeamReturn':
      return (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center gap-5 px-4">
          <CharacterCutout animalId="pip" sizeClass="w-24 h-24 sm:w-28 sm:h-28" />
          <div className="flex flex-col items-center gap-1.5">
            <div className="flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-[#FFFDF8]/92 border-2 border-[#86EFAC] shadow-sm">
              <NatureStickerSvg icon="clover" className="w-10 h-10" />
              <StickerIconSvg icon="rainbow" className="w-10 h-10" />
            </div>
          </div>
        </div>
      );

    case 'twoCarrots':
      return (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center gap-4 px-4">
          <CharacterCutout animalId="pip" sizeClass="w-24 h-24 sm:w-28 sm:h-28" />
          <div className="flex items-center gap-2 px-3 py-2 rounded-3xl bg-[#FFFDF8]/90 border-2 border-[#FDBA74] shadow-sm">
            <StickerIconSvg icon="carrot" className="w-12 h-12 sm:w-14 sm:h-14" />
            <StickerIconSvg icon="carrot" className="w-12 h-12 sm:w-14 sm:h-14" />
          </div>
        </div>
      );

    case 'doubleSmiles':
      return (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center gap-4 px-4">
          <CharacterCutout animalId="pip" sizeClass="w-24 h-24 sm:w-28 sm:h-28" />
          <div className="flex items-center gap-2 px-3 py-2 rounded-3xl bg-[#FFFDF8]/90 border-2 border-[#FDE047] shadow-sm">
            <NatureStickerSvg icon="sunflower" className="w-12 h-12 sm:w-14 sm:h-14" />
            <StickerIconSvg icon="sun" className="w-12 h-12 sm:w-14 sm:h-14" />
          </div>
        </div>
      );

    case 'bearHelpsPip':
      return (
        <div className="pointer-events-none absolute inset-0 flex items-end justify-center gap-5 pb-4 px-4">
          <CharacterCutout animalId="barnaby" sizeClass="w-26 h-26 sm:w-30 sm:h-30" />
          <CharacterCutout animalId="pip" sizeClass="w-20 h-20 sm:w-24 sm:h-24" />
        </div>
      );

    case 'bearAndPipSmile':
      return (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center gap-4 px-4">
          <CharacterCutout animalId="barnaby" sizeClass="w-24 h-24 sm:w-28 sm:h-28" />
          <StickerIconSvg icon="sun" className="w-11 h-11 sm:w-12 sm:h-12" />
          <CharacterCutout animalId="pip" sizeClass="w-24 h-24 sm:w-28 sm:h-28" />
        </div>
      );

    case 'ducklingInGrass':
      return (
        <div className="pointer-events-none absolute inset-0 flex items-end justify-center gap-4 pb-4 px-4">
          <CharacterCutout animalId="barnaby" sizeClass="w-24 h-24 sm:w-28 sm:h-28" />
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-3xl bg-[#FFFDF8]/92 border-2 border-[#FDE047] shadow-sm mb-2">
            <NatureStickerSvg icon="clover" className="w-9 h-9" />
            <NatureStickerSvg icon="bluebird" className="w-10 h-10" />
          </div>
        </div>
      );

    case 'fiveSteps':
      return (
        <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center px-3">
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFFDF8]/92 border-2 border-[#7DD3FC] shadow-sm font-display font-bold text-xs sm:text-sm text-[#0369A1]">
            {[1, 2, 3, 4, 5].map((n) => (
              <span
                key={n}
                className="w-6 h-6 rounded-full bg-[#E0F2FE] border border-[#38BDF8] flex items-center justify-center"
              >
                {n}
              </span>
            ))}
          </div>
        </div>
      );

    case 'miloAndOliver':
      return (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center gap-5 px-4">
          <CharacterCutout animalId="milo" sizeClass="w-24 h-24 sm:w-28 sm:h-28" />
          <CharacterCutout animalId="oliver" sizeClass="w-24 h-24 sm:w-28 sm:h-28" />
        </div>
      );

    case 'berryButterflies':
      return (
        <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-end px-4">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-[#FFFDF8]/92 border-2 border-[#FDA4AF] shadow-sm">
            <StickerIconSvg icon="berry" className="w-9 h-9" />
            <StickerIconSvg icon="butterfly" className="w-9 h-9" />
          </div>
        </div>
      );

    case 'miloTruth':
      return (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center gap-5 px-4">
          <CharacterCutout animalId="milo" sizeClass="w-24 h-24 sm:w-28 sm:h-28" />
          <CharacterCutout animalId="barnaby" sizeClass="w-24 h-24 sm:w-28 sm:h-28" />
        </div>
      );

    case 'freshBerries':
      return (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center gap-3 px-4">
          <CharacterCutout animalId="milo" sizeClass="w-22 h-22 sm:w-24 sm:h-24" />
          <div className="flex items-center gap-1.5 px-3 py-2 rounded-3xl bg-[#FFFDF8]/90 border-2 border-[#A7F3D0] shadow-sm">
            <StickerIconSvg icon="berry" className="w-10 h-10 sm:w-12 sm:h-12" />
            <StickerIconSvg icon="berry" className="w-10 h-10 sm:w-12 sm:h-12" />
          </div>
          <CharacterCutout animalId="barnaby" sizeClass="w-22 h-22 sm:w-24 sm:h-24" />
        </div>
      );

    case 'morningPip':
      return (
        <div className="pointer-events-none absolute inset-0 flex items-end justify-center gap-4 pb-4 px-4">
          <NatureStickerSvg icon="sunflower" className="w-14 h-14 sm:w-16 sm:h-16" />
          <CharacterCutout animalId="pip" sizeClass="w-24 h-24 sm:w-28 sm:h-28" />
          <NatureStickerSvg icon="sunflower" className="w-14 h-14 sm:w-16 sm:h-16" />
        </div>
      );

    case 'steadyBarnaby':
      return (
        <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-end px-4">
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-2xl bg-[#FFFDF8]/90 border-2 border-[#7DD3FC] shadow-sm">
            <NatureStickerSvg icon="pineTree" className="w-9 h-9" />
          </div>
        </div>
      );

    case 'allFourFriends':
      return (
        <div className="pointer-events-none absolute inset-0 flex items-end justify-center gap-2 sm:gap-3 pb-4 px-3">
          <CharacterCutout animalId="pip" sizeClass="w-16 h-16 sm:w-20 sm:h-20" />
          <CharacterCutout animalId="barnaby" sizeClass="w-16 h-16 sm:w-20 sm:h-20" />
          <CharacterCutout animalId="milo" sizeClass="w-16 h-16 sm:w-20 sm:h-20" />
          <CharacterCutout animalId="oliver" sizeClass="w-16 h-16 sm:w-20 sm:h-20" />
        </div>
      );
  }
}

export function FriendStoryPopup({
  story,
  animal,
  bounceSeq,
  onReplayAudio,
  onSwitchStory,
  onClose,
}: FriendStoryPopupProps) {
  const [frameIndex, setFrameIndex] = useState(0);
  const [autoFollow, setAutoFollow] = useState(true);
  const swipeStartX = useRef<number | null>(null);
  const frames = story.frames;

  // Reset to page 1 with automatic story follow whenever the story changes
  useEffect(() => {
    setFrameIndex(0);
    setAutoFollow(true);
  }, [story.id, bounceSeq]);

  // Turn illustration pages automatically as voice narration progresses
  useEffect(() => {
    if (!autoFollow || frames.length <= 1) return;
    return subscribeStoryProgress((fraction) => {
      const next = Math.min(
        frames.length - 1,
        Math.floor(fraction * frames.length)
      );
      setFrameIndex(next);
    });
  }, [autoFollow, frames.length, story.id]);

  const activeFrame = frames[clampStoryFrameIndex(frameIndex, frames.length)];

  const goToFrame = (idx: number) => {
    setAutoFollow(false);
    setFrameIndex(clampStoryFrameIndex(idx, frames.length));
  };

  const handleStep = (delta: number) => {
    setAutoFollow(false);
    setFrameIndex((prev) => clampStoryFrameIndex(prev + delta, frames.length));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    swipeStartX.current = e.clientX;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (swipeStartX.current === null) return;
    const dx = e.clientX - swipeStartX.current;
    swipeStartX.current = null;
    if (dx <= -36 && frameIndex < frames.length - 1) {
      handleStep(1);
    } else if (dx >= 36 && frameIndex > 0) {
      handleStep(-1);
    }
  };

  return (
    <>
      <div
        onClick={onClose}
        aria-hidden="true"
        className="fixed inset-0 z-25 bg-[#16324f]/32 backdrop-blur-[2px]"
      />
      <div className="fixed inset-x-0 top-12 bottom-34 sm:top-14 sm:bottom-44 z-30 flex items-center justify-center px-3 sm:px-4 pointer-events-none">
        <section
          role="dialog"
          aria-modal="false"
          aria-label={`${animal.name}'s Story: ${story.title}`}
          data-testid="friend-story-card"
          data-story-id={story.id}
          data-story-slot={story.slot}
          data-story-frame={frameIndex}
          style={{
            borderColor: animal.accentHex,
            boxShadow: `0 10px 0 ${animal.accentHex}33, 0 22px 42px rgba(22,50,79,0.24)`,
          }}
          className="pointer-events-auto relative w-full max-w-2xl max-h-full overflow-y-auto rounded-[28px] bg-[#FFFDF8] border-4 p-3.5 sm:p-5 anim-pop-in"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close story"
            data-testid="close-friend-story"
            className="toy-btn absolute top-2.5 right-2.5 z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#FEF3C7] text-[#78350F] border-2 border-[#FDE68A] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" strokeWidth={2.8} />
          </button>

          {/* Storybook Header */}
          <div className="flex items-center gap-3 pr-10 mb-2.5">
            <div
              key={bounceSeq}
              style={{
                backgroundColor: animal.softBg,
                borderColor: animal.accentHex,
              }}
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-full border-3 flex items-center justify-center shrink-0 anim-bounce-once"
            >
              <img
                src={animal.image}
                alt={animal.name}
                referrerPolicy="no-referrer"
                className="w-[88%] h-[88%] object-contain rounded-full mix-blend-multiply"
              />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] sm:text-xs font-extrabold uppercase tracking-wide">
                <span
                  className="flex items-center gap-1"
                  style={{ color: animal.accentHex }}
                >
                  <BookOpen className="w-3.5 h-3.5" strokeWidth={2.6} />
                  {animal.name} • Story {story.slot} of 2
                </span>
                <span className="text-[#7A5B3E]">{story.themeLabel}</span>
              </div>
              <h2 className="font-display font-bold text-lg sm:text-2xl text-[#3A2514] leading-tight">
                {story.title}
              </h2>
            </div>
          </div>

          {/* Swipeable Soft Watercolor Storybook Illustration Stage */}
          <div
            data-testid="story-illustration-stage"
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUp}
            onPointerCancel={() => {
              swipeStartX.current = null;
            }}
            style={{ borderColor: `${animal.accentHex}55` }}
            className="relative w-full h-48 sm:h-60 rounded-[22px] overflow-hidden border-3 bg-[#FAF4E4] shadow-[inset_0_0_24px_rgba(250,244,228,0.65)] touch-pan-y select-none cursor-grab active:cursor-grabbing"
          >
            <img
              key={activeFrame.id}
              src={activeFrame.image}
              alt={activeFrame.alt}
              referrerPolicy="no-referrer"
              draggable={false}
              style={{
                objectPosition: activeFrame.focalPosition ?? '50% 50%',
                transform: `scale(${activeFrame.zoomScale ?? 1})`,
              }}
              className="w-full h-full object-cover transition-transform duration-500 ease-out"
            />
            {/* Soft watercolor warm paper vignette */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                boxShadow: 'inset 0 0 28px rgba(250, 244, 228, 0.72)',
              }}
              aria-hidden="true"
            />

            {activeFrame.overlayKind && (
              <StorySceneOverlay kind={activeFrame.overlayKind} />
            )}

            {/* Left / Right Page Turn Buttons */}
            <button
              type="button"
              data-testid="story-frame-prev"
              onClick={(e) => {
                e.stopPropagation();
                handleStep(-1);
              }}
              disabled={frameIndex === 0}
              aria-label="Previous picture"
              className="toy-btn absolute left-2 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-[#FFFDF8]/92 text-[#3A2514] border-2 border-[#E7D8C3] shadow-md flex items-center justify-center cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-5 h-5" strokeWidth={2.8} />
            </button>
            <button
              type="button"
              data-testid="story-frame-next"
              onClick={(e) => {
                e.stopPropagation();
                handleStep(1);
              }}
              disabled={frameIndex === frames.length - 1}
              aria-label="Next picture"
              className="toy-btn absolute right-2 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-[#FFFDF8]/92 text-[#3A2514] border-2 border-[#E7D8C3] shadow-md flex items-center justify-center cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
            >
              <ChevronRight className="w-5 h-5" strokeWidth={2.8} />
            </button>

            <span className="pointer-events-none absolute top-2 left-2.5 px-2.5 py-0.5 rounded-full bg-[#FFFDF8]/90 border border-[#E7D8C3] font-display font-bold text-[11px] text-[#5C4128] tabular-nums">
              Scene {frameIndex + 1} / {frames.length}
            </span>
          </div>

          {/* Caption & Swipe Dots */}
          <div className="mt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 px-1">
            <p className="text-xs sm:text-sm font-extrabold text-[#6B5038] leading-snug">
              {activeFrame.caption}
            </p>
            <div className="flex items-center gap-1.5 shrink-0 self-center sm:self-auto">
              {frames.map((frame, i) => (
                <button
                  key={frame.id}
                  type="button"
                  data-testid={`story-frame-dot-${i}`}
                  aria-label={`Show scene ${i + 1}`}
                  onClick={() => goToFrame(i)}
                  style={{
                    backgroundColor:
                      i === frameIndex ? animal.accentHex : '#E5DCCB',
                  }}
                  className={`h-2.5 rounded-full transition-all cursor-pointer ${
                    i === frameIndex ? 'w-6' : 'w-2.5'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Story Narration Read-Along Box */}
          <p className="mt-2 font-body font-bold text-xs sm:text-sm text-[#4A3018] leading-relaxed bg-[#FFF9EC] rounded-2xl border-2 border-[#FDE68A]/70 p-2.5 sm:p-3 max-h-24 sm:max-h-28 overflow-y-auto">
            {story.text}
          </p>

          {/* Actions */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              data-testid="replay-friend-story"
              onClick={() => {
                setFrameIndex(0);
                setAutoFollow(true);
                onReplayAudio();
              }}
              style={{
                backgroundColor: animal.softBg,
                color: animal.accentHex,
                borderColor: animal.accentHex,
                boxShadow: `0 4px 0 ${animal.accentHex}33`,
              }}
              className="toy-btn flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-2xl border-2 font-display font-bold text-xs sm:text-sm cursor-pointer"
            >
              <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={2.7} />
              <span>Listen Again</span>
            </button>

            <button
              type="button"
              data-testid="switch-friend-story"
              onClick={onSwitchStory}
              style={{
                backgroundColor: animal.accentHex,
                boxShadow: `0 4px 0 rgba(58,37,20,0.28)`,
              }}
              className="toy-btn flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-2xl text-white font-display font-bold text-xs sm:text-sm cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" strokeWidth={2.7} />
              <span>Hear Story {story.slot === 1 ? 2 : 1}</span>
            </button>
          </div>
        </section>
      </div>
    </>
  );
}
