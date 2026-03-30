# Family Tree Frontend (React + TypeScript + Vite)

This frontend is the UI for the family-tree project. It connects to the backend API and renders interactive family trees using `@xyflow/react`:

- custom person/family node components
- draggable nodes
- parent/child relationships with styled edges
- create / save / load trees

## Run locally

1. install deps
   - `cd frontend`
   - `npm install` or `pnpm install` or `yarn`
2. start dev server
   - `npm run dev`
3. build
   - `npm run build`
   
## Where to extend

- `src/App.tsx` - top-level flow + controls
- `src/hooks/useTreeData.ts` - tree state & actions (new tree, connect, save/load)
- `src/api/treeApi.ts` - backend endpoints
- `src/components` - UI pieces (PersonNode, FamilyNode, TreeControls, MemberForm, Modal)

## Notes

- Tree payload shape:
  - `relationship_tree`
  - `members`
  - `ancestor`
- Edges carry `relation` (`father` / `mother` / `partner`) and color style.
- Creation mode supports new tree + family units.
