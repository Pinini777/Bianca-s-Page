# Basic improvements and three design studies
Objective: repair the verified baseline defects, then present three visual mockups without replacing the production design.
Branch: feat/basic-improvements-design-studies. Delivery: ask-on-risk; local work only. Checks: isolated browser tests using Node's test runner and temporary Playwright with Edge. Forecast: approximately 900 authored lines including regression tests; mockups are a separate local design deliverable.

## Specs
### S1 — Basic improvements
User authorization: "Si, aplica mejoras basicas."
Scope interpreted from the immediately preceding findings: safe event text rendering; usable keyboard controls and reduced motion; reliable view/theme navigation; no immediately repeated verse; valid late-night time defaults; explicit schedule loading/error and cached read-only fallback; preserve form contents on failed writes; remove unsafe README instructions. Keep the static stack, current visual identity, existing event schema and stored records. No cloud administration, real-data access, migrations, authentication rollout, publishing or application redesign.
Checks: public browser flows with Firebase replaced by deterministic fixtures; failing examples before each implementation; existing successful cloud CRUD and devotional flows retained. Cache fallback is explicitly read-only: no silent offline writes or invented synchronization.

### S2 — Three mockups
User request: "Luego dame 3 maquetas de mejora estetica pártiendo del diseño Base. Piensa fueret"
Produce three distinct responsive visual compositions that retain the existing couple/bird illustration and personal Spanish interface. They are design studies, not an implemented Advent calendar; clearly identify sample content. Present rendered previews and local HTML files after the basic fixes are verified. No private new photographs or real gift contents.

## Tasks
- T1 [S1] delegated: devotional navigation/accessibility fixes with regression tests; status: complete; reason: parallel independent app unit, disjoint from schedule unit; commit: 96af36d. Risk: item 4 (navigation/timer ordering).
- T2 [S1] delegated: schedule rendering/error/cache/time fixes with regression tests; status: complete; reason: parallel independent schedule unit; commit: 1737a3b. Risk: items 2 and 4 (XSS boundary and async persistence).
- T3 [S1] inline: shared test harness, README/guide reconciliation, full integration and independent verification; status: complete; commit: 96af36d (harness), 1737a3b (README), closing regression/log commit.
- T4 [S2] inline: three local design studies and rendered mobile/desktop previews; status: complete; commit: not applicable to external visualization artifacts.

## Log
- L1 User request, verbatim: "Si, aplica mejoras basicas. Luego dame 3 maquetas de mejora estetica pártiendo del diseño Base. Piensa fueret"
- L2 Baseline: main at 89e3c05. Pre-existing modifications to AGENTS.md, untracked CLAUDE.md/.agents/.codegraph/.gitignore/IMAGES are preserved and not blindly included in commits. RDD is globally off; no native review will be started. User-selected delegated model: gpt-6.1-terra.
- L3 Design exploration will propose alternatives without treating any visual direction, Advent dates, privacy policy or gift contents as approved production requirements.


- L4 T1 observed baseline RED, then isolated browser GREEN 5/5. T2 isolated browser GREEN 11/11; its initial RED was invalid due to a missing navigation step and is not claimed. Parent is checking the actual baseline separately. Integrated initial suite: 16/16 passed. Additional mobile Cancel regression observed RED (pointer intercepted outside modal), then GREEN after wrapping modal actions. Native current-worktree assessment was unavailable due to unrelated untracked inventory; RDD remains globally off.

- L5 Parent historical baseline comparison reproduced all four intended schedule failures (XSS, legacy cache, late-night defaults, failed create); this is retrospective baseline proof, not an observed test-first sequence. Independent verifier corroborated a metadata-cache blocker and a pending-write modal race advisory. Parent added both as regression tests (2 RED), then one bounded correction: metadata notifications/server-confirmed-only editing, retain custom cache on empty SDK cache, modal session guards. Targeted checks GREEN 3/3 including mobile Cancel. Three mockups rendered at1440/375 with24days, dialog/Escape/focus checks and no horizontal overflow; render images visually inspected.

- L6 Final integrated suite: 19/19 passed, no skipped tests. Independent bounded recheck: 3/3 passed for metadata-only server confirmation, empty SDK cache preservation, and failed older write versus newer draft. Additional actual app layout probes passed success/read-error at375/1280. Mockups passed six1440/375 render/interaction checks. No production SDK connection, deployed rules, Lighthouse, screen reader or full12-theme contrast audit. Work-unit app commit96af36d; native assessment unavailable because pre-existing untracked inventory was not declared, with RDD globally off respected. No START/consent/review lifecycle was launched.


- L7 Work-unit schedule commit1737a3b. Running authored count: 888 lines across the two implementation commits; coherent units retain their tests rather than splitting to meet an advisory size. No push/PR requested, so delivery strategy remains ask-on-risk without a publishing decision. Existing AGENTS.md/CLAUDE.md were reconciled locally but deliberately not staged with pre-existing work. The independent verifier's empty-cache and delayed-failed-write probes are also preserved in the project regression suite. Final suite is being rerun with these two durable cases.


- L8 Closure: expanded integrated suite21/21 passed, zero skipped; syntax and whitespace checks passed. All four tasks complete. Two additional tests preserve independent probes for empty SDK cache and delayed failed saves. The three local HTML studies and six previews are ready for user selection; no production aesthetic direction or Advent implementation was applied. Baseline/verifier native scratch directories were removed; reported sandbox-only scratch paths were no longer present. Production rules/authentication, full theme contrast, screen-reader audit and Lighthouse remain explicitly outside verified proof.
