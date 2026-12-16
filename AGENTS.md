# Ma journée — notes for AI assistants

Shared context (stack A, shipping, security, quality bar): see `~/brain/skills/product-builder/CONTEXT.md`.

## Decisions the code depends on

- Stack A: plain HTML / CSS / JS, no build step, GitHub Pages. No dependency.
- Mobile first (Android PWA), usable on desktop (content max 520 px wide).
- No account: data in `localStorage` key `my-day-v1`. Anything read from storage or an imported file goes through `Logic.clean`.
- French only (no i18n).
- Demo mode `?demo`: `Logic.demoState`, nothing saved.
- A task is planned for a day (`planned`), done on a day (`done`). On a new day, `Logic.rollOver` sends unfinished planned tasks back to the list.
- Tasks can be planned for today or a later day (`Logic.setPlanned`, never in the past); the app offers the next 7 days. Ma liste plans for the day chosen in Aujourd'hui (`S.sel`, with a banner when it is not today). Its planning marker is a pill (`+`, `Auj.`, `Ven. 18`), never a tick: the round tick only means done, in Aujourd'hui.
- User text is never inserted with `innerHTML`.

## Design tokens ("L'anneau")

Background `#F6F7F9`, cards `#FFFFFF`, text `#14181F`, muted `#5F6672`, accent `#1E9E6A`. Font Manrope. Radius 20 px (cards), 16 px (buttons). Signature: the progress ring of the day. Icon: gold 3D check on dark green (`icons/icon.svg`). Category colours: `Logic.COLORS`.

## Checks

- `node tests/logic.test.js`
- Look at 375 px and desktop, in demo mode and with an empty list.
- When shipping, bump `CACHE` in `sw.js` and add any new file to `FILES`.
