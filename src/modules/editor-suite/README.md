# editor-suite drop — ready

Exports from `index.tsx`:

- `EditorPage` — glyph stage, sample text, glyph grid, inspector sliders/switches → `useAppState`
- `CheckPage` — sample, heatmap bars, fixable issues, 36-language chips
- `KerningPage` — pair list, value slider, restore auto, sample text
- `ComparePage` — side-by-side / overlay, library + drafts
- `TesterPage` — preset sizes + custom size, sample texts

Also: `editor-suite.css`, `mockPreview.ts` (CSS mock engine — labeled in UI).

Imports use `../../state/AppState`, `../../data/fonts`, `../../components/ui`, `../../lib/storage`.

Contract: `/cursor/stores/self/internal/g-type-build-contract.md`
