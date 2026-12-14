# Kittens of Cosy Hollow

Kittens of Cosy Hollow is an ad-free puzzle game for the kids. You swipe a cat and it slides until something stops it, and it drops into the hole of its own colour. The app has no internet permission at all, so it cannot show ads or open links.

## Game rules

- A cat keeps sliding until it hits the edge, a stone, another cat, or a hole of a different colour.
- A cat goes home as soon as any part of it reaches its own colour's hole.
- When every cat of a colour is home, that hole closes and other cats can slide over it.
- Stripy cats only slide the way their stripes go.
- Sleepy cats wake up after a number of other cats have gone home (shown on their badge).
- Locked cats open once another cat slides over the key.

Besides the eight colours there are two patterned families: calico cats (white with orange and dark patches) and tuxedo cats (black with a white bib and socks). Each goes home to the hole with its own patchwork ring.

### Story and Kitty Book

The kittens of Cosy Hollow were scattered across the meadow by a gust of wind, and the player slides each one back to its family's burrow. The story is shown before the first level, and every chapter opens with a one-line story card. The **Kitty Book** (book button on the home screen) collects a page with a picture and a short description for every cat family, cat shape and trick the player has met. New pages are announced on the win card, and a red dot on the book button shows unread pages.

There are 501 levels in 13 chapters. The last five chapters (levels 301–501) start with an intro for the calico and tuxedo cats, then combine several tricks in every level.

Each new idea starts with a guided intro level, where a hand shows every move. The level solver checks every level, so all of them can be finished. If the cats get stuck, the game notices and suggests undo. The bulb button shows the next good move.

## Install on the tablet

