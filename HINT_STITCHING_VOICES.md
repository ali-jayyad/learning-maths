# Sunny Paws Math — AI Voice Generator Guide for Stitched Hints

Use this sheet to generate the **25 short reusable clips** that stitch smoothly with the existing `num_0..10.mp3` and `item_*.mp3` files so random and state-based hints work **100% offline** in a single consistent voice.

> **Smart fallback built in:** Until all clips for a game's stitched hint are saved in `public/audio/voices/`, that game automatically uses its single full-sentence hint so two different voices are never mixed together. As soon as the `.mp3` files are dropped in and the app restarts/builds, stitched hints and exact beat-synced bouncing activate automatically!

---

## Global AI Voice Settings (Important for Smooth Stitching!)

- **Use the exact same voice & style (`sunny`)** as your existing clips — do not switch voice model, speaker, or speed between clips.
- **Recommended tone:** Warm, cheerful, smiling preschool narrator (gentle, steady pace ~0.95x–1.0x).
- **Same seed / stability:** If your generator supports it (ElevenLabs, Gemini TTS, PlayHT, etc.), keep **Stability / Consistency medium-high (~65–75%)** and **Style low (~15–25%)** so short fragments don't spike wildly in pitch.
- **Why trailing punctuation matters:** Notice the difference between **mid-sentence clips** (open, continuing cadence — avoid hard falling period energy) and **end-of-sentence clips** (warm resolved smile).
- **Audio cleanup before saving to `public/audio/voices/`:**
  1. Trim leading silence to **~20–30 ms** and trailing silence to **~50–80 ms** (so stitched words flow naturally without awkward gaps).
  2. Export as **mono MP3** (44.1 kHz or 24 kHz, 64–96 kbps).
  3. Normalize loudness across clips to **~ -16 LUFS** so no single word jumps out louder than the rest.
- **Pro tip for single-word / short clips (plurals & `"Add"`, `"Tap"`):** Some AI generators rush or distort isolated words. If a clip sounds flat or abrupt, generate it inside a dummy sentence and trim it out (e.g., generate `"I see apples, please."` and cut `"apples"`, or generate `"Now, add three."` and cut `"add"`).

---

## 1. Pattern Match Hints (2 clips)

**How it stitches:**
`hint_pattern_intro` → `item_apple` → `item_berry` → `item_apple` → `item_berry` → `hint_pattern_outro`
*(Each tile bounces on the exact moment its `item_*.mp3` plays!)*

| Filename | Text to Generate (with cadence) | Delivery / Expression Note |
| :--- | :--- | :--- |
| `hint_pattern_intro.mp3` | `Say it with me...` | Cheerful, inviting, **slight upward open ending** (leading into the list — do not drop pitch at the end). |
| `hint_pattern_outro.mp3` | `Hmm... what comes next?` | Playful, curious, warm **rising question tone** on "next?". |

---

## 2. More or Fewer Hints (4 clips)

**How it stitches:**
`hint_compare_left` → `num_2` → `items_apple` → `hint_compare_right` → `num_5` → `items_berry` → `hint_compare_tap_more`

| Filename | Text to Generate (with cadence) | Delivery / Expression Note |
| :--- | :--- | :--- |
| `hint_compare_left.mp3` | `Count the left plate:` | Friendly, clear, open continuing cadence after "plate" so the number flows right after. |
| `hint_compare_right.mp3` | `Now, count the right plate:` | Warm rhythmic match to `hint_compare_left`; brief natural beat after "Now", open ending after "plate". |
| `hint_compare_tap_more.mp3` | `Tap the plate with more!` | Upbeat, encouraging smile; gentle emphasis on **"more!"**. |
| `hint_compare_tap_fewer.mp3` | `Tap the plate with fewer!` | Upbeat, encouraging smile; gentle emphasis on **"fewer!"**. |

---

## 3. Add Together Hints (3 clips)

**How it stitches:**
`hint_add_first` → `num_3` → `hint_add_then` → `num_2` → `hint_add_more_fingers`

| Filename | Text to Generate (with cadence) | Delivery / Expression Note |
| :--- | :--- | :--- |
| `hint_add_first.mp3` | `Count the first group:` | Calm, encouraging, open continuing tone so the number connects smoothly. |
| `hint_add_then.mp3` | `Now count...` | Soft rising bridge cadence leading directly into the next number. |
| `hint_add_more_fingers.mp3` | `...more on your fingers!` | Cheerful finishing tone; connects immediately after a number (e.g., `"...two... more on your fingers!"`). |

