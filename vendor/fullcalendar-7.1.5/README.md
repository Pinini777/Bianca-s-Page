# FullCalendar Standard 7.1.5

Locally packaged upstream files, not an application install or a Premium/Scheduler build. The application loads these files from its own origin; it does not fetch a calendar CDN at runtime. Source files remain unmodified, with copyright headers and MIT license preserved. `manifest.json` records exact source URLs, bytes and SHA256 values.

- Official setup: https://fullcalendar.io/docs/vanilla-js
- Weekly recurrence: https://fullcalendar.io/docs/recurring-events
- Standard license: https://fullcalendar.io/license

`palette.css` is the upstream purple palette unchanged for provenance. Application-scoped CSS overrides its semantic variables with Garden rose/sage/paper colors; the vendor file itself is not restyled.

The global bundle registers Standard view/interaction plugins and includes its dependencies. Supplemental MIT license notices for Preact and temporal-polyfill are retained alongside the FullCalendar license. No external event source, Google Calendar, Premium key or production data is configured here.

To upgrade deliberately, review official migration notes, refresh local files/manifest/licenses, then run the isolated regression suite and mobile/desktop checks. Do not replace a single file with a different version or reintroduce an unpinned runtime CDN.

The application supplies its own native date/view controls around an internally scrollable calendar canvas. It does not enable `dayMinWidth`, which requires the Premium scrollgrid plugin, and does not patch vendor internals.
