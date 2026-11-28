# library-home drop — ready

Exports from `index.tsx`:

- `HomePage` — Главная (brand hero, CTAs, favorites/history/collections)
- `LibraryPage` — Библиотека (19 families, search, tags, tabs, favorites via `useAppState`)

Files: `index.tsx`, `HomePage.tsx`, `LibraryPage.tsx`, `library-home.css`

Imports assume `src/modules/library-home/` → `../../state/AppState`, `../../data/fonts`, `../../components/ui`.

See `/cursor/stores/self/internal/g-type-build-contract.md`.