---

## 4. Take Away Hints (3 clips)

**How it stitches:**
`hint_sub_start` → `num_5` → `num_2` → `hint_sub_faded_out` → `hint_sub_count_left`

| Filename | Text to Generate (with cadence) | Delivery / Expression Note |
| :--- | :--- | :--- |
| `hint_sub_start.mp3` | `Start with` | Warm, neutral-upward continuing cadence (avoid a falling stop after "with"). |
| `hint_sub_faded_out.mp3` | `...are faded out.` | Gentle, clear continuation connecting smoothly after a number (e.g., `"Two are faded out."`), soft landing on "out." |
| `hint_sub_count_left.mp3` | `Count the bright ones left!` | Bright, cheerful encouraging close with light emphasis on **"bright"**. |

---

## 5. Basket Count Hints (7 clips)

**How it stitches (3 states based on basket count):**
- **Exact match (`check`):** `hint_basket_have` → `num_4` → `hint_basket_tap_check`
- **Need more (`add`):** `hint_basket_have` → `num_2` → `hint_basket_inside` → `hint_basket_add` → `num_3` → `items_berry` → `hint_basket_to_reach` → `num_5`
- **Too many (`remove`):** `hint_basket_have` → `num_6` → `hint_basket_inside` → `hint_basket_take_out` → `num_1` → `item_daisy` → `hint_basket_take_out_end`

| Filename | Text to Generate (with cadence) | Delivery / Expression Note |
| :--- | :--- | :--- |
| `hint_basket_have.mp3` | `You have` | Warm, steady open cadence leading directly into a number (`"You have..."`). |
| `hint_basket_inside.mp3` | `...inside the basket.` | Gentle continuing phrase following a number, calm landing at "basket." |
| `hint_basket_add.mp3` | `Add` | Crisp, cheerful, open tone (if generator sounds abrupt, generate `"Now, add three."` and trim to `"Add"`). |
| `hint_basket_to_reach.mp3` | `...more to reach` | Smooth mid-sentence bridge linking item count to the target number (`"more to reach..."`). |
| `hint_basket_take_out.mp3` | `Tap` | Light, bouncy, open tone (if abrupt, generate `"Tap two apples."` and trim to `"Tap"`). |
| `hint_basket_take_out_end.mp3` | `...to take them out!` | Playful, warm finishing phrase right after the item name (`"...daisies, to take them out!"`). |
| `hint_basket_tap_check.mp3` | `Now tap the green Check Basket button!` | Excited, congratulatory smile with light stress on **"green Check Basket"**. |

---

## 6. Plural Item Nouns (6 clips — for natural grammar)

Already have singular `item_apple.mp3` .. `item_daisy.mp3`. These 6 plural clips make stitched counts like `"3 berries"` and `"5 star cookies"` sound completely natural!

| Filename | Text to Generate (with cadence) | Delivery / Expression Note |
| :--- | :--- | :--- |
| `items_apple.mp3` | `apples` | Bright, neutral mid-sentence tone (no dramatic falling exclamation). |
| `items_carrot.mp3` | `carrots` | Bright, neutral mid-sentence tone. |
| `items_berry.mp3` | `berries` | Bright, neutral mid-sentence tone. |
| `items_acorn.mp3` | `acorns` | Bright, neutral mid-sentence tone. |
| `items_starCookie.mp3` | `star cookies` | Bright, neutral mid-sentence tone. |
| `items_daisy.mp3` | `daisies` | Bright, neutral mid-sentence tone. |

---

## Optional: 4 Remaining Non-Stitching Clips

Your existing `MISSING_VOICES.md` checklist also tracks these 4 standalone lines:
- `prompt_clock.mp3` — `"What time does the Sunny Clock show?"` (bright, curious)
- `trace_prompt_5.mp3` — `"Trace the number 5!"` (warm, encouraging)
- `trace_prompt_8.mp3` — `"Trace the number 8!"` (warm, encouraging)
- `trace_prompt_9.mp3` — `"Trace the number 9!"` (warm, encouraging)

After dropping the `.mp3` files into `public/audio/voices/`, restart the server or run `npm run sync:voices` so `public/audio/voices/manifest.json` and `MISSING_VOICES.md` update automatically!
