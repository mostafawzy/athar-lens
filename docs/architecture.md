# Architecture

The existing static gallery lives in `dist/` and remains the deployment entry point. Python services will be developed separately in `backend/`. Ingestion produces validated heritage records for future retrieval services. Existing JavaScript experiments remain in `experiments/`.

Add retrieval, multimodal and agent modules when their implementations are ready.