Every push to `main` builds a signed APK on GitHub Actions and publishes it on the [Releases page](https://github.com/dmk1111/kitty-slide/releases). This link always points to the newest build:

**https://github.com/dmk1111/kitty-slide/releases/latest/download/kitty-slide.apk**

Android only installs apps from outside the Play Store after you allow it once, so the first install takes a few extra taps. Menu names differ a little between tablet brands, and the Samsung wording is given in brackets.

### 1. Download the APK

1. On the tablet, open Chrome (or the browser you normally use) and type the link above.
2. Chrome may warn that "this type of file can harm your device". Tap **Download anyway**. The warning appears for every APK; it is not specific to this game.
3. When the download finishes, tap **Open** in the bar at the bottom. If you missed it, open the **Files** app (Samsung: **My Files**) → **Downloads** and tap `kitty-slide.apk`.

### 2. Allow installing from this browser (first time only)

1. Android says the browser is not allowed to install unknown apps. Tap **Settings** in that message.
2. Turn on **Allow from this source** (Samsung: **Allow permission**).
3. Tap Back to return to the installer.

You can also do this ahead of time: **Settings → Apps → Special app access → Install unknown apps → Chrome → Allow from this source** (Samsung: **Settings → Apps → ⋮ → Special access → Install unknown apps**). If you want to tighten things again after installing, turn the switch back off. You only need it on while installing or updating.

### 3. Install

1. Tap **Install**.
2. **Google Play Protect** may say the app is unknown or "Blocked by Play Protect". This happens because the game is not from the Play Store. Tap **More details → Install anyway**. If it offers to send the app for scanning, either answer is fine.
3. Tap **Open**, or find the orange kitten icon **Cosy Hollow** on the home screen.

The game asks for no permissions and has no internet access, so it cannot show ads, open links or make purchases.

### Updating

Open the same link again, download and tap **Install** (Android says "Do you want to update this app?"). Progress is kept, because every build is signed with the same family key (see [Signing key](#signing-key)).

Do **not** uninstall before updating: uninstalling deletes the saved progress.

### Making it kid-proof (optional)

- **App pinning** keeps the kid inside the game. Turn it on in **Settings → Security → App pinning** (Samsung: **Settings → Security and privacy → More security settings → Pin app**). Then open the game, open the Recents screen, tap the app icon at the top of the card and choose **Pin**. To unpin, hold Back and Recents (or swipe up and hold on gesture navigation).
- **Google Family Link** or the tablet's kids mode can limit the tablet to chosen apps; add Cosy Hollow to the allowed list.

### If something goes wrong

| What you see | What to do |
|---|---|
| "App not installed" or "package conflicts with an existing package" | A copy signed with a different key is installed (for example an old test build). Uninstall it once, then install again. |
| "There was a problem parsing the package" | The download was incomplete. Delete the file from Downloads and download it again. |
| Install button greyed out | A screen filter or floating bubble app is covering the button. Close it and try again. |
| No sound | Check the speaker button on the game's home screen and the tablet's media volume. |
| Android refuses the app because of developer verification | Newer Android versions may block apps from unverified developers. Installing over USB still works, see below. |

### Install over USB from the Mac (alternative)

1. On the tablet: **Settings → About tablet → Software information** and tap **Build number** seven times to unlock Developer options.
2. **Settings → Developer options → USB debugging** on.
3. Connect the tablet with a USB cable, accept the "Allow USB debugging?" prompt on the tablet, then on the Mac run:

```sh
curl -L -o kitty-slide.apk https://github.com/dmk1111/kitty-slide/releases/latest/download/kitty-slide.apk
~/Library/Android/sdk/platform-tools/adb install -r kitty-slide.apk
```

Turn USB debugging off again afterwards.

## Build locally

```sh
npm install
npm test          # rules + checks every level is solvable
npm run android   # android/app/build/outputs/apk/release/app-release.apk
```

`npm run android` needs `JAVA_HOME` pointing at a JDK; Android Studio's bundled one works:

```sh
export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
```

Without the signing key, this local build is signed with the standard Android debug key. That is fine for the emulator, but it cannot update the copy installed from GitHub (Android refuses an update signed with a different key). To build an APK that installs over the tablet's copy, run it through the vault so the build gets the real key:

```sh
vault-run kitty-slide-keystore KS_PASSWORD -- env KS_FILE="$HOME/.android-keys/kitty-slide.keystore" npm run android
```

Install it on a plugged-in tablet with `adb install -r android/app/build/outputs/apk/release/app-release.apk`.

## Signing key

Android only lets an app update itself when the new APK is signed with the same key as the installed one, so this key must never change or get lost. Losing it means uninstalling the app on the tablet, which wipes the saved progress. The key is not in the repository; it is kept in three places:

- `~/.android-keys/kitty-slide.keystore` on the Mac, with its password in the local vault item `kitty-slide-keystore`;
- a copy of the keystore file attached to that same vault item, as the backup;
- the GitHub repository secrets `KITTY_KEYSTORE_BASE64` (the keystore file, base64-encoded) and `KITTY_KEYSTORE_PASSWORD`, which the CI build uses. GitHub never shows secrets again after they are saved, so they are not a backup.

The CI build fails on purpose when those secrets are missing, so it can never publish an APK signed with some other key.

## Change the levels

- Intro levels are hand-made in `src/levels/tutorials.ts`.
- Chapters, sizes and which mechanics each chapter uses are in `src/levels/chapters.ts`.
- `node scripts/generate.ts [seed]` generates levels for chapters that are not in `src/levels/generated.json` yet and keeps existing chapters untouched, so level numbers and saved progress never shift (`--all` regenerates everything). Every generated level is solved by the same engine the game uses before it is kept. Run `npm test` afterwards.

Level map characters: `.` floor, `#` stone, space = no floor, `R O Y G C B P M A T` = holes (red, orange, yellow, green, cyan, blue, purple, pink, calico, tuxedo), `k` = key, and digits or letters = cats. Each cat id gets a legend entry: `'1': 'r'` for a red cat, plus optional flags `h` / `v` (stripy), `z2` (sleepy until 2 cats are home), and `lock`.

## App icon

The launcher icon is drawn by the game's own renderer (`scripts/icon/icon.ts`), so it always matches the cats in the game. To change it, edit that file, start the dev server with `npx vite --port 5179`, and run `scripts/icon/build.sh`. That script renders every Android size with headless Chrome and also writes the 512×512 Play Store icon to `store/icon-512.png`.

## Website

The landing page lives in `site/` and is plain HTML with one stylesheet, so it needs no framework and loads almost instantly. The domain and the download, guide, credits and contact links are kept in `site/site.json`, which means moving to another domain is a one-line change there. `node scripts/site/build.ts` fills those values into the pages, inlines the CSS and writes the finished site to `site-dist/`, together with `robots.txt`, `sitemap.xml` and `CNAME`. The `Website` workflow builds and deploys it to GitHub Pages on every push that touches the site, and site-only pushes do not trigger a new APK release.

The screenshots and the 1200×630 share image are drawn by the real game, so they stay in step with how it looks. To refresh them, start the dev server with `npx vite --port 5179` and run `scripts/site/images.sh`. It opens screens through the dev-only `?shot=` parameter (a level number, or `book`, `levels` or `story`) and writes WebP files in three widths into `site/img`. To preview the built site, run `python3 -m http.server 5190 --directory site-dist`.

### Going live (one-time setup)

Do this only after the first build signed with the new family key has been released, because the download button always serves the newest release, and the release before it still carries the old name, the old key and the removed sounds. Until Pages is enabled, the `Website` workflow fails at the deploy step, which is expected.

1. Buy the domain in Cloudflare Registrar, then set it as `url` in `site/site.json` (the site starts at `https://dmk1111.github.io/kitty-slide`, and the build only writes a `CNAME` file for a custom domain).
2. In GitHub, verify the domain under **Settings → Pages → Verified domains** in your account settings. This stops anyone else from pointing a GitHub Pages site at it.
3. In the repository, open **Settings → Pages**, set **Source** to **GitHub Actions**, and enter the domain under **Custom domain**. A site deployed by Actions takes its custom domain from this setting, not from the `CNAME` file.
4. In Cloudflare DNS, add four `A` records for the bare domain (`185.199.108.153`, `185.199.109.153`, `185.199.110.153` and `185.199.111.153`), four `AAAA` records (`2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153` and `2606:50c0:8003::153`) and a `CNAME` for `www` pointing to `dmk1111.github.io`. Leave them as **DNS only** (grey cloud) for now.
5. Wait until GitHub shows that the certificate is ready, then tick **Enforce HTTPS**.
6. Switch the records to **Proxied** (orange cloud), and set **SSL/TLS → Overview** to **Full (strict)** for the zone. Flexible mode causes a redirect loop with GitHub Pages.

## Sounds

The meows are real cat recordings from Wikimedia Commons that are CC0 or public domain, plus kitten and big-cat voices made from them; see `public/sounds/CREDITS.md`. Only conditions-free clips (CC0 or public domain, or your own recordings) belong here, because the game may be sold. To add more, drop `meow11.mp3` etc. into `public/sounds/` and raise `MEOW_COUNT` in `src/audio.ts`. All other sounds are synthesised in code.

## iPad later

The same web build can become an iOS app with `npx cap add ios` (needs Xcode and an Apple ID). It can also be served as a home-screen web app.
