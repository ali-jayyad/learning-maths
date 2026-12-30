# Sunny Paws Math — Missing Voice Clips Checklist

Record or generate `.mp3` files for any phrases below and place them inside `public/audio/voices/` using the exact filename listed.

- **Total Voice Clips in Catalog**: 371
- **Currently Saved on Disk**: 368
- **Remaining Missing Clips**: 3

## AI Voice Generator Settings & Quick Tips
- **Format**: Mono MP3 (44.1 kHz or 24 kHz, 64–96 kbps) saved as `public/audio/voices/<filename>`
- **Consistent Voice**: Use the same `sunny` narrator voice/seed as existing clips (Stability ~65–75%, Style ~15–25%, steady ~0.95x–1.0x pace).
- **Audio Polish**: Trim leading silence to ~20–30 ms, trailing silence to ~50–80 ms, and normalize loudness to **-16 LUFS**.
- **Styles**: `sunny` (bright & warm), `playful` (upbeat & bouncy), `cozy` (gentle & calm)
- **Auto-Sync**: After placing the `.mp3` files into `public/audio/voices/`, restart the server or run `npm run sync:voices` so the offline manifest picks them up automatically.

## Category Summary

| Category | Missing Clips |
| :--- | ---: |
| Number Order | 1 |
| Sunny Clock | 2 |

## Number Order (1)

| Filename | Voice Style | Exact Line to Generate | Delivery / Expression Note |
| :--- | :--- | :--- | :--- |
| `order_hint_2.mp3` | sunny | Next smallest number is 2! | Upbeat, friendly preschool helper; crisp number pronunciation with warm smile. |

## Sunny Clock (2)

| Filename | Voice Style | Exact Line to Generate | Delivery / Expression Note |
| :--- | :--- | :--- | :--- |
| `clock_hint_2_15.mp3` | sunny | Look at the short hour hand near 2 and the long minute hand at 3. That is quarter past 2! | Calm, encouraging teaching pace; gentle pause at commas/periods; warm smile on the final time. |
| `clock_hint_2_30.mp3` | sunny | The long hand points straight down to 6, and the short hand is past 2. That means half past 2! | Calm, encouraging teaching pace; gentle pause at commas/periods; warm smile on the final time. |
