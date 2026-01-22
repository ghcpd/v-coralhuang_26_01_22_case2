# AI Document Intelligence & Insight Analysis (Mocked E2E)

A production-oriented React + TypeScript demo of an AI document intelligence platform. Users can upload contracts, research papers, logs, or reports; the UI simulates parsing, analysis, summarization, entity extraction, and cross-document insights without any backend services.

## What this demo shows
- Multi-panel analytics UI with upload queue, document viewer, entity side rail, semantic search, and insight dashboard.
- Deterministic mock AI pipeline: queued → parsing → analyzing → completed/failed with auditable timing.
- AI-generated executive summaries, bullet findings, and confidence scores rendered only after processing completes.
- Entity extraction with inline semantic highlighting (people, orgs, dates, metrics) plus clickable entity list for navigation.
- Cross-document keyword + semantic search with filters by entity type, status, and confidence range.
- Insight dashboard for entity frequency, topic clustering (mocked), timeline trends, and anomaly detection.
- Explicit handling for unsupported types, oversized uploads, corrupted/failing files, and partial-confidence states.

## Mock documents
Located under `public/mock-documents/` and loadable directly from the UI:
- market-overview.pdf
- contract-risk.docx
- research-note.txt
- system-log.txt
- corrupt-sample.txt (deterministically fails analysis)
- You can also drag-and-drop your own files; names containing `oversized` or actual sizes above the demo threshold are rejected.

## How the mock AI works
- **Upload validation**: rejects unsupported extensions or oversized files before entering the pipeline.
- **Pipeline state model**: fixed timers promote documents through `queued → parsing → analyzing → completed | failed`; names containing `corrupt`/`fail` trigger failure at the final stage.
- **Summarization**: heuristic extraction of early sentences plus rule-based findings (risk, finance, deadlines, research). Confidence is deterministic from content length.
- **Entity extraction**: regex-based detection for people, organizations, dates, and metrics; color-coded highlights are stable so navigation is predictable.
- **Semantic search**: concept seeds (risk, finance, research, contract, operations) produce an explainable relevance score; filters constrain status, entity type, and confidence range.
- **Dashboard**: aggregates entities across documents, clusters topics from keyword cues, plots timeline rows, and surfaces contradiction/anomaly heuristics (e.g., profit + loss co-occurrence).

## Running the project (Windows)
1. Double-click or run `start.bat` from a terminal.
2. The script checks for `node_modules`, installs if missing, starts Vite on port 3000, and opens your browser.
3. Upload your files or click **Load mock documents** to experience the full flow end-to-end.

## Folder structure
- src/ — React components, mock pipeline logic, styling.
- public/mock-documents/ — Sample uploads in multiple formats.
- start.bat — Deterministic startup helper for Windows.

## Replacing mocks with a real backend
- Swap `mockProcessing.ts` functions with API calls to your LLM/vector services for summarization, entity extraction, semantic search, and anomaly detection.
- Connect the upload component to your storage/ingestion API; keep the same status model for auditability.
- Replace deterministic timers with job status polling or server-sent events for real-time progress.
- Map real confidence/quality scores into the existing visualization hooks (confidence bar, filters, dashboard aggregations).

## Design notes
- Dense, analytical layout with resizable side panels and semantic color system for entity types.
- Confidence visualization uses proportional bars and explicit percentages to keep uncertainty visible.
- All states (queued, parsing, analyzing, completed, failed) render visibly so the pipeline remains traceable.
