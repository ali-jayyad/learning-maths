# Sunny Paws Math

> A joyful, offline-ready storybook math adventure built for early learners (ages 4–6), starring four friendly animal companions—**Pip** the Counting Bunny, **Barnaby** the Finger Bear, **Milo** the Adding Fox, and **Oliver** the Subtracting Owl.

### 🚀 Quick Launch

- **Play Live on GitHub Pages:** **[https://ali-jayyad.github.io/learning-maths/](https://ali-jayyad.github.io/learning-maths/)**
- **Source Repository:** [https://github.com/ali-jayyad/learning-maths](https://github.com/ali-jayyad/learning-maths)
- **Offline Ready (PWA):** Open the live link in Chrome, Edge, or Safari and tap **Install** (or *Add to Home Screen*) to play full-screen anytime without internet!

---

## How Sunny Paws Math Helps Kids Learn Basic Math

Sunny Paws Math turns early numeracy into playful, bite-sized **5-question rounds** ending in a shiny trophy celebration. Instead of timed pressure or harsh error buzzers, children get gentle spoken hints, bouncing character encouragement, and automatic difficulty leveling (**Level 1 → Level 2**) as their confidence grows.

### 1. Core Number & Operations
- **Basket Count** *(with Pip)* — Drag-and-drop treats into a basket while counting aloud (`1`–`10`) to build **one-to-one correspondence** and cardinality.
- **Finger Fun** *(with Barnaby)* — Tap interactive hands and fingers to connect **finger counting** with numerals (`1`–`10`).
- **Add Together** *(with Milo)* — Combine two visual groups of treats to understand **early addition** naturally.
- **Take Away** *(with Oliver)* — Watch treats fly away to grasp **early subtraction** and "how many are left."

### 2. Early Math Reasoning & Logic
- **More or Fewer** *(with Pip)* — Compare two treat plates visually to practice **quantity comparison** (`more`, `fewer`, `greater/less`).
- **Patterns** *(with Milo)* — Complete visual sequences (`ABAB`, `AAB`, `ABC`) to strengthen **pattern recognition** and prediction.
- **Shape Match** *(with Oliver)* — Identify smiling 2D shapes (**Circle, Square, Triangle, Star, Heart, Diamond, Oval, Rectangle**) with friendly side/corner hints.
- **Number Order** *(with Barnaby)* — Tap stepping stones from smallest to largest to build a bridge and master **number sequencing (`1`–`10`)**.

### 3. Hands-On Life Skills
- **Number Trace** *(with Pip)* — Follow the golden star along dotted paths to practice **writing numbers `1`–`10`** with finger or mouse.
- **Sunny Clock** *(with Oliver)* — Read hour and half-hour times on a friendly talking analog clock with color-coded hands.

---

## Kid & Parent Features

- **Sticker Book & 12 Badges:** Earning stars unlocks **12 collectible stickers** to place and drag around an interactive watercolor meadow, plus **12 achievement badges**.
- **Two Themes (Boy & Girl):** Switch anytime between **Boy (Blue Sky)** and **Girl (Pink Berry)** themes—saved per child profile.
- **Multiple Kid Profiles:** Each child keeps their own stars, game levels, stickers, badges, and theme.
- **Friendly Voice Guides & Calm Music:** Includes spoken *How to Play* intros, counting numbers, praise, and gentle retry feedback alongside a soothing background melody.
- **Grown-Up Corner & Offline Manager:** Protected by a quick parent math gate, featuring progress stats per game, profile management, audio controls, and an **Offline & Voices** pack downloader (`0` setup needed on GitHub Pages).

---

## Local Development

```bash
# 1. Install dependencies
npm install --legacy-peer-deps

# 2. Start the local dev server (http://localhost:3000)
npm run dev

# 3. Build static bundle for GitHub Pages
npm run build:pages
```

> **Optional Voice Generation:** If you run the local Express dev server with a `GEMINI_API_KEY` set in `.env`, the background voice sync (`POST /api/voices/sync` / automatic quota-aware checks) saves additional MP3 voice clips into `public/audio/voices/` so they are bundled directly into GitHub Pages.

## Deploying to GitHub Pages

This repository includes `.github/workflows/deploy-pages.yml` to build and publish automatically on every push to `main`:

1. Go to **Settings → Pages** in your GitHub repository.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. Push to `main` (or run the workflow manually in the **Actions** tab) to publish at `https://ali-jayyad.github.io/learning-maths/`.
