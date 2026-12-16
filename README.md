# Ma journée

A small to-do web app: keep one list sorted by category, and each morning pick just a few tasks for the day (or plan them a few days ahead). A progress ring fills up as you tick them off, and the list shrinks little by little.

- No account, no server: data stays in the browser (`localStorage`), with backup / restore as a JSON file.
- French only. Installable PWA, works offline.
- Demo mode: add `?demo` to the URL (sample data, nothing saved).

## Run

Plain HTML, CSS and JavaScript, no build step. Serve the folder, for example:

```sh
python3 -m http.server 8790 --bind 127.0.0.1
```

then open http://127.0.0.1:8790/?demo

## Test

```sh
node tests/logic.test.js
```

## Files

| File | Role |
|---|---|
| `index.html` | Page shell and Content-Security-Policy |
| `logic.js` | Pure rules (tasks, categories, day planning, import cleaning), tested |
| `app.js` | Screens: Aujourd'hui, Ma liste, add / edit sheet, backup |
| `style.css` | Design "L'anneau" |
| `sw.js` | Offline cache (network first). Bump `CACHE` when shipping changes |
| `tools/export-icons.sh` | Exports the PNG icons from `tools/icon.html` |
