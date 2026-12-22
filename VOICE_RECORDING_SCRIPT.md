# Sunny Paws Math — Voice Recording Script

This document lists **all 43 labeled voice clips** used offline by **Sunny Paws Math**, along with the exact filename and audio format needed so they drop straight into `public/audio/voices/`.

- **Already saved (AI-generated):** `6` clips (`num_0`, `num_1`, `num_2`, `num_3`, `ui_hub_welcome`, `sample_sunny`)
- **Still needed:** `37` clips
- **Tip:** You can record **just the 37 `[NEEDED]` clips**, or record **all 43 clips** if you want every number, menu, and puzzle prompt to share the exact same consistent human voice.

---

## Audio Format & Naming Requirements

| Setting | Required / Recommended |
| :--- | :--- |
| **File Naming** | Exact `<label>.mp3` matching the Label column below (lowercase, underscores, e.g. `praise_1.mp3`) |
| **Target Folder** | `public/audio/voices/` |
| **Format** | **MP3 (`.mp3`)** *(If recording in `.wav` or `.m4a` is easier for you, upload those with the exact `<label>` name and we can batch-convert them to `.mp3`.)* |
| **Channels** | Mono (`1` channel) |
| **Sample Rate** | `24000 Hz` (or `44100 Hz` / `48000 Hz`) |
| **Bitrate** | `56 kbps` – `128 kbps` |
| **Trimming / Volume** | Trim silence before/after each clip (~0.1–0.2s padding) and normalize so volume feels even across all clips. |
| **Delivery Style** | Warm, cheerful, smiling, clear articulation suited for a 5-year-old child—unhurried pace with natural pauses. |

---

## 1. Numbers (`0` to `10`)

Used for instant tap-counting feedback across Basket Count, Finger Fun, Add Together, Take Away, and Number Order.

| Status | Label | Filename | Exact Text to Speak |
| :---: | :--- | :--- | :--- |
| Saved | `num_0` | `num_0.mp3` | Zero |
| Saved | `num_1` | `num_1.mp3` | One |
| Saved | `num_2` | `num_2.mp3` | Two |
| Saved | `num_3` | `num_3.mp3` | Three |
| **NEEDED** | `num_4` | `num_4.mp3` | Four |
| **NEEDED** | `num_5` | `num_5.mp3` | Five |
| **NEEDED** | `num_6` | `num_6.mp3` | Six |
| **NEEDED** | `num_7` | `num_7.mp3` | Seven |
| **NEEDED** | `num_8` | `num_8.mp3` | Eight |
| **NEEDED** | `num_9` | `num_9.mp3` | Nine |
| **NEEDED** | `num_10` | `num_10.mp3` | Ten |

---

## 2. Game "How to Play" Guides (10 Games)

Spoken automatically when a child opens an activity for the first time in a session.

| Status | Label | Filename | Exact Text to Speak |
| :---: | :--- | :--- | :--- |
| **NEEDED** | `guide_counting` | `guide_counting.mp3` | Welcome to Basket Count! Drag the yummy treats into the basket and count along with me! |
| **NEEDED** | `guide_fingers` | `guide_fingers.mp3` | Welcome to Finger Fun! Tap the fingers to count, or play the finger quiz with Barnaby! |
| **NEEDED** | `guide_addition` | `guide_addition.mp3` | Welcome to Add Together! Count both groups of treats and tap how many there are all together! |
| **NEEDED** | `guide_subtraction` | `guide_subtraction.mp3` | Welcome to Take Away! Watch how many treats fly away, then tap how many are left! |
| **NEEDED** | `guide_compare` | `guide_compare.mp3` | Welcome to More or Fewer! Look at both plates, count the treats, and tap the right answer! |
| **NEEDED** | `guide_patterns` | `guide_patterns.mp3` | Welcome to Patterns! Say the picture pattern out loud and tap what comes next! |
| **NEEDED** | `guide_shapes` | `guide_shapes.mp3` | Welcome to Shape Match! Listen carefully and tap the smiling shape that matches! |
| **NEEDED** | `guide_order` | `guide_order.mp3` | Welcome to Number Order! Tap the stones from smallest number to biggest number to build the bridge! |
| **NEEDED** | `guide_tracing` | `guide_tracing.mp3` | Welcome to Number Trace! Start at the golden star and follow the dotted line to trace the number! |
| **NEEDED** | `guide_clock` | `guide_clock.mp3` | Welcome to Sunny Clock! The short orange hand is the hour, and the long teal hand is the minutes. Tap the matching time! |

