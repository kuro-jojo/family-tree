# Kuro Family Tree API

A FastAPI-based service to generate and manage family trees. This project provides a flexible way to store and retrieve hierarchical family relationships using a PostgreSQL backend.

## Features

- **Tree Creation:** Store complex family trees with defined relationships.
- **Hierarchical Decoding:** Retrieve and decode stored trees starting from a specific ancestor.
- **Flexible Relationships:** Allows for any kind of tree structure, prioritizing user freedom over biological constraints.
- **Data Persistence:** Uses PostgreSQL with `psycopg` for robust storage.
- **Containerized Environment:** Ready to run with Docker and Docker Compose.

## Tech Stack

- **Language:** [Python 3.14+](https://www.python.org/)
- **Framework:** [FastAPI](https://fastapi.tiangolo.com/)
- **Database:** [PostgreSQL](https://www.postgresql.org/)
- **Dependency Management:** [uv](https://github.com/astral-sh/uv)
- **Containerization:** Docker & Docker Compose

## Getting Started

### Prerequisites

- [Docker](https://www.docker.com/) and [Docker Compose](https://docs.docker.com/compose/)
- (Optional for local development) [Python 3.14+](https://www.python.org/) and [uv](https://github.com/astral-sh/uv)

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
   This will start:
   - **PostgreSQL:** Port `5432`
   - **Adminer (Database Management):** Port `8080` (accessible at http://localhost:8080)

3. **Initialize the database:**
   Connect to the database and run the `base.sql` script to create the necessary tables.

4. **Run the API:**
   Ensure you have a `.env` file with the correct `POSTGRESQL_CONNECTION_STRING` (see [Environment Variables](#environment-variables)).
   ```bash
   # Using uv
   uv run fastapi dev app.py
   ```

### Manual Setup (Local Development)

1. **Install dependencies:**
   ```bash
   uv sync
   ```

2. **Configure Environment:**
   Create a `.env` file in the root directory:
   ```env
   POSTGRESQL_CONNECTION_STRING="postgresql://kuro:example@localhost:5432/family"
   ```

3. **Run the application:**
   ```bash
   uv run fastapi dev app.py
   ```
   The API will be available at http://localhost:8000. Interactive documentation (Swagger UI) is available at http://localhost:8000/docs.

## API Endpoints

The API is versioned under `/api/v1`.

### Trees

- **POST `/api/v1/tree/`**: Create a new family tree.
  - Expects a JSON body with `relationship_tree`, `members` mapping, and an `ancestor` ID.
- **GET `/api/v1/tree/decode/{tree_id}`**: Retrieve and decode a specific tree by its ID.

## Database Schema

The project uses two main tables:
- `trees`: Stores the encoded representation of the tree structure.
- `members`: Stores individual member details (name, gender, parents, partners, etc.) and links them to a specific tree.

Refer to `base.sql` for the full schema definition.

## Remarks on Relationships

We are allowing a child to be a partner of their parent, as well as allowing a child to be a partner of their sibling. This is because we want to allow the user to create any kind of tree they want, even if it doesn't make sense from a biological perspective. We are not enforcing any rules on the relationships between members, as we want to give the user the freedom to create any kind of tree they want (and to avoid unnecessary complexity in the validation logic).

## Testing (coming soon)

Run tests using `pytest`:
```bash
uv run pytest
```

### TODO
- [ ] Add update and delete endpoints for trees and members.
- [ ] Implement more comprehensive tests for edge cases and malformed trees.
- [ ] Add authentication and user management for personalized tree storage.
- [ ] Find a way to avoid adding the tree for the same request.