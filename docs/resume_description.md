# InsureAI demo overview

InsureAI is an insurance recommendation prototype with a React and TypeScript
frontend and a Python FastAPI backend. It stores accounts, policy catalogue
entries, feedback, and related records through SQLAlchemy, using SQLite locally
and supporting Azure SQL through `DATABASE_URL`. Existing local CSV data can be
imported once at startup into empty tables.

The recommendation demo ranks the bundled sample policies using a user's
insurance goal, estimated affordability, and each policy's claim settlement
ratio. It returns a short explanation for each result. Search matches query
terms against the local catalogue, and the advisor suggests policies without
calling an external model or service.

This prototype demonstrates a user flow and a transparent baseline ranking; it
does not implement collaborative filtering, semantic embeddings, model training,
or production infrastructure. Its results are illustrative, not financial
advice.
