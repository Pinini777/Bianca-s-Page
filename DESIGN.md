# Garden of letters

The production design carries the framed illustration into a quiet rose, sage and paper palette: ink `#49343e`, rose `#a84868`, sage `#476d54`, paper `#fff8f8`, and soft borders `#e8d7dc`. Georgia supplies the letter-like headings; Trebuchet MS keeps controls readable.

The welcome view pairs the framed image with the original dedication and a direct agenda link. Emotions are native letter-like buttons; the verse view pairs the reading sheet with warm illustrated companions. The agenda now uses a locally packaged FullCalendar Standard 7.1.5 engine, with day/week/list views and the existing safe event form. No Advent view is included.

The layout stacks on narrow screens. Native links and buttons retain keyboard behavior, visible focus, touch-sized controls and reduced-motion support. A single background keeps the selected verse readable across all emotions.

## Memory deck

The selected beard-and-mustache illustration (`assets/illustrations/couple-light-beard-v2.png`) is the first card, followed by 150 supplied photographs and a natural return to that illustration. The next two real photographs peek12px and24px below the top paper card, with quiet alternating angles; do not wrap the deck in another raised frame. Preview layers are decorative and never intercept clicks or keyboard focus. The full active image uses `object-fit: contain` in a stable4:5 area, preserving faces and original composition; only the small underlying preview strips are cropped. A240ms paper-turn animation responds only to activation; a newer activation or a reduced-motion preference change cancels an active animation. Revision tokens prevent old decodes from replacing newer intent. The current card is announced; cycling returns to the selected illustration without a separate return control.

Photo originals remain untouched outside the repository. Sanitized JPEG copies (longest edge at most1280px, no EXIF/XMP) total29.3MB, but startup only loads the next two preview images. This is not access control: publishing static photographs requires separate explicit authorization. No Advent content or private-storage claim is included.

## Design self-check

### Renewed agenda

The memorable frame remains paper with a sage action bar, not a generic purple calendar. Calendar semantic variables are scoped to the Garden palette; original blue/pink/green/orange/purple activity colors remain distinct. Native activity buttons supply touch targets, focus and keyboard activation without nesting interactive wrappers. Short date headings avoid clipped week/list ranges on phones. A one-day initial view is used on phones, with week and list views available; wider screens start with the week. The phone header omits the redundant live clock, keeping navigation and creation together. Times remain 24-hour local-wall-clock values and activities explicitly recur weekly; the new-activity form retains the selected weekday rather than silently assuming Sunday in week view.

Week rendering uses a readable internal canvas with native horizontal scrolling; date/view controls remain outside that canvas. Timed overlaps are side by side and half-hour slots have a44px minimum for legibility. The external view tabs support Left/Right and Home/End, selected-state announcements and native buttons. This uses Standard only: the Premium dayMinWidth/scrollgrid option is not enabled. The vendor bytes remain unchanged and licensed locally. Public render hooks and semantic roles are used instead of FullCalendar7's generated class names. No authentication, data format or cloud-write semantics were redesigned.

### Illustrated reading sheet

Eleven 1254 px transparent PNGs share the established warm cartoon outlines and consistent character designs, featuring Jesus alone or with the Argentine quaker parrot and chubby winged Labrador. Joyful poses vary while the illustration remains secondary to the real verse. Wide layouts place art beside the paper reading sheet; up to 900 px it stacks above the verse at a compact maximum of 260 px. Only the active image is requested, changing deliberately with the existing verse action. Image failure hides the art and restores the full reading column. Exact prompts/provenance accompany the assets, not the verse text.

Personal, affectionate and calm: the distinctive element is the original illustration framed as a keepsake, not a generic product hero. Mobile and desktop welcome screenshots were inspected for clipping and hierarchy; the browser test exercises the four real views at 375, 768 and 1440 pixels. Keyboard, reduced-motion and real schedule regressions pass in the isolated fixture suite. This is not a complete accessibility audit; screen-reader and full contrast audits remain future checks.
