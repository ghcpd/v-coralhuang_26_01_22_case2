/**
 * Insight Dashboard Component
 * Cross-document analytics and pattern detection
 */

import { CrossDocumentInsights, Document, ENTITY_COLORS } from '../types';
import { BarChart3, TrendingUp, AlertTriangle, Layers, Tag } from 'lucide-react';
import './InsightDashboard.css';

interface InsightDashboardProps {
  insights: CrossDocumentInsights | null;
  documents: Document[];
  onEntitySelect: (entityId: string) => void;
  onDocumentSelect: (documentId: string) => void;
}

export default function InsightDashboard({
  insights,
  documents,
  onEntitySelect,
  onDocumentSelect,
}: InsightDashboardProps) {
  const completedDocs = documents.filter(d => d.state === 'completed');

  if (completedDocs.length === 0) {
    return (
      <div className="dashboard-empty">
        <BarChart3 size={48} className="empty-icon" />
        <h3>No Data Available</h3>
        <p className="text-secondary">
          Upload and process documents to see cross-document insights
        </p>
      </div>
    );
  }

  if (!insights) {
    return (
      <div className="dashboard-loading">
        <div className="spinner" style={{ width: '48px', height: '48px', borderWidth: '4px' }} />
        <h3>Generating Insights...</h3>
        <p className="text-secondary">Analyzing {completedDocs.length} documents</p>
      </div>
    );
  }

  return (
    <div className="insight-dashboard">
      <div className="dashboard-header">
        <div>
          <h2>Cross-Document Intelligence Dashboard</h2>
          <p className="text-secondary">
            Analyzing {completedDocs.length} processed documents • 
            Generated {new Date(insights.generatedAt).toLocaleTimeString()}
          </p>
        </div>
      </div>

      <div className="dashboard-grid">
        {/* Top Entities */}
        <div className="dashboard-card large">
          <div className="card-header">
            <Tag size={20} />
            <h3>Most Frequent Entities</h3>
          </div>
          <div className="entity-frequency-list">
            {insights.topEntities.slice(0, 15).map((item, index) => (
              <div
                key={item.entity.id}
                className="entity-frequency-item"
                onClick={() => onEntitySelect(item.entity.id)}
              >
                <div className="entity-rank">{index + 1}</div>
                <div
                  className="entity-type-dot"
                  style={{ background: ENTITY_COLORS[item.entity.type] }}
                />
                <div className="entity-frequency-info">
                  <div className="entity-name">{item.entity.text}</div>
                  <div className="entity-type-text text-tertiary">
                    {item.entity.type}
                  </div>
                </div>
                <div className="entity-stats">
                  <div className="stat-value">{item.frequency}</div>
                  <div className="stat-label text-tertiary">mentions</div>
                </div>
                <div className="entity-stats">
                  <div className="stat-value">{item.documentCount}</div>
                  <div className="stat-label text-tertiary">docs</div>
                </div>
                <div className="frequency-bar-container">
                  <div
                    className="frequency-bar"
                    style={{
                      width: `${(item.frequency / insights.topEntities[0].frequency) * 100}%`,
                      background: ENTITY_COLORS[item.entity.type],
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Topic Clusters */}
        <div className="dashboard-card">
          <div className="card-header">
            <Layers size={20} />
            <h3>Topic Clusters</h3>
          </div>
          <div className="topic-cluster-list">
            {insights.topicClusters.map((cluster) => (
              <div key={cluster.id} className="topic-cluster-item">
                <div className="cluster-header">
                  <div className="cluster-name">{cluster.name}</div>
                  <div className="cluster-coherence">
                    {cluster.coherenceScore}%
                  </div>
                </div>
                <div className="cluster-keywords">
                  {cluster.keywords.map((keyword) => (
                    <span key={keyword} className="keyword-tag">
                      {keyword}
                    </span>
                  ))}
                </div>
                <div className="cluster-docs text-tertiary">
                  {cluster.documentIds.length} documents in cluster
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Document Overview */}
        <div className="dashboard-card">
          <div className="card-header">
            <BarChart3 size={20} />
            <h3>Document Overview</h3>
          </div>
          <div className="document-overview-stats">
            <div className="overview-stat">
              <div className="stat-value-large">{completedDocs.length}</div>
              <div className="stat-label text-secondary">Processed Documents</div>
            </div>
            <div className="overview-stat">
              <div className="stat-value-large">
                {completedDocs.reduce((sum, d) => sum + (d.entities?.length || 0), 0)}
              </div>
              <div className="stat-label text-secondary">Total Entities</div>
            </div>
            <div className="overview-stat">
              <div className="stat-value-large">
                {Math.round(
                  completedDocs.reduce((sum, d) => sum + (d.summary?.overallConfidence || 0), 0) / 
                  completedDocs.length
                )}%
              </div>
              <div className="stat-label text-secondary">Avg Confidence</div>
            </div>
          </div>

          <div className="document-type-breakdown">
            <h4>Documents by Topic</h4>
            {insights.topicClusters.map((cluster) => (
              <div key={cluster.id} className="type-breakdown-item">
                <div className="breakdown-label">{cluster.name}</div>
                <div className="breakdown-bar">
                  <div
                    className="breakdown-bar-fill"
                    style={{
                      width: `${(cluster.documentIds.length / completedDocs.length) * 100}%`,
                    }}
                  />
                </div>
                <div className="breakdown-count text-tertiary">
                  {cluster.documentIds.length}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Anomalies */}
        {insights.anomalies.length > 0 && (
          <div className="dashboard-card">
            <div className="card-header">
              <AlertTriangle size={20} />
              <h3>Detected Anomalies</h3>
            </div>
            <div className="anomaly-list">
              {insights.anomalies.map((anomaly) => (
                <div
                  key={anomaly.id}
                  className={`anomaly-item severity-${anomaly.severity}`}
                >
                  <div className="anomaly-header">
                    <span className={`anomaly-type ${anomaly.type}`}>
                      {anomaly.type.replace(/_/g, ' ')}
                    </span>
                    <span className={`anomaly-severity severity-${anomaly.severity}`}>
                      {anomaly.severity}
                    </span>
                  </div>
                  <div className="anomaly-description">{anomaly.description}</div>
                  <div className="anomaly-meta text-tertiary">
                    {anomaly.affectedDocuments.length} documents affected • 
                    {anomaly.confidence}% confidence
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Entity Type Distribution */}
        <div className="dashboard-card">
          <div className="card-header">
            <TrendingUp size={20} />
            <h3>Entity Type Distribution</h3>
          </div>
          <div className="entity-type-distribution">
            {Object.entries(ENTITY_COLORS).map(([type, color]) => {
              const count = insights.topEntities.filter(e => e.entity.type === type).length;
              if (count === 0) return null;

              return (
                <div key={type} className="distribution-item">
                  <div className="distribution-header">
                    <div className="distribution-label">
                      <div
                        className="distribution-color"
                        style={{ background: color }}
                      />
                      <span>{type}</span>
                    </div>
                    <span className="distribution-count">{count}</span>
                  </div>
                  <div className="distribution-bar">
                    <div
                      className="distribution-bar-fill"
                      style={{
                        width: `${(count / insights.topEntities.length) * 100}%`,
                        background: color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
