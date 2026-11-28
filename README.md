# G-type service (v1 shell)

Vite + React + TypeScript browser font platform shell.

## Run

```bash
cd /agent/g-type-service
npm install
npm run dev
```

Preview: `http://127.0.0.1:5173`

## Integrate sibling modules

```bash
npm run integrate
```

Copies from `/cursor/stores/self/internal/g-type-modules/{library-home,editor-suite,lab-profile}/` into `src/modules/`.

Contract: `/cursor/stores/self/internal/g-type-build-contract.md`
