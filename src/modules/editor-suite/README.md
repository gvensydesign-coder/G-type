# editor-suite drop (redesign)

Required exports from `index.tsx`:

- `EditorPage` — params, sample, glyph list, presets, OpenType, history, export affordances
- `CheckPage` — coverage, 36 languages, metrics, heatmap, fix / fix-all (reversible)
- `KerningPage` — pair + in-text, auto/manual, flagged filter
- `ComparePage` — side-by-side / overlay, two lines, library + drafts
- `TesterPage` — editable sample, sizes, tracking / leading / align

Install path: `src/modules/editor-suite/`  
Imports: `../../state/AppState`, `../../data/fonts`, `../../components/ui`, `../../lib/storage`

Mock font engine labeled with `MockTag` / disabled export buttons.
