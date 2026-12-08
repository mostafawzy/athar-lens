# Backend

Install Python 3.11 and uv, then run `uv sync` from the repository root. Start the API with `uv run uvicorn backend.app.main:app --reload`. Health is available at `/health` and OpenAPI documentation at `/docs`. Run `uv run pytest`, `uv run ruff check backend tests` and `uv run ruff format --check backend tests`.

Copy `.env.example` to `.env` for local configuration. Commit the generated `uv.lock` once dependency resolution is available.
