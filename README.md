# Tree Visualiser

A React + Vite app to visualize and manage a simple **tree structure** (nodes + parent/child edges) with automatic layout.

The UI lets you:

- Create child nodes from any node (via a `+` button shown on hover)
- Delete a node (and all of its descendants)
- Click nodes to trigger “collapse/expand” behavior (note: see **Notes** below)

---

## Project Structure

```text
.
├─ index.html
├─ package.json
├─ vite.config.js
├─ public/
│  └─ tree.svg
└─ src/
   ├─ main.jsx
   ├─ index.css
   ├─ App.jsx
   ├─ App.css
```

---

## Tech Stack

- **React** (v18)
- **Vite** (build/dev tooling)
- **@xyflow/react (React Flow)** for the canvas, nodes and edges
- **dagre** for graph/tree layout

---

## Prerequisites

- Node.js (recommended LTS)
- npm

---

## Install Dependencies

From the project root:

```bash
npm install
```

---

## Run Locally (Development)

```bash
npm run dev
```

Then open the URL shown in the terminal (typically `http://localhost:5173`).

---

## Build for Production

```bash
npm run build
```

The production build is generated in `dist/`.

---

## Preview Production Build

```bash
npm run preview
```

---

## How to Use the App

### 1) Add a child node

1. Hover a node.
2. Click the `+` button.
3. Enter a name for the new node.
4. Click **Create**.

A new node is added as a child of the selected node and the graph is re-laid out.

### 2) Delete a node (and its descendants)

1. Click **Delete Node**.
2. Select a node from the dropdown.
3. Click **Confirm Delete**.

Note: Deleting a node also deletes all of its descendant nodes.

### 3) Click a node

Clicking a node calls logic intended to collapse/expand the tree.

---

## Notes / Caveats

- The current code references `computeCollapsedState(...)` in `src/App.jsx`, but that function does **not** appear to be defined in the repository.
  - If you click nodes and see errors, this is likely the reason.
  - Add/delete functionality should still work, since it does not depend on that missing function.

---

## Linting

```bash
npm run lint
```

---

## License

Add your license information here (if applicable).
