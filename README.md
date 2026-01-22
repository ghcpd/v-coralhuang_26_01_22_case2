# AI Document Intelligence & Insight Analysis Platform

A professional-grade React + TypeScript application that simulates an AI-powered document analysis system. Upload documents, extract entities, generate AI summaries, and discover cross-document insights through an analytics dashboard.

![Platform Overview](https://img.shields.io/badge/React-18.2-blue) ![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue) ![Vite](https://img.shields.io/badge/Vite-5.0-purple)

---

## 🎯 Product Overview

This platform demonstrates a **complete AI document intelligence pipeline** with:

- **Automated Document Processing**: Upload PDFs, DOCX, and TXT files through drag-and-drop
- **Entity Extraction**: Automatically identify people, organizations, dates, money, locations, metrics, and technologies
- **AI-Generated Summaries**: Executive summaries with confidence scoring and key findings
- **Cross-Document Search**: Semantic search across all documents with relevance explanations
- **Insight Dashboard**: Analytics showing entity frequencies, topic clustering, and anomaly detection
- **Professional UI**: Multi-panel layout designed for high-density information and analytical work

### Real-World Use Case

Organizations processing **large volumes of documents** (reports, contracts, research papers, security logs) need to:

1. Extract structured information from unstructured text
2. Identify patterns and trends across documents
3. Surface contradictions or anomalies
4. Enable fast semantic search
5. Generate executive summaries

This platform simulates that entire workflow **end-to-end** using mock AI processing, making it production-ready for integration with real LLM APIs.

---

## 🚀 Quick Start

### Prerequisites

- **Node.js** 16+ ([Download](https://nodejs.org/))
- **npm** (included with Node.js)
- Windows OS (for `start.bat`)

### Running the Application

**Simply double-click `start.bat`** — it will:

1. ✅ Check for Node.js and npm
2. 📦 Install dependencies (if needed)
3. 🚀 Start the development server
4. 🌐 Open your browser automatically to `http://localhost:3000`

### Manual Start (Alternative)

```bash
npm install
npm run dev
```

---

## 📁 Project Structure

```
ai-document-intelligence-platform/
├── public/
│   └── mock-documents/          # Sample documents for demo
│       ├── quarterly-business-review-q4-2025.txt
│       ├── ai-ethics-research-paper.txt
│       ├── security-incident-report-oct-2025.txt
│       ├── merger-acquisition-agreement.txt
│       └── corrupted-file-example.txt
│
├── src/
│   ├── components/              # React UI components
│   │   ├── Header.tsx          # Top navigation
│   │   ├── DocumentUpload.tsx  # File upload with demo files
│   │   ├── DocumentList.tsx    # Sidebar document list
│   │   ├── DocumentViewer.tsx  # Main content viewer with entity highlighting
│   │   ├── EntityPanel.tsx     # Right sidebar entity explorer
│   │   ├── SearchPanel.tsx     # Cross-document search results
│   │   └── InsightDashboard.tsx # Analytics dashboard
│   │
│   ├── services/                # Business logic
│   │   ├── aiEngine.ts         # Mock AI processing pipeline
│   │   └── searchEngine.ts     # Cross-document search
│   │
│   ├── types/
│   │   └── index.ts            # TypeScript type definitions
│   │
│   ├── App.tsx                 # Main application component
│   ├── App.css                 # Layout styles
│   ├── index.css               # Global styles and design system
│   └── main.tsx                # Application entry point
│
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── start.bat                    # Windows startup script
└── README.md                    # This file
```

---

## 🧪 Demo Documents & Upload Flow

### Available Mock Documents

The platform includes **5 sample documents** in `/public/mock-documents/`:

1. **Quarterly Business Review** (3.4 KB)
   - Financial metrics, KPIs, strategic initiatives
   - Tests: money entities, metrics, person names, organizations

2. **AI Ethics Research Paper** (8.9 KB)
   - Academic research format with citations
   - Tests: technical terms, dates, organizations, statistics

3. **Security Incident Report** (6.2 KB)
   - Cybersecurity analysis with technical details
   - Tests: dates, IP addresses, technologies, people

4. **Merger & Acquisition Agreement** (12.5 KB)
   - Legal contract with financial terms
   - Tests: money, dates, organizations, complex entities

5. **Corrupted File Example** (234 B)
   - **Intentionally fails** to demonstrate error handling
   - Tests: error state UI and recovery options

### Upload Flow (Fully Functional Demo)

1. **User Action**: Click a "Upload to Platform" button or drag-and-drop files
2. **State: Queued** (500ms) - Document accepted, waiting for processing
3. **State: Parsing** (1.5s) - Extracting text content (simulates OCR/PDF parsing)
4. **State: Analyzing** (3s) - AI entity extraction and summarization
5. **State: Completed** - Document ready with entities and summary

**State transitions are deterministic** (not random), ensuring consistent demo behavior.

---

## 🤖 Simulated AI Processing

### What Is Mocked vs. Real

| Component | Mock Implementation | Production Replacement |
|-----------|-------------------|----------------------|
| **Entity Extraction** | Regex pattern matching | spaCy, BERT NER, or GPT-4 |
| **Summarization** | Extractive heuristics | Claude, GPT-4, or custom LLM |
| **Confidence Scoring** | Rule-based calculation | Model probability scores |
| **Semantic Search** | Keyword + concept mapping | Vector embeddings + cosine similarity |
| **Topic Clustering** | Primary topic grouping | K-means on document embeddings |
| **Anomaly Detection** | Simple heuristics | Statistical outlier detection |

### Mock AI Engine Design

**File**: [`src/services/aiEngine.ts`](src/services/aiEngine.ts)

```typescript
// Deterministic state machine
queued (500ms) → parsing (1.5s) → analyzing (3s) → completed

// Entity extraction: Pattern-based NER
- People: /\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)\b/g
- Money: /\$\d+(?:,\d{3})*(?:\.\d+)?(?:\s*(?:million|billion))?/g
- Dates: /January|February|...\s+\d{1,2},?\s+\d{4}/g

// Confidence calculation
Base: 75% + contextual boosters (capitalization, context keywords, length)

// Summary generation
Executive summary: First 2-3 sentences
Key findings: Top 5 entity-dense sentences
```

### Why This Design?

- **Auditable**: Every processing step is traceable and reproducible
- **No Backend Required**: Runs entirely in the browser
- **Production-Ready Structure**: Replace mock functions with API calls
- **Educational**: Shows what AI systems actually do under the hood

---

## 🎨 Design System & UI Architecture

### Color System

```css
/* Neutral Base (Professional Dark Theme) */
--color-bg-primary: #0f1419
--color-bg-secondary: #1a1f29
--color-text-primary: #e6edf3

/* Entity Highlighting (Semantic Colors) */
--color-entity-person: #3b82f6       /* Blue */
--color-entity-organization: #8b5cf6 /* Purple */
--color-entity-date: #10b981         /* Green */
--color-entity-money: #f59e0b        /* Amber */
--color-entity-location: #ec4899     /* Pink */
--color-entity-metric: #06b6d4       /* Cyan */
--color-entity-technology: #6366f1   /* Indigo */

/* State Colors (Processing Pipeline) */
--color-state-queued: #6b7280        /* Gray */
--color-state-parsing: #3b82f6       /* Blue */
--color-state-analyzing: #8b5cf6     /* Purple */
--color-state-completed: #10b981     /* Green */
--color-state-failed: #ef4444        /* Red */
```

### Layout Architecture

**Multi-Panel Design** (3-column):

```
┌─────────────────────────────────────────────────────────┐
│                        HEADER                           │
│  [Upload] [Documents] [Search] [Insights]    Status    │
├──────────┬────────────────────────────────┬──────────────┤
│          │                                │              │
│ Document │      Main Content Area         │   Entity     │
│   List   │  (Upload/Viewer/Search/Dash)   │    Panel     │
│  320px   │         (flexible)             │    360px     │
│          │                                │              │
└──────────┴────────────────────────────────┴──────────────┘
```

**Rationale**:
- **Left sidebar**: Quick document navigation and status overview
- **Center panel**: Primary focus area (context-dependent)
- **Right sidebar**: Contextual information (entities, filters)
- **Fixed header**: Always-accessible navigation

---

## 🔍 Key Features Explained

### 1. Document Upload Demo

**Component**: [`DocumentUpload.tsx`](src/components/DocumentUpload.tsx)

- Drag-and-drop or click to upload
- Displays **pre-loaded demo files** with metadata
- Shows real-time processing status with progress bars
- Handles errors gracefully (oversized, unsupported, corrupted)

### 2. AI Summary & Key Findings

**Component**: [`DocumentViewer.tsx`](src/components/DocumentViewer.tsx)

- **Executive Summary**: High-level overview (2-3 sentences)
- **Key Findings**: Bullet-point insights with categories:
  - Financial, Risk, Opportunity, Compliance, Strategic, Operational
- **Confidence Scoring**: 0-100% per finding and overall
- **Metadata**: Topic, complexity, word count

### 3. Entity Extraction & Highlighting

**Types**: Person, Organization, Date, Money, Location, Metric, Technology

**Features**:
- **Inline highlighting** with color-coding
- **Side panel** listing all entities with:
  - Confidence bars
  - Occurrence frequency
  - Filtering by type
  - Sorting by confidence/frequency
- **Click to navigate**: Selecting an entity scrolls to occurrences

**Color Consistency**: Same color for entity type across all UI components

### 4. Cross-Document Search

**Component**: [`SearchPanel.tsx`](src/components/SearchPanel.tsx)

**Search Modes**:
- **Keyword**: Exact phrase and word matching
- **Semantic**: Concept-based similarity (mocked with thesaurus)

**Relevance Scoring**:
- Exact matches: 15 points per occurrence
- Entity matches: 20 points
- Summary matches: 25 points
- Semantic bonus: 10 points

**Result Display**:
- Relevance score (0-100)
- Explanation (why it matched)
- Snippet with highlighted keywords
- Matched entities and concepts

### 5. Insight Dashboard

**Component**: [`InsightDashboard.tsx`](src/components/InsightDashboard.tsx)

**Analytics**:
1. **Top Entities**: Most frequent across all documents
2. **Topic Clusters**: Documents grouped by similarity
3. **Document Overview**: Stats (count, entities, confidence)
4. **Anomalies**: Contradictions, outliers, inconsistencies
5. **Entity Distribution**: Breakdown by type

**Cross-Document Intelligence**:
- Analyzes **patterns across documents**, not just single-file summaries
- Identifies **entities mentioned in multiple documents**
- Detects **statistical outliers** (e.g., unusual financial figures)

### 6. Error Handling & Edge Cases

**Demonstrated Errors**:
- ❌ **Unsupported Format**: `.exe`, `.zip`, etc.
- ❌ **Oversized**: Files > 5MB
- ❌ **Corrupted**: Malformed content (use `corrupted-file-example.txt`)
- ❌ **Parsing Failed**: Text extraction error

**UI Feedback**:
- Clear error messages
- Retry/recovery options
- State preserved (can delete failed docs)

---

## 🔧 Technical Implementation Notes

### State Management

**Location**: [`App.tsx`](src/App.tsx)

- Uses React `useState` hooks (no Redux/Context needed for this scope)
- **Centralized state**: All documents, selected IDs, search results, insights
- **Callback props**: Parent-to-child communication for actions

### Processing Pipeline

**Location**: [`aiEngine.ts`](src/services/aiEngine.ts)

```typescript
async function processDocument(doc, onStateChange) {
  onStateChange('queued');
  await delay(500);
  
  onStateChange('parsing');
  const content = await extractTextContent(doc);
  await delay(1500);
  
  onStateChange('analyzing');
  const entities = extractEntities(content);
  const summary = generateSummary(content, entities);
  await delay(3000);
  
  onStateChange('completed');
  return { ...doc, content, entities, summary };
}
```

**Key Design Decisions**:
- ✅ Async/await for realistic delays
- ✅ State callbacks for UI updates during processing
- ✅ Deterministic timing (no random delays)
- ✅ Error handling at each stage

### Entity Highlighting Algorithm

**Location**: [`DocumentViewer.tsx`](src/components/DocumentViewer.tsx)

1. Collect all entity occurrences with positions (startIndex, endIndex)
2. Sort by position (earliest first)
3. Build React components:
   - Plain text segments
   - Highlighted entity spans with click handlers
4. Handle overlapping entities (use first match)

**Challenge**: Avoiding malformed HTML from overlapping highlights

---

## 🚀 Production Integration Guide

### Replacing Mock AI with Real APIs

**1. Entity Extraction**

Replace [`extractEntities()`](src/services/aiEngine.ts#L150) with:

```typescript
// Option A: spaCy REST API
const response = await fetch('https://your-api.com/ner', {
  method: 'POST',
  body: JSON.stringify({ text: content }),
});
const { entities } = await response.json();

// Option B: OpenAI GPT-4
const response = await openai.chat.completions.create({
  model: 'gpt-4',
  messages: [
    { role: 'system', content: 'Extract entities as JSON' },
    { role: 'user', content: content }
  ],
});
```

**2. Summarization**

Replace [`generateSummary()`](src/services/aiEngine.ts#L250) with:

```typescript
const response = await fetch('https://api.anthropic.com/v1/complete', {
  method: 'POST',
  headers: {
    'X-API-Key': process.env.ANTHROPIC_API_KEY,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    prompt: `Summarize this document:\n\n${content}`,
    model: 'claude-3-sonnet',
    max_tokens: 500,
  }),
});
```

**3. Semantic Search**

Replace [`performSearch()`](src/services/searchEngine.ts) with:

```typescript
// Generate embeddings
const embeddings = await openai.embeddings.create({
  model: 'text-embedding-3-small',
  input: [query, ...documentContents],
});

// Compute cosine similarity
const queryEmbedding = embeddings.data[0].embedding;
const similarities = documentEmbeddings.map(docEmbed =>
  cosineSimilarity(queryEmbedding, docEmbed)
);
```

**4. Document Parsing**

Replace [`extractTextContent()`](src/services/aiEngine.ts#L130) with:

```typescript
// For PDFs: Use pdf.js or pdf-parse
import pdf from 'pdf-parse';
const dataBuffer = await file.arrayBuffer();
const { text } = await pdf(dataBuffer);

// For DOCX: Use mammoth.js
import mammoth from 'mammoth';
const { value } = await mammoth.extractRawText({ arrayBuffer });
```

### Backend Architecture Recommendation

```
User Browser
     ↓
React Frontend (this app)
     ↓
API Gateway (auth, rate limiting)
     ↓
┌────────────────┬──────────────────┬───────────────┐
│ Document Queue │  NLP Service     │ Vector DB     │
│ (Redis/SQS)    │  (spaCy/GPT-4)   │ (Pinecone)    │
└────────────────┴──────────────────┴───────────────┘
     ↓                   ↓                  ↓
┌──────────────────────────────────────────────────┐
│         PostgreSQL (documents, metadata)         │
└──────────────────────────────────────────────────┘
```

---

## 📊 Performance & Scalability

### Current Demo Limitations

- **Client-side only**: All processing happens in the browser
- **No persistence**: Refresh = data loss
- **Mock files**: Limited to 5 pre-loaded documents
- **No concurrency**: Processes documents sequentially

### Production Optimizations

1. **Backend Processing Queue**:
   - Upload → S3/Cloud Storage
   - Trigger async Lambda/Cloud Function
   - Update database on completion

2. **Caching**:
   - Redis for entity lookups
   - CDN for document content
   - Pre-computed embeddings

3. **Pagination**:
   - Virtualized lists for 1000+ documents
   - Lazy-load entity panels
   - Stream large documents

4. **Real-time Updates**:
   - WebSocket for processing status
   - Server-Sent Events for insights updates

---

## 🛠️ Development

### Available Scripts

```bash
npm run dev      # Start development server (port 3000)
npm run build    # Build for production
npm run preview  # Preview production build
```

### Adding New Entity Types

1. **Add to types** ([`src/types/index.ts`](src/types/index.ts)):
```typescript
export type EntityType = 
  | 'person'
  | 'organization'
  | 'your_new_type'; // Add here

export const ENTITY_COLORS: Record<EntityType, string> = {
  your_new_type: '#your_color',
};
```

2. **Add extraction pattern** ([`src/services/aiEngine.ts`](src/services/aiEngine.ts)):
```typescript
const yourPattern = /your-regex-here/g;
entities.push(...extractByPattern(content, yourPattern, 'your_new_type', documentId));
```

3. **Update CSS** if needed for styling

---

## 🐛 Known Issues & Future Enhancements

### Current Limitations

- [ ] No real PDF/DOCX parsing (only .txt files work fully)
- [ ] Semantic search is keyword-based (no real embeddings)
- [ ] No user authentication or data persistence
- [ ] No export functionality (CSV, JSON, etc.)

### Planned Features

- [ ] Real-time collaboration (multiple users)
- [ ] Document comparison view (diff mode)
- [ ] Export reports (PDF, Excel)
- [ ] API integration templates
- [ ] Dark/light theme toggle

---

## 🤝 Contributing & Feedback

This is a **demonstration project** showing production-quality code architecture for AI document intelligence systems. It's designed to be:

- **Educational**: Learn AI/NLP concepts through working code
- **Extensible**: Easy to add real AI services
- **Professional**: Code patterns suitable for enterprise use

---

## 📄 License

MIT License - Feel free to use this as a template for your own projects.

---

## 📧 Questions?

**Key Files to Study**:
- [`src/types/index.ts`](src/types/index.ts) - Type system design
- [`src/services/aiEngine.ts`](src/services/aiEngine.ts) - Mock AI logic
- [`src/App.tsx`](src/App.tsx) - State management architecture
- [`src/components/DocumentViewer.tsx`](src/components/DocumentViewer.tsx) - Entity highlighting

**Architecture Decisions**:
- Why mock instead of real AI? → To demonstrate **the entire system** without backend dependencies
- Why deterministic processing? → To ensure **reproducible demos** and easier debugging
- Why TypeScript? → To show **type-safe patterns** for complex state management

---

**Built with React 18, TypeScript 5, and Vite 5** • Designed for Windows environments • No backend required