---

## 3. Praise & Appreciation (Correct Answers)

Played at random whenever a child solves a puzzle correctly.

| Status | Label | Filename | Exact Text to Speak |
| :---: | :--- | :--- | :--- |
| **NEEDED** | `praise_1` | `praise_1.mp3` | Yay! You did it! |
| **NEEDED** | `praise_2` | `praise_2.mp3` | Awesome counting! |
| **NEEDED** | `praise_3` | `praise_3.mp3` | Super star job! |
| **NEEDED** | `praise_4` | `praise_4.mp3` | Hooray! That is right! |
| **NEEDED** | `praise_5` | `praise_5.mp3` | High five, math friend! |
| **NEEDED** | `praise_6` | `praise_6.mp3` | Wonderful job! You earned a star! |

---

## 4. Gentle Retry Encouragement

Played with warm, reassuring patience when a child taps a wrong answer.

| Status | Label | Filename | Exact Text to Speak |
| :---: | :--- | :--- | :--- |
| **NEEDED** | `retry_1` | `retry_1.mp3` | Almost! Let us try again together! |
| **NEEDED** | `retry_2` | `retry_2.mp3` | Good try! Give it another tap! |
| **NEEDED** | `retry_3` | `retry_3.mp3` | So close! Count one by one with me! |
| **NEEDED** | `retry_4` | `retry_4.mp3` | You got this! Try one more time! |

---

## 5. Next Puzzle Transitions

Played when moving to the next round inside a game.

| Status | Label | Filename | Exact Text to Speak |
| :---: | :--- | :--- | :--- |
| **NEEDED** | `next_1` | `next_1.mp3` | Here comes the next puzzle! |
| **NEEDED** | `next_2` | `next_2.mp3` | Ready for the next one? |
| **NEEDED** | `next_3` | `next_3.mp3` | Awesome! Let us try another fun one! |

---

## 6. Milestones & App Screens

Played on welcome screens, sticker book, level-ups, and trophy celebrations.

| Status | Label | Filename | Exact Text to Speak |
| :---: | :--- | :--- | :--- |
| **NEEDED** | `milestone_level_up` | `milestone_level_up.mp3` | Level up! You are getting so good at this! |
| **NEEDED** | `milestone_trophy` | `milestone_trophy.mp3` | Woohoo! You finished all five puzzles and won a shiny trophy! |
| **NEEDED** | `ui_title_welcome` | `ui_title_welcome.mp3` | Welcome to Sunny Paws Math! Tap Lets Play to start our counting adventure! |
| Saved | `ui_hub_welcome` | `ui_hub_welcome.mp3` | Hi friend! Pick a fun game to play! |
| **NEEDED** | `ui_voice_on` | `ui_voice_on.mp3` | Voice guide is on! |
| **NEEDED** | `ui_sticker_welcome` | `ui_sticker_welcome.mp3` | Welcome to your sticker book! Tap a sticker to hear its name! |

---

## 7. Voice Style Previews (Grown-Up Corner)

Played when previewing narrator styles in Grown-Up Corner.

| Status | Label | Filename | Tone Note | Exact Text to Speak |
| :---: | :--- | :--- | :--- | :--- |
| Saved | `sample_sunny` | `sample_sunny.mp3` | Warm, cheerful storybook host | Yay! Hi friend! Ready to count and smile together? |
| **NEEDED** | `sample_playful` | `sample_playful.mp3` | Upbeat, lively & energetic | Woohoo! Let us hop, count, and earn shiny stars! |
| **NEEDED** | `sample_cozy` | `sample_cozy.mp3` | Soft, calm preschool teacher | Hello little star! Take your time and let us learn together. |

---

## Quick Checklist Before Handing Files Back

1. Name each file using its exact **Label** (e.g., `guide_counting.mp3`, `praise_1.mp3`).
2. Save as `.mp3` (mono, 24 kHz or 44.1 kHz, 56–128 kbps) — or `.wav`/`.m4a` if you want us to convert them for you.
3. Once placed into `public/audio/voices/`, run `npm run sync:voices` so `public/audio/voices/manifest.json` registers all 43 clips for offline use.
