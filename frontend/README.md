# Family Tree Frontend (React + TypeScript + Vite)

> **Built with ✨ by Gemini**

This frontend is the interactive UI for the family-tree project. It connects to the FastAPI backend and renders family trees using `@xyflow/react`.

## Key Features

- **Tree Management:** Landing page to list, select, and rename family trees.
- **Hierarchical Layout:** Automatic positioning of nodes using `dagre`, optimized for central Family Unit hubs.
- **Family Units:** Visual nodes that group partners and link children, ensuring a clean and structured graph.
- **Interactive Editor:** Create members, establish relationships, and toggle between View and Edit modes.
- **Visual Distinction:** Color-coded edges by relationship type (Fathers, Mothers, Children).

## Run locally

1. **Install dependencies:**
   ```bash
   cd frontend
   npm install
   ```
2. **Start dev server:**
   ```bash
   npm run dev
   ```
3. **Build for production:**
   ```bash
   npm run build
   ```

## Architecture

- `src/App.tsx`: Orchestrates the flow, handles saving/loading, and manages editor state.
- `src/hooks/useTreeData.ts`: Processes backend JSON into React Flow nodes and edges.
- `src/flows/treeLayout.ts`: Calculates node positions for a clean hierarchical view.
- `src/api/treeApi.ts`: Type-safe API client for backend communication.

## Relationship Data Shape

The frontend constructs a nested relationship map:
`{ parentId: { partnerId: [childIds] } }`

- Partner ID `"0"` is used for single-parent units.
- Relationships must flow through Family Unit nodes.
- Only blood relatives (reachable from the root ancestor) are used as primary parent keys.
