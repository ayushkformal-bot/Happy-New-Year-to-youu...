# A Little Time Capsule — Happy New Year 2027

A static, responsive New Year digital gift for Vanya. This blue-hour edition includes a mysterious opening screen, personal scrapbook prompts, clickable character stickers, and a cinematic midnight IST countdown.
No build tools, frameworks, server, or public editing interface are required.

## Files
- `index.html` — page structure and original inline SVG mascots
- `styles.css` — responsive visual design, animations, reduced-motion support
- `script.js` — IST countdown, cinematic celebration, fireworks, audio, photo lightbox
- `content.js` — **the one place to edit names, messages, memories, photos, and music**
- `images/` — create this folder and add your own photographs here

## Edit it
1. Open `content.js` in any text editor.
2. Change the `recipient`, `creator`, `dedication`, `closingWish`, `secretNote`, and `footerMessage`. The dedication text is split into paragraphs with `\n\n`.
3. Edit the `memories` array. Each item has `label`, `title`, `description`, `footer`, and `theme`. You can also fill the optional `timeline` entries; the timeline section appears only when you replace its bracketed prompts with real details.
4. Add photos to an `images` folder beside `index.html`, then set each photo's `src`, for example:
   `{ src: "images/memory-01.jpg", caption: "A lovely day", date: "December 2026" }`
   Add or remove photo objects freely; the gallery grid adapts automatically.
5. Optional music: leave `musicSrc: ""` to use the built-in gentle synthesized instrumental, or set it to a local file such as `"audio/soft-theme.mp3"`. Visitors must press the sound toggle before audio starts.
6. Save and refresh `index.html` locally to preview.

The memory placeholders are intentionally not fabricated. Replace every bracketed instruction before sharing. The secret note is visible only after its button is pressed, but it is still part of the public site source—do not put anything there that should be private.

## New blue-hour details
- A soft mystery screen appears first; click **Unseal your surprise** to open the time capsule.
- Shinchan, Shiro, and Himawari appear as small clickable illustrated stickers in the hero section. Tap each one for a tiny message.
- The palette uses powder blue, periwinkle, cloud-white, and deep navy for the midnight sequence.
- Puff the pufferfish has a tiny clickable hidden note.
- A small keepsake card nods to the handmade Shinchan keychain; it does not invent any other shared events.

## Countdown and celebration
The countdown targets the exact instant `2027-01-01 00:00:00 IST` (UTC+05:30), represented as `2026-12-31T18:30:00Z`. It works regardless of the visitor's local timezone. At exactly three seconds before midnight, the page takes over with a full-screen 3–2–1 finale. At zero, a bright midnight flash, layered fireworks, glowing 2027 reveal, and New Year message take over. There is no manual preview button; the real countdown triggers the sequence.

## Test locally
Double-click `index.html`, or run a local static server from this folder:
- Python: `python -m http.server 8000`
- Open `http://localhost:8000`

Google Fonts are loaded online; if unavailable, system fallbacks are used. The audio is generated locally in the browser with Web Audio unless you provide a music file.

## Deploy with GitHub Pages
1. Create a new GitHub repository, e.g. `vanya-new-year-2027`.
2. Upload `index.html`, `styles.css`, `script.js`, `content.js`, and your `images/` / `audio/` folders.
3. In the repository, open **Settings → Pages**.
4. Under Build and deployment, choose **Deploy from a branch**, select `main` and `/ (root)`, then Save.
5. Wait for GitHub Pages to publish. It will show the actual public URL in the Pages settings. Share that URL with Vanya.

## Deploy with Netlify
1. Visit Netlify and sign in.
2. Choose **Add new site → Deploy manually**.
3. Drag the whole project folder (or its ZIP contents) into the deploy area.
4. Netlify will provide a public URL after deployment. You can customise the site name in Site settings.

## Privacy / access
This is a static website. Visitors can view it but cannot edit the source through the page. Anyone with repository access can edit the source; keep the GitHub repository private if you want to restrict source access (GitHub Pages availability for private repositories depends on plan/settings). The deployed website itself is public to anyone with its URL and may be discoverable depending on host settings.

## Important before publishing
- Replace all bracketed memory/photo placeholders.
- Add real photographs only if Vanya is comfortable with them being on a public website.
- Check the page on a phone and desktop.
- Deploy it yourself; no public URL has been created by this project download.


## Adding the four scrapbook photos

The photo corner contains four frames. The first frame is a collage made from two separate photos. Add these five files to the `images` folder using the exact filenames:

- `photo-01-ayush.jpg` — your photo, left half of the collage.
- `photo-01-vanya.jpg` — Vanya's photo, right half of the collage.
- `photo-02-vanya.jpg` — her photo above the animated cuteness meter.
- `photo-03-vanya.jpg` — the playful photo where she looks like a kid.
- `photo-04-vanya.jpg` — the quiet, memorable photo. Its caption is intentionally understated.

The cuteness meter starts empty and fills when the visitor scrolls the second photo card into view. You can replace the captions and dates in `content.js`.


## Changing the four memory-card texts yourself
Open `content.js` and find `memories: [`. Each of the four objects controls one scrapbook card:
- `label` is the small uppercase line at the top (for example `02 / THE SILLY FILE`).
- `title` is the larger heading (for example `The unserious archive`).
- `description` is the main paragraph inside the card.
- `footer` is the small handwritten-style line at the bottom.
- `theme` controls its colour (`blue`, `lilac`, or `cream`).

Change only the words inside the quotation marks, keeping the commas and quotation marks. Example:

```js
{ label: "01 / THE LITTLE MOMENTS", title: "A moment worth keeping", description: "Write your real memory here.", footer: "small moment, lasting smile", theme: "blue" },
```

For a multi-line description, use `\n` where you want a line break. Save `content.js`, then refresh the page. You do not need to edit `index.html`, `styles.css`, or `script.js` for ordinary text changes.

The cuteness meter has a small 7% starter fill. It reaches 100% only when the actual cuteness-photo card scrolls into view; it will not fill while the visitor is still reading the memory cards above the photo gallery. The result caption is styled as a prominent blue pill below the bar.


## Final personal edition
- The four memory cards now contain Ayush's complete personal stories. Their full paragraphs are stored in `content.js`.
- The visual theme is blue-first, with white surfaces and black/navy details.
- Character artwork is stored in `images/character-shinchan.png`, `character-shiro.png`, and `character-himawari.png`.
- The sound toggle enables the original synthesized background melody, interface click sounds, countdown tones, and the midnight chime. Sound is off until the visitor enables it.
- The cuteness meter remains mostly empty until the cuteness photograph card enters the viewport.
