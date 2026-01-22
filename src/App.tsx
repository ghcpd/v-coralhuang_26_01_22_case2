import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import classNames from 'classnames';
import {
  buildDocumentRecord,
  colorFor,
  describeRelevance,
  detectAnomalies,
  entityLabel,
  filterDocuments,
  formatSize,
  generateMockSummary,
  highlightText,
  validateFile,
  willFail
} from './mockProcessing';
import { DocumentRecord, ExtractedEntity, SearchFilters } from './types';
import { SEMANTIC_SEEDS } from './constants';

const MOCK_FILES = [
  'market-overview.pdf',
  'contract-risk.docx',
  'research-note.txt',
  'system-log.txt',
  'oversized-placeholder.txt',
  'corrupt-sample.txt'
];

const defaultFilters: SearchFilters = {
  keyword: '',
  semanticConcept: '',
  entityType: 'any',
  status: 'any',
  minConfidence: 0,
  maxConfidence: 100
};

function App() {
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filters, setFilters] = useState<SearchFilters>(defaultFilters);
  const uploadRef = useRef<HTMLInputElement | null>(null);
  const viewerRef = useRef<HTMLDivElement | null>(null);
  const timersRef = useRef<Record<string, number[]>>({});
  const [loadingMocks, setLoadingMocks] = useState(false);

  const selectedDoc = documents.find(d => d.id === selectedId) ?? documents[0];

  const updateDocument = useCallback((id: string, updater: (doc: DocumentRecord) => DocumentRecord) => {
    setDocuments(prev => prev.map(doc => (doc.id === id ? updater(doc) : doc)));
  }, []);

  useEffect(() => {
    return () => {
      Object.values(timersRef.current).flat().forEach(t => clearTimeout(t));
    };
  }, []);

  const deriveTopics = useCallback((text: string): string[] => {
    const topics: string[] = [];
    if (/risk|liability|breach/i.test(text)) topics.push('Risk & Compliance');
    if (/profit|revenue|margin|loss/i.test(text)) topics.push('Financial Performance');
    if (/research|experiment|study/i.test(text)) topics.push('Research Insights');
    if (/uptime|latency|incident|outage/i.test(text)) topics.push('Operational Resilience');
    if (topics.length === 0) topics.push('General Content');
    return topics;
  }, []);

  // Deterministic state machine: timed promotions through queued → parsing → analyzing → completed/failed for auditability.
  const runPipeline = useCallback((record: DocumentRecord, failureReason?: string) => {
    const timeouts: number[] = [];
    const stepDurations = [600, 1300, 2100]; // deterministic progression per state

    const schedule = (delay: number, statusIndexTarget: number, action: () => void) => {
      const t = window.setTimeout(() => {
        action();
      }, delay);
      timeouts.push(t);
    };

    // Parsing stage
    schedule(stepDurations[0], 1, () => {
      updateDocument(record.id, doc => ({ ...doc, status: 'parsing' }));
    });

    // Analyzing stage
    schedule(stepDurations[1], 2, () => {
      updateDocument(record.id, doc => ({ ...doc, status: 'analyzing' }));
    });

    // Completion or failure
    schedule(stepDurations[2], 3, () => {
      if (failureReason || willFail(record.name)) {
        updateDocument(record.id, doc => ({ ...doc, status: 'failed', failureReason: failureReason ?? 'Corrupted content detected' }));
        return;
      }

      const summary = generateMockSummary(record.rawText, record.name);
      const semanticTopics = deriveTopics(record.rawText);
      const anomalies = detectAnomalies(record.rawText);

      updateDocument(record.id, doc => ({
        ...doc,
        status: 'completed',
        summary: summary.summary,
        keyFindings: summary.keyFindings,
        confidence: summary.confidence,
        semanticTopics,
        anomalies
      }));
    });

    timersRef.current[record.id] = timeouts;
  }, [deriveTopics, updateDocument]);

  const handleFiles = async (incoming: FileList | File[]) => {
    const files = Array.from(incoming);
    for (const file of files) {
      const validation = validateFile(file);
      if (!validation.ok) {
        const failedRecord: DocumentRecord = {
          id: crypto.randomUUID(),
          name: file.name,
          size: file.size,
          type: file.name.split('.').pop() ?? 'unknown',
          uploadedAt: Date.now(),
          status: 'failed',
          failureReason: validation.reason,
          rawText: '',
          entities: []
        };
        setDocuments(prev => [failedRecord, ...prev]);
        continue;
      }

      const text = await file.text();
      const record = buildDocumentRecord(file, text);
      setDocuments(prev => [record, ...prev]);
      setSelectedId(record.id);
      runPipeline(record);
    }
  };

  const handleDrop = async (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (event.dataTransfer?.files?.length) {
      await handleFiles(event.dataTransfer.files);
    }
  };

  const loadMockDocuments = async () => {
    try {
      setLoadingMocks(true);
      for (const name of MOCK_FILES) {
        const res = await fetch(`/mock-documents/${name}`);
        const blob = await res.blob();
        const ext = name.split('.').pop() ?? 'txt';
        const file = new File([blob], name, { type: blob.type || `text/${ext}` });
        await handleFiles([file]);
      }
    } finally {
      setLoadingMocks(false);
    }
  };

  const onEntityClick = (entity: ExtractedEntity) => {
    const anchor = document.getElementById(`anchor-${entity.id}`);
    anchor?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const searchResults = useMemo(() => filterDocuments(documents, filters), [documents, filters]);

  const entityFrequency = useMemo(() => {
    return documents.reduce<Record<string, number>>((acc, doc) => {
      doc.entities.forEach(e => {
        const key = `${e.type}:${e.value}`;
        acc[key] = (acc[key] ?? 0) + 1;
      });
      return acc;
    }, {});
  }, [documents]);

  const timeline = useMemo(() => {
    return documents.map(doc => ({
      label: doc.name,
      date: doc.timelineDate ?? new Date(doc.uploadedAt).toISOString().split('T')[0],
      status: doc.status
    }));
  }, [documents]);

  const anomalies = useMemo(() => documents.flatMap(d => d.anomalies?.map(a => `${d.name}: ${a}`) ?? []), [documents]);

  const topicClusters = useMemo(() => {
    const buckets: Record<string, number> = {};
    documents.forEach(doc => {
      (doc.semanticTopics ?? ['General Content']).forEach(topic => {
        buckets[topic] = (buckets[topic] ?? 0) + 1;
      });
    });
    return buckets;
  }, [documents]);

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <h1>AI Document Intelligence & Insight Analysis</h1>
          <div className="small-label">Upload → Parse → Analyze → Insights (deterministic pipeline)</div>
        </div>
        <div className="badge">Mocked end-to-end / No backend required</div>
      </header>

      <section className="panel collapsible" onDragOver={e => e.preventDefault()} onDrop={handleDrop}>
        <h2>Upload & Queue</h2>
        <div className="upload-area" onClick={() => uploadRef.current?.click()}>
          <div>Drop PDF / DOCX / TXT here or use the picker</div>
          <div className="upload-actions">
            <button onClick={() => uploadRef.current?.click()}>Select files</button>
            <button className="secondary" onClick={loadMockDocuments} disabled={loadingMocks}>
              {loadingMocks ? 'Loading mocks…' : 'Load mock documents'}
            </button>
          </div>
          <div className="small-label">States: queued → parsing → analyzing → completed / failed</div>
        </div>
        <input
          type="file"
          multiple
          ref={uploadRef}
          style={{ display: 'none' }}
          accept=".pdf,.doc,.docx,.txt"
          onChange={e => e.target.files && handleFiles(e.target.files)}
        />

        <div className="doc-list section-scroll">
          {documents.map(doc => (
            <div key={doc.id} className="doc-card" onClick={() => setSelectedId(doc.id)}>
              <div>
                <div style={{ fontWeight: 700 }}>{doc.name}</div>
                <div className="doc-meta">
                  {doc.type.toUpperCase()} • {formatSize(doc.size)} • {new Date(doc.uploadedAt).toLocaleTimeString()}
                </div>
                {doc.failureReason && <div className="doc-meta" style={{ color: '#b91c1c' }}>Reason: {doc.failureReason}</div>}
                {typeof doc.confidence === 'number' && (
                  <div className="confidence-bar" title="AI confidence estimate">
                    <div
                      className="confidence-fill"
                      style={{ width: `${doc.confidence}%`, background: doc.confidence > 75 ? '#16a34a' : '#f59e0b' }}
                    />
                  </div>
                )}
              </div>
              <div className={classNames('status-chip', `status-${doc.status}`)}>{doc.status}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="panel viewer-shell">
        <div className="viewer-top">
          <div>
            <h2>Document Viewer</h2>
            {selectedDoc ? (
              <div className="document-content" ref={viewerRef}>
                {/* Highlighted segments carry anchors so the entity list can scroll to precise occurrences. */}
                {highlightText(selectedDoc.rawText || 'No content', selectedDoc.entities).map((chunk, idx) => (
                  <span
                    key={`${chunk.segment}-${idx}`}
                    id={chunk.entityId ? `anchor-${chunk.entityId}` : undefined}
                    className={chunk.className}
                  >
                    {chunk.segment}
                  </span>
                ))}
              </div>
            ) : (
              <div className="document-content">Select a document to inspect.</div>
            )}
          </div>
          <div>
            <h2>AI Summary & Findings</h2>
            {selectedDoc ? (
              <div className="panel" style={{ height: '100%', boxShadow: 'none' }}>
                <div className={classNames('status-chip', `status-${selectedDoc.status}`)}>{selectedDoc.status}</div>
                {selectedDoc.status === 'failed' && <div style={{ color: '#b91c1c' }}>{selectedDoc.failureReason}</div>}
                {selectedDoc.status !== 'failed' && (
                  <>
                    <div style={{ margin: '8px 0', fontWeight: 700 }}>Executive Summary</div>
                    <div>{selectedDoc.summary ?? 'Pending completion of analysis...'}</div>
                    <div style={{ marginTop: 8, fontWeight: 700 }}>Key Findings</div>
                    <ul>
                      {(selectedDoc.keyFindings ?? ['Awaiting findings']).map(f => (
                        <li key={f}>{f}</li>
                      ))}
                    </ul>
                    <div style={{ marginTop: 8 }}>
                      <div className="small-label">Confidence</div>
                      {/* Confidence bar keeps uncertainty visible until analysis completes. */}
                      <div className="confidence-bar">
                        <div
                          className="confidence-fill"
                          style={{ width: `${selectedDoc.confidence ?? 12}%`, background: (selectedDoc.confidence ?? 12) > 70 ? '#16a34a' : '#f59e0b' }}
                        />
                      </div>
                      <div>{selectedDoc.confidence ?? 'pending'}%</div>
                    </div>
                    <div style={{ marginTop: 8 }}>
                      <div className="small-label">Topics</div>
                      <div>{(selectedDoc.semanticTopics ?? ['Pending']).join(', ')}</div>
                    </div>
                    {selectedDoc.anomalies && selectedDoc.anomalies.length > 0 && (
                      <div style={{ marginTop: 8 }}>
                        <div className="small-label">Detected Anomalies</div>
                        <ul>
                          {selectedDoc.anomalies.map(a => (
                            <li key={a} style={{ color: '#b91c1c' }}>{a}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </>
                )}
              </div>
            ) : (
              <div className="panel" style={{ height: '100%', boxShadow: 'none' }}>No document selected.</div>
            )}
          </div>
        </div>
      </section>

      <section className="panel collapsible" style={{ overflow: 'auto' }}>
        <h2>Entities & Search</h2>
        <div className="entities-panel">
          {selectedDoc ? (
            selectedDoc.entities.length > 0 ? (
              selectedDoc.entities.map(entity => (
                <div key={entity.id} className="entity-pill" onClick={() => onEntityClick(entity)}>
                  <div>
                    <div style={{ fontWeight: 700 }}>{entity.value}</div>
                    <div className="small-label">{entityLabel(entity.type)}</div>
                  </div>
                  <div style={{ color: colorFor(entity.type), fontWeight: 700 }}>{entity.type}</div>
                </div>
              ))
            ) : (
              <div className="doc-meta">No entities extracted yet.</div>
            )
          ) : (
            <div className="doc-meta">Select a document to view entities.</div>
          )}
        </div>

        <div style={{ marginTop: 12 }}>
          <h3>Cross-document Search</h3>
          <input
            placeholder="Keyword"
            value={filters.keyword}
            onChange={e => setFilters(prev => ({ ...prev, keyword: e.target.value }))}
            style={{ width: '100%', padding: 8, borderRadius: 8, border: '1px solid #e5e7eb' }}
          />
          <div className="search-filters">
            <select
              value={filters.semanticConcept}
              onChange={e => setFilters(prev => ({ ...prev, semanticConcept: e.target.value }))}
            >
              <option value="">Semantic concept</option>
              {Object.keys(SEMANTIC_SEEDS).map(seed => (
                <option key={seed} value={seed}>{seed}</option>
              ))}
            </select>
            <select value={filters.entityType} onChange={e => setFilters(prev => ({ ...prev, entityType: e.target.value as any }))}>
              <option value="any">Any entity</option>
              <option value="person">People</option>
              <option value="org">Organizations</option>
              <option value="date">Dates</option>
              <option value="metric">Metrics</option>
            </select>
            <select value={filters.status} onChange={e => setFilters(prev => ({ ...prev, status: e.target.value as any }))}>
              <option value="any">Any status</option>
              <option value="queued">Queued</option>
              <option value="parsing">Parsing</option>
              <option value="analyzing">Analyzing</option>
              <option value="completed">Completed</option>
              <option value="failed">Failed</option>
            </select>
            <div>
              <div className="small-label">Confidence range</div>
              <input
                type="range"
                min={0}
                max={100}
                value={filters.minConfidence}
                onChange={e => setFilters(prev => ({ ...prev, minConfidence: Number(e.target.value) }))}
              />
              <input
                type="range"
                min={0}
                max={100}
                value={filters.maxConfidence}
                onChange={e => setFilters(prev => ({ ...prev, maxConfidence: Number(e.target.value) }))}
              />
              <div className="doc-meta">{filters.minConfidence}% – {filters.maxConfidence}%</div>
            </div>
          </div>
          <div className="search-results">
            {searchResults.map(doc => (
              <div key={doc.id} className="result-card">
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <div style={{ fontWeight: 700 }}>{doc.name}</div>
                  <div className={classNames('status-chip', `status-${doc.status}`)}>{doc.status}</div>
                </div>
                <div className="doc-meta">Relevance: {describeRelevance(doc, filters)}</div>
                <div className="doc-meta">Confidence: {doc.confidence ?? 'pending'}%</div>
                <div className="doc-meta">Matched entities: {doc.entities.map(e => e.value).join(', ') || 'n/a'}</div>
                <button style={{ marginTop: 6 }} onClick={() => setSelectedId(doc.id)}>Open document</button>
              </div>
            ))}
            {searchResults.length === 0 && <div className="doc-meta">No results matching filters.</div>}
          </div>
        </div>

        <div style={{ marginTop: 12 }}>
          <h3>Insight Dashboard</h3>
          <div className="dashboard-grid">
            <div className="metric-card">
              <div className="small-label">Entity frequency</div>
              {Object.keys(entityFrequency).length === 0 && <div className="doc-meta">No entities yet.</div>}
              {Object.entries(entityFrequency).map(([key, count]) => (
                <div key={key} style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>{key}</span>
                  <span>{count}</span>
                </div>
              ))}
            </div>
            <div className="metric-card">
              <div className="small-label">Topic clusters</div>
              {Object.entries(topicClusters).map(([topic, count]) => (
                <div key={topic} style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>{topic}</span>
                  <span>{count}</span>
                </div>
              ))}
            </div>
            <div className="metric-card">
              <div className="small-label">Timeline</div>
              <table className="table-like">
                <tbody>
                  {timeline.map(item => (
                    <tr key={item.label}>
                      <td>{item.label}</td>
                      <td>{item.date}</td>
                      <td><span className={classNames('status-chip', `status-${item.status}`)}>{item.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="metric-card">
              <div className="small-label">Anomalies</div>
              {anomalies.length === 0 && <div className="doc-meta">No anomalies detected.</div>}
              <ul>
                {anomalies.map(a => (
                  <li key={a} style={{ color: '#b91c1c' }}>{a}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default App;
