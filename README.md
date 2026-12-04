# Mochi's Page

Mochi's Page (formerly known as El Refugio) is a digital space designed with love, intended to bring peace, comfort, and hope through the word of God. It also includes shared tools for couple organization.

> "The Lord is my strength and my shield; my heart trusts in him, and he helps me..." - Psalm 28:7

## Purpose

This web application was born from the desire to accompany a special person in each of their moods. Whether in moments of sadness, anxiety, or joy, Mochi's Page offers a carefully selected biblical verse (Reina Valera 1960) to speak directly to the heart. Additionally, it provides a shared space to synchronize weekly schedules.

## Features

-   **Jardín de cartas:** A paper-and-sage visual identity shared by the welcome, emotions, verse and schedule views.
-   **Memory Cards:** Tap or use the keyboard to turn from the selected illustration through shared photographs and back. Motion follows the device's reduced-motion preference.
-   **Random Verses:** A curated collection of biblical promises for each situation.
-   **Weekly Schedule:** A locally packaged FullCalendar Standard 7.1.5 agenda with day, week and list views, overlapping activities, keyboard/touch controls and Firestore synchronization. The cloud fallback remains explicitly read-only.
-   **Illustrated Verses:** Twenty-one matching transparent PNGs featuring Jesus alone or with an Argentine quaker parrot and a winged Labrador accompany the reading sheet with one stable illustration assigned to each verse. Only the current illustration loads.
-   **Responsive:** Mobile and desktop layouts, with keyboard controls and reduced-motion support.
-   **Distraction-Free:** A clean, minimalist experience focused on peace.

## Available Emotions

The application covers a spectrum of 12 emotional states, including:
-   Anxious / Worried
-   Sad
-   Angry / Irritated
-   Tired / Overwhelmed
-   Loved
-   Grateful
-   ...and many more.

## Technologies

This project is a Modern Web App built with current standards:
-   **HTML5 Semantic**
-   **CSS3** (Variables, Grid, Flexbox, Animations)
-   **JavaScript ES6+** (Native Modules)
-   **FullCalendar Standard 7.1.5** (local global bundle and theme, MIT; no runtime calendar CDN or bundler)
-   **Firebase** (Firestore for real-time synchronization)
-   Hosting on **GitHub Pages**

## How to View the Project Online

The project is deployed and accessible at:
[https://pinini777.github.io/Bianca-s-Page/](https://pinini777.github.io/Bianca-s-Page/)

## Troubleshooting cloud errors safely

Connection, SDK loading, permissions and service availability can all prevent synchronization. The schedule reports its connection state and offers a manual retry. Failed writes keep the form open so the activity can be corrected or retried; they are not reported as saved.

When the cloud is unavailable, the last successful snapshot is available from `refugio_schedule_cache`, or legacy `refugio_schedule` data can be displayed if no cloud cache exists. This fallback is **read-only**, not offline editing or an automatic merge queue. Legacy data is not migrated, overwritten or uploaded. A browser without stored data cannot reconstruct cloud events while disconnected. Browser storage may be cleared or unavailable; it is not a backup service.

**Never fix a permission error by allowing public database reads and writes.** An obscure website link does not authorize or protect database access. The deployed Firestore rules are not verified by this repository, and the client currently has no sign-in flow. Before treating the schedule as private, the owner must configure and test suitable identity-based authorization and schema validation. Do not test production access or deploy rules without the owner's explicit authorization.

Firebase client configuration identifies the project; it is not a substitute for authorization. See [Firebase API key guidance](https://firebase.google.com/docs/projects/api-keys) and [Security Rules basics](https://firebase.google.com/docs/rules/basics). Future private letters and gifts must not be stored in public source files.

## Photograph privacy

The memory deck uses local web copies listed in `js/memories.js`; the original photographs remain outside the repository. Copies are resized and re-encoded without EXIF/location metadata. The selected beard-and-mustache illustration is the first card and returns naturally after the photo cycle; there is no separate return button. The next two photographs peek out underneath it, loading only those previews rather than downloading the complete album at startup.

**Static assets are not private storage.** If the repository or website is published, anyone with access can download its photographs. Removing metadata does not make visible people or places anonymous. This redesign and its new photographs are local-only until the owner explicitly authorizes publication; existing hosting links do not imply that these changes are live.

## Using the renewed agenda

The phone layout starts with one day; desktop starts with the week. Week columns retain a readable width inside a horizontally scrollable grid, while the date/view controls stay outside the scrolling area. Overlapping activities sit side by side rather than hiding each other. Use touch, the scrollbar or the focused grid's arrow keys to explore the week. Use **Día**, **Semana** or **Lista**, navigate with **Anterior**, **Siguiente** and **Hoy**, then open an activity to edit it. **Nueva actividad** preserves the selected weekday, including in week/list views. The five stored color names and their visible swatches retain their original meanings.

This remains a **recurring weekly routine**, not a dated appointment database. Dates locate the visible week; saving an activity keeps the existing weekday and local-wall-clock fields. Editing or deleting it changes the weekly activity, not one dated occurrence. There is no data migration, drag-to-save operation or offline write queue. Failed writes preserve the draft; library loading failure leaves the devotional usable and offers a page reload.

The local vendor [provenance and checksum manifest](vendor/fullcalendar-7.1.5/README.md) documents the pinned Standard bundle, theme and licenses. Premium/Scheduler plugins are not used. The application does not depend on FullCalendar's generated CSS class names: tests use accessible roles/labels and application-owned event hooks.

## Verse illustrations

The twenty-one PNGs live in `assets/illustrations/devotional/`; their [exact prompts and provenance](assets/illustrations/devotional/README.md) are retained. They use real transparent alpha and the existing warm cartoon style. Artwork is beside the verse on a wide screen and stacked on mobile/tablet, without changing biblical text or adding autoplay. If an image fails, the reading and navigation remain available. The earlier original, beard and picnic illustrations remain preserved.

## Local Installation (For Developers)

If you wish to clone this repository to improve it:

1.  **Clone:**
    ```bash
    git clone https://github.com/Pinini777/Bianca-s-Page.git
    cd Bianca-s-Page
    ```
2.  **Run:**
    Serve the repository over HTTP; native ES modules must not be tested by opening `index.html` with `file://`:
    ```bash
    python -m http.server 8080
    ```
    Open `http://localhost:8080/`. There is no bundler or application build step.
3.  **Firebase Setup:**
    To enable synchronization, configure your credentials in `js/firebase-config.js`.

## Isolated regression checks

With Node.js installed, use a temporary Playwright tool without adding application dependencies:

```bash
npx --yes --package playwright --call "node --test tests/*.test.cjs"
```

The tests use installed Microsoft Edge on Windows and Playwright Chromium on other platforms. Install the appropriate browser separately if it is missing. The harness serves actual local files in memory, blocks all external requests, and replaces Firebase with deterministic fixtures: it never reads or writes the production database. It checks the devotional flow and schedule regressions, not deployed security rules or full WCAG conformance.

The Advent calendar and visual studies are separate follow-up work; mockup content is not a live calendar or a real gift.

## Contribution

This is a personal project, but if you have ideas to add more verses or improve the visual experience, you are welcome! Please review the `AGENTS.md` file to understand the style guidelines.

---
Made with love.
