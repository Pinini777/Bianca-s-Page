# Garden of letters

The production design carries the framed illustration into a quiet rose, sage and paper palette: ink `#49343e`, rose `#a84868`, sage `#476d54`, paper `#fff8f8`, and soft borders `#e8d7dc`. Georgia supplies the letter-like headings; Trebuchet MS keeps controls readable.

The welcome view pairs the framed image with the original dedication and a direct agenda link. Emotions are native letter-like buttons; the verse view is a centered reading sheet. The schedule keeps the existing day/week time grid and event form, presented as paper with a sage toolbar. No Advent view is included.

The layout stacks on narrow screens. Native links and buttons retain keyboard behavior, visible focus, touch-sized controls and reduced-motion support. A single background keeps the selected verse readable across all emotions.

## Memory deck

The illustration is the first card, followed by 150 supplied photographs and a return to the illustration. One tilted paper card with two quiet stacked edges replaces the original static frame; do not wrap it in another raised frame. Images use `object-fit: contain` in a stable 4:5 area, preserving faces and original composition. A 240ms paper-turn animation responds only to activation; reset, a newer activation or a reduced-motion preference change cancels an active animation. Revision tokens prevent old decodes from replacing newer intent. The current card is announced and a separate control restores the illustration.

Photo originals remain untouched outside the repository. Sanitized JPEG copies (longest edge at most1280px, no EXIF/XMP) total29.3MB, but startup only preloads the next image. This is not access control: publishing static photographs requires separate explicit authorization. No Advent content or private-storage claim is included.

## Design self-check

Personal, affectionate and calm: the distinctive element is the original illustration framed as a keepsake, not a generic product hero. Mobile and desktop welcome screenshots were inspected for clipping and hierarchy; the browser test exercises the four real views at 375, 768 and 1440 pixels. Keyboard, reduced-motion and real schedule regressions pass in the isolated fixture suite. This is not a complete accessibility audit; screen-reader and full contrast audits remain future checks.
