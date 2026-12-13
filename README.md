# Kitty Slide

Kitty Slide is a private, ad-free puzzle game for the kids. You swipe a cat and it slides until something stops it, and it drops into the hole of its own colour. The app has no internet permission at all, so it cannot show ads or open links.

## Game rules

- A cat keeps sliding until it hits the edge, a stone, another cat, or a hole of a different colour.
- A cat goes home as soon as any part of it reaches its own colour's hole.
- When every cat of a colour is home, that hole closes and other cats can slide over it.
- Stripy cats only slide the way their stripes go.
- Sleepy cats wake up after a number of other cats have gone home (shown on their badge).
- Locked cats open once another cat slides over the key.

Each new idea starts with a guided intro level, where a hand shows every move. The level solver checks every level, so all of them can be finished. If the cats get stuck, the game notices and suggests undo. The bulb button shows the next good move.

## Build the Android app

```sh
npm install
npm test                      # rules + checks every level is solvable
npm run android               # builds android/app/build/outputs/apk/debug/app-debug.apk
```

`npm run android` needs `JAVA_HOME` pointing at a JDK; Android Studio's bundled one works:

```sh
export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
```

### Install on the tablet

1. Copy `app-debug.apk` to the tablet (USB cable, Google Drive, or `adb install -r app-debug.apk`).
2. Open it on the tablet and allow "Install unknown apps" for the file manager when asked.
3. Optional but handy: turn on **Screen pinning** (Settings → Security → App pinning), so the game can be pinned and the kid can't wander off into other apps.

Progress is saved on the device. Reinstalling a newer APK over the old one keeps it.

## Change the levels

- Intro levels are hand-made in `src/levels/tutorials.ts`.
- Chapters, sizes and which mechanics each chapter uses are in `src/levels/chapters.ts`.
- `node scripts/generate.ts [seed]` rebuilds `src/levels/generated.json`. Every generated level is solved by the same engine the game uses before it is kept. Run `npm test` afterwards.

Level map characters: `.` floor, `#` stone, space = no floor, `R O Y G C B P M` = holes (red, orange, yellow, green, cyan, blue, purple, pink), `k` = key, and digits or letters = cats. Each cat id gets a legend entry: `'1': 'r'` for a red cat, plus optional flags `h` / `v` (stripy), `z2` (sleepy until 2 cats are home), and `lock`.

## Sounds

The meows are real cat recordings from Wikimedia Commons; see `public/sounds/CREDITS.md`. To add more, drop `meow13.mp3` etc. into `public/sounds/` and raise `MEOW_COUNT` in `src/audio.ts`. All other sounds are synthesised in code.

## iPad later

The same web build can become an iOS app with `npx cap add ios` (needs Xcode and an Apple ID). It can also be served as a home-screen web app.
