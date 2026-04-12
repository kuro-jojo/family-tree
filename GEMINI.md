# Task: Implement a Dynamic Family Tree UI using React Flow

## 1. Objective
Create a React-based frontend that fetches family tree data from a Python backend and renders it using `@xyflow/react`. The UI must support custom nodes (images + text) and automatic hierarchical layouting.

## 2. Tech Stack
- **Framework:** React (Vite preferred)
- **Flow Library:** `@xyflow/react`
- **Layout Engine:** `dagre` (for automatic tree positioning)
- **Icons/Styling:** Tailwind CSS (optional but recommended)

## 3. Data Contract (Assumed Backend Output)
The Python backend is expected to provide a JSON response in this shape:
```json
{
  "relationship_tree": {
    "1": {
      "7": [
        2
      ],
      "3": []
    },
    "2": {
      "7": [
        9
      ]
    },
    "6": {
      "10": [
        11
      ]
    }
  },
  "members": {
    "1": {
      "id": 1,
      "first_name": "John",
      "last_name": "Doe",
      "gender": "M",
      "father": null,
      "mother": null,
      "partners": {
        "2": [
          7
        ],
        "3": [
          4,
          5,
          6
        ]
      },
      "isAncestor": true
    },
    "2": {
      "id": 2,
      "first_name": "Jane",
      "last_name": "Smith",
      "gender": "F",
      "father": null,
      "mother": null,
      "partners": {
        "1": [
          7
        ]
      },
      "isAncestor": false
    },
    "3": {
      "id": 3,
      "first_name": "Bob",
      "last_name": "Johnson",
      "gender": "M",
      "father": null,
      "mother": null,
      "partners": {
        "1": [
          4,
          5,
          6
        ]
      },
      "isAncestor": false
    },
    "4": {
      "id": 4,
      "first_name": "Alice",
      "last_name": "Doe",
      "gender": "F",
      "father": 3,
      "mother": null,
      "partners": {},
      "isAncestor": false
    },
    "5": {
      "id": 5,
      "first_name": "Charlie",
      "last_name": "Doe",
      "gender": "M",
      "father": 3,
      "mother": null,
      "partners": {},
      "isAncestor": false
    },
    "6": {
      "id": 6,
      "first_name": "Diana",
      "last_name": "Doe",
      "gender": "F",
      "father": 3,
      "mother": null,
      "partners": {
        "10": [
          11
        ]
      },
      "isAncestor": false
    },
    "7": {
      "id": 7,
      "first_name": "Eve",
      "last_name": "Smith",
      "gender": "F",
      "father": 1,
      "mother": 2,
      "partners": {
        "8": [
          9
        ]
      },
      "isAncestor": false
    },
    "8": {
      "id": 8,
      "first_name": "Frank",
      "last_name": "Brown",
      "gender": "M",
      "father": null,
      "mother": null,
      "partners": {
        "7": [
          9
        ]
      },
      "isAncestor": false
    },
    "9": {
      "id": 9,
      "first_name": "Grace",
      "last_name": "Brown",
      "gender": "F",
      "father": 8,
      "mother": 7,
      "partners": {},
      "isAncestor": false
    },
    "10": {
      "id": 10,
      "first_name": "Henry",
      "last_name": "Wilson",
      "gender": "M",
      "father": null,
      "mother": null,
      "partners": {
        "6": [
          11
        ]
      },
      "isAncestor": false
    },
    "11": {
      "id": 11,
      "first_name": "Ivy",
      "last_name": "Wilson",
      "gender": "F",
      "father": 10,
      "mother": 6,
      "partners": {},
      "isAncestor": false
    }
  },
  "ancestor": 1
}
```
## 4. Implementation Steps

Step A: Custom Node Component
Create a PersonNode.jsx component.

Use the Handle component from @xyflow/react for connection points (Top for parents, Bottom for children).

Render an <img> tag with object-cover and rounded borders.

Display the name and info fields from the node data.

Step B: Layout Logic
React Flow doesn't position nodes automatically. Use dagre to calculate coordinates:

Create a getLayoutedElements helper function.

It should take nodes and edges, pass them to a dagre.graph, and return the nodes with updated x and y positions.

Step C: Main Flow Component
Initialize nodes and edges using useNodesState and useEdgesState.

Use useEffect to fetch data from the Python API on mount.

Map the backend members to React Flow nodes (set type: 'person').

Map links to React Flow edges.

Apply the Dagre layout before setting the state.

## 5. Specific Features to Code
Node Types: Define const nodeTypes = { person: PersonNode }.

Fit View: Ensure fitView is called after the layout is applied so the tree is centered.

Styling: Use a "Step" or "SmoothStep" edge type for a classic tree look.

## 6. New requirements (added)
- modular code structure
  - split responsibilities: API client, layout helpers, node rendering, edge styles, and controls into separate files/folders.
  - use folder layout like:
    - `src/api/treeApi.js`
    - `src/components/PersonNode.jsx`
    - `src/components/TreeControls.jsx`
    - `src/flows/treeLayout.js`
    - `src/hooks/useTreeData.js`
  - makes the app easier to read and maintain.
- add possibility to create a new tree
  - provide UI controls to start a new family tree session.
  - when "New Tree" is clicked, enter a **Creation Mode**:
    - Hide "New Tree" and "Load Tree" buttons.
    - Show "+ Add Member", "Save", and "Back" buttons.
  - "Add Member" should open a side form (MemberForm) for entering Name, Last Name, and Gender.
  - **"Family Unit"** node can be added to the canvas to group parents and children:
    - Connect parents to the Left/Right handles of the Family Unit.
    - Connect children from the Bottom handle of the Family Unit.
    - This allows multiple children to be linked to a single family node instead of drawing links to each parent.
  - Nodes can be manually connected by dragging from the source handle to the target handle.
  - **Tree Name** can be entered in the UI during creation and is saved with the tree.
  - "Save" should iterate over nodes and edges to construct the `relationship_tree` format required by the backend:
    - Process **Family Nodes** to correctly group parents and their shared children.
    - Transform the current flow state into the JSON shape: `{ relationship_tree: { [id]: { [partnerId]: [childIds] } }, members: { ... }, ancestor: [id] }`.
  - Include "Save / Load" behavior from backend so multiple trees can coexist.
  - add backend endpoints usage in API client: `GET /tree/decode/:id`, `POST /tree/`.
- show child relation source (parent link context)
  - edges should be styled by parent relationship type (`father` / `mother` / `partner`).
  - add edge data field `relation` and use custom `edgeTypes` for visual clue:
    - father -> solid blue
    - mother -> solid pink
    - partner -> dashed gray
  - in PersonNode render or tooltip show "from father/mother/partner" if node has mixed sources.
  - optionally add small badge on incoming edges or node label with parent names to make lineage source distinctive.
- (New) landing page & tree management
  - show a list of all existing trees on startup instead of a default tree.
  - enable renaming the family tree via a text input in the UI.
  - add an **Update Tree** feature to modify existing trees (PUT /trees/:id).
  - when viewing a tree (outside of Creation/Edit mode), disable all modifications (adding nodes, connecting edges) except for dragging nodes.
  - provide a clear, stylized error message when saving if the requirements are not met (e.g., minimum 2 partners per Family Unit), including a list of missing requirements.

## 7. Visual and UX
- node card: image + name + gender + ancestry marker.
- edge style: `Step` / `SmoothStep`, with different stroke style / arrow to show specific parent type.
- maintain dagre auto-layout and fit view after adjusted edge types.