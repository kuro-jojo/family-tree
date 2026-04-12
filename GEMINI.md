# Task: Implement a Dynamic Family Tree UI using React Flow

## 1. Objective
Create a React-based frontend that fetches family tree data from a Python backend and renders it using `@xyflow/react`. The UI supports custom nodes (images + text), automatic hierarchical layouting, and an interactive tree editor.

## 2. Tech Stack
- **Framework:** React (Vite)
- **Flow Library:** `@xyflow/react`
- **Layout Engine:** `dagre` (for automatic tree positioning)
- **Styling:** Tailwind CSS

## 3. Data Contract
The backend provides and expects a JSON response in this shape:
```json
{
  "relationship_tree": {
    "1": {
      "2": [7],
      "3": [4, 5, 6]
    },
    "6": {
      "10": [11]
    }
  },
  "members": {
    "1": {
      "id": 1,
      "first_name": "John",
      "last_name": "Doe",
      "gender": "M",
      "isAncestor": true
    },
    ...
  },
  "ancestor": 1,
  "name": "My Family Tree"
}
```

## 4. Key Features
- **Landing Page:** View and select from a list of all existing family trees.
- **Tree Editor:** 
  - **Add Member:** Create new individuals with name and gender.
  - **Family Units:** Group partners and children using a central hub node.
  - **Visual Connections:** Color-coded edges (Blue for Father, Pink for Mother, Indigo for Child).
- **View/Edit Modes:** Toggle between a read-only view and a full modification mode.
- **Auto-Layout:** Hierarchical tree positioning using `dagre`, optimized for family units.
- **Single Parent Support:** Single parents can be connected to a Family Unit alone to link children.

## 5. Engineering Standards
- **Relational Integrity:** Only blood relatives (descendants of the ancestor) are used as primary keys in the relationship tree.
- **Validation:** Save operations require at least one connection to be valid. Malformed trees (circular dependencies) are caught by the backend with descriptive error messages.
- **Naming:** Consolidated tree name management within the control panel.
- **Data Integrity:** All IDs are handled as integers between the frontend and backend.
