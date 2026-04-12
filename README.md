# Kuro Family Tree API

A FastAPI-based service to generate and manage family trees. This project provides a flexible way to store and retrieve hierarchical family relationships using a PostgreSQL backend.

## Features

- **Tree Management:** Create, list, and update complex family trees.
- **Hierarchical Decoding:** Retrieve stored trees starting from a specific ancestor.
- **Interactive UI:** A React-based frontend for visual tree editing.
- **Data Persistence:** Uses PostgreSQL with `psycopg` for robust storage.
- **Auto-Layout:** Intelligent hierarchical positioning of members and family units.

## Tech Stack

- **Backend:** Python 3.14+, FastAPI, PostgreSQL, psycopg
- **Frontend:** React, TypeScript, Vite, @xyflow/react, dagre
- **Dependency Management:** [uv](https://github.com/astral-sh/uv)
- **Containerization:** Docker & Docker Compose

## Getting Started

### Prerequisites

- [Docker](https://www.docker.com/) and [Docker Compose](https://docs.docker.com/compose/)
- (Optional for local development) Python 3.14+ and uv

### Running with Docker (Recommended)

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd family-tree
   ```

2. **Start the services:**
   ```bash
   docker compose up -d
   ```

3. **Run the API:**
   Ensure you have a `.env` file with the correct `POSTGRESQL_CONNECTION_STRING`.
   ```bash
   uv run fastapi dev app.py
   ```

## API Endpoints

The API is versioned under `/api/v1`.

### Trees

- **GET `/api/v1/trees/`**: List all available family trees.
- **POST `/api/v1/trees/`**: Create a new family tree.
- **GET `/api/v1/trees/{tree_id}`**: Retrieve a specific tree and its members.
- **PUT `/api/v1/trees/{tree_id}`**: Update an existing tree.

## Remarks on Relationships

The system uses **Family Units** as central hubs to connect parents and children. This allows for flexible modeling, including single parents and complex multi-partner families. We prioritize user freedom in tree construction while enforcing a clear hierarchical structure for decoding.

## Testing

Run tests using `pytest`:
```bash
uv run pytest
```
