/**
 * ============================================================================
 * Insight Dashboard
 * ============================================================================
 * 
 * Cross-document analytics dashboard showing patterns, trends, and anomalies.
 * Provides aggregate intelligence that isn't visible in single documents.
 * 
 * Sections:
 * - Corpus overview metrics
 * - Entity frequency chart
 * - Topic clusters visualization
 * - Timeline trends
 * - Detected anomalies
 */

import React, { useEffect, useMemo } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend
} from 'recharts';
import { 
  FileText, 
  Tag, 
  AlertTriangle, 
  TrendingUp,
  Users,
  Building2,
  Calendar,
  MapPin,
  Lightbulb,
  Activity
} from 'lucide-react';
import { useDocumentIntelligence } from '../../context/DocumentIntelligenceContext';
import { generateDashboardData } from '../../services/mockAI';
import { getEntityColor, formatDate } from '../../utils/helpers';
import type { EntityType, DetectedAnomaly } from '../../types';
import './InsightDashboard.css';

const ENTITY_COLORS: Record<EntityType, string> = {
  person: '#3B82F6',
  organization: '#8B5CF6',
  date: '#10B981',
  metric: '#F59E0B',
  location: '#14B8A6',
  concept: '#6366F1',
};

export const InsightDashboard: React.FC = () => {
  const { state, updateDashboard, completedDocuments } = useDocumentIntelligence();

  // Generate dashboard data when documents change
  useEffect(() => {
    const dashboardData = generateDashboardData(state.documents);
    updateDashboard(dashboardData);
  }, [state.documents, updateDashboard]);

  const { dashboardData } = state;

  if (!dashboardData || completedDocuments.length === 0) {
    return (
      <div className="insight-dashboard empty">
        <div className="empty-state">
          <Activity size={48} className="empty-icon" />
          <h3>No Data Available</h3>
          <p>Upload and process documents to see cross-document insights</p>
        </div>
      </div>
    );
  }

  return (
    <div className="insight-dashboard">
      {/* Dashboard Header */}
      <div className="dashboard-header">
        <h2>Insight Dashboard</h2>
        <span className="last-updated">
          Analyzing {dashboardData.corpusMetrics.totalDocuments} documents
        </span>
      </div>

      <div className="dashboard-content">
        {/* Corpus Metrics */}
        <section className="dashboard-section metrics-section">
          <h3 className="section-title">Corpus Overview</h3>
          <div className="metrics-grid">
            <MetricCard
              icon={<FileText size={20} />}
              label="Documents"
              value={dashboardData.corpusMetrics.totalDocuments}
              color="var(--accent-color)"
            />
            <MetricCard
              icon={<Tag size={20} />}
              label="Entities"
              value={dashboardData.corpusMetrics.totalEntities}
              color="var(--success-color)"
            />
            <MetricCard
              icon={<TrendingUp size={20} />}
              label="Avg Confidence"
              value={`${dashboardData.corpusMetrics.averageConfidence}%`}
              color={dashboardData.corpusMetrics.averageConfidence >= 70 ? 'var(--success-color)' : 'var(--warning-color)'}
            />
            <MetricCard
              icon={<Activity size={20} />}
              label="Topics"
              value={dashboardData.topicClusters.length}
              color="var(--info-color)"
            />
          </div>
        </section>

        {/* Entity Distribution */}
        <section className="dashboard-section">
          <h3 className="section-title">Entity Distribution</h3>
          <div className="charts-row">
            <div className="chart-container">
              <h4 className="chart-title">Entity Types</h4>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={dashboardData.corpusMetrics.topEntityTypes}
                    dataKey="count"
                    nameKey="type"
                    cx="50%"
                    cy="50%"
                    outerRadius={70}
                    label={({ type, count }) => `${type}: ${count}`}
                    labelLine={false}
                  >
                    {dashboardData.corpusMetrics.topEntityTypes.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={ENTITY_COLORS[entry.type as EntityType] || '#6B7280'} 
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="chart-container">
              <h4 className="chart-title">Top Entities by Frequency</h4>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={dashboardData.entityFrequency.slice(0, 8)} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                  <XAxis type="number" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                  <YAxis 
                    dataKey="entity" 
                    type="category" 
                    width={80} 
                    tick={{ fontSize: 11, fill: 'var(--text-secondary)' }}
                    tickFormatter={(value) => value.length > 12 ? value.slice(0, 12) + '...' : value}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      background: 'var(--surface-primary)', 
                      border: '1px solid var(--border-color)',
                      borderRadius: '6px'
                    }}
                  />
                  <Bar dataKey="frequency" fill="var(--accent-color)" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>

        {/* Topic Clusters */}
        <section className="dashboard-section">
          <h3 className="section-title">Topic Clusters</h3>
          <div className="topic-clusters">
            {dashboardData.topicClusters.slice(0, 6).map(cluster => (
              <TopicClusterCard key={cluster.clusterId} cluster={cluster} />
            ))}
            {dashboardData.topicClusters.length === 0 && (
              <p className="no-data">No topic clusters detected</p>
            )}
          </div>
        </section>

        {/* Timeline Trends */}
        {dashboardData.timelineTrends.length > 1 && (
          <section className="dashboard-section">
            <h3 className="section-title">Timeline Trends</h3>
            <div className="chart-container wide">
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={dashboardData.timelineTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                  <XAxis 
                    dataKey="date" 
                    tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
                    tickFormatter={(date) => new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                  <Tooltip 
                    contentStyle={{ 
                      background: 'var(--surface-primary)', 
                      border: '1px solid var(--border-color)',
                      borderRadius: '6px'
                    }}
                    labelFormatter={(date) => formatDate(new Date(date))}
                  />
                  <Legend />
                  <Line 
                    type="monotone" 
                    dataKey="documentCount" 
                    name="Documents"
                    stroke="var(--accent-color)" 
                    strokeWidth={2}
                    dot={{ fill: 'var(--accent-color)' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>
        )}

        {/* Detected Anomalies */}
        <section className="dashboard-section">
          <h3 className="section-title">
            <AlertTriangle size={16} />
            Detected Anomalies & Patterns
          </h3>
          <div className="anomalies-list">
            {dashboardData.anomalies.length === 0 ? (
              <div className="no-anomalies">
                <span className="check-icon">✓</span>
                <p>No anomalies detected across your documents</p>
              </div>
            ) : (
              dashboardData.anomalies.map(anomaly => (
                <AnomalyCard key={anomaly.id} anomaly={anomaly} />
              ))
            )}
          </div>
        </section>

        {/* Entity Legend */}
        <section className="dashboard-section">
          <h3 className="section-title">Entity Type Legend</h3>
          <div className="entity-legend-grid">
            <EntityLegendItem type="person" icon={<Users size={14} />} label="People" />
            <EntityLegendItem type="organization" icon={<Building2 size={14} />} label="Organizations" />
            <EntityLegendItem type="date" icon={<Calendar size={14} />} label="Dates" />
            <EntityLegendItem type="metric" icon={<TrendingUp size={14} />} label="Metrics" />
            <EntityLegendItem type="location" icon={<MapPin size={14} />} label="Locations" />
            <EntityLegendItem type="concept" icon={<Lightbulb size={14} />} label="Concepts" />
          </div>
        </section>
      </div>
    </div>
  );
};

/**
 * Metric card component.
 */
interface MetricCardProps {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  color: string;
}

const MetricCard: React.FC<MetricCardProps> = ({ icon, label, value, color }) => (
  <div className="metric-card">
    <div className="metric-icon" style={{ color }}>
      {icon}
    </div>
    <div className="metric-content">
      <span className="metric-value" style={{ color }}>{value}</span>
      <span className="metric-label">{label}</span>
    </div>
  </div>
);

/**
 * Topic cluster card component.
 */
interface TopicClusterCardProps {
  cluster: {
    clusterId: string;
    name: string;
    keywords: string[];
    documentIds: string[];
    coherenceScore: number;
  };
}

const TopicClusterCard: React.FC<TopicClusterCardProps> = ({ cluster }) => (
  <div className="topic-cluster-card">
    <div className="cluster-header">
      <span className="cluster-name">{cluster.name}</span>
      <span className="cluster-score">{cluster.coherenceScore}%</span>
    </div>
    <div className="cluster-docs">
      <FileText size={12} />
      <span>{cluster.documentIds.length} document{cluster.documentIds.length !== 1 ? 's' : ''}</span>
    </div>
    <div className="cluster-keywords">
      {cluster.keywords.slice(0, 5).map((kw, i) => (
        <span key={i} className="keyword">{kw}</span>
      ))}
    </div>
  </div>
);

/**
 * Anomaly card component.
 */
interface AnomalyCardProps {
  anomaly: DetectedAnomaly;
}

const AnomalyCard: React.FC<AnomalyCardProps> = ({ anomaly }) => {
  const severityColors = {
    high: 'var(--error-color)',
    medium: 'var(--warning-color)',
    low: 'var(--text-muted)',
  };

  const typeLabels = {
    contradiction: 'Contradiction',
    outlier: 'Outlier',
    sudden_change: 'Sudden Change',
    missing_data: 'Missing Data',
  };

  return (
    <div className={`anomaly-card severity-${anomaly.severity}`}>
      <div className="anomaly-header">
        <span 
          className="anomaly-type"
          style={{ color: severityColors[anomaly.severity] }}
        >
          {typeLabels[anomaly.type]}
        </span>
        <span className="anomaly-severity">{anomaly.severity}</span>
      </div>
      <p className="anomaly-description">{anomaly.description}</p>
      <div className="anomaly-footer">
        <span className="affected-docs">
          {anomaly.affectedDocuments.length} document{anomaly.affectedDocuments.length !== 1 ? 's' : ''} affected
        </span>
        <span className="suggested-action">{anomaly.suggestedAction}</span>
      </div>
    </div>
  );
};

/**
 * Entity legend item component.
 */
interface EntityLegendItemProps {
  type: EntityType;
  icon: React.ReactNode;
  label: string;
}

const EntityLegendItem: React.FC<EntityLegendItemProps> = ({ type, icon, label }) => {
  const colors = getEntityColor(type);
  return (
    <div 
      className="entity-legend-item"
      style={{ backgroundColor: colors.bg, borderColor: colors.border }}
    >
      <span style={{ color: colors.text }}>{icon}</span>
      <span style={{ color: colors.text }}>{label}</span>
    </div>
  );
};

export default InsightDashboard;
