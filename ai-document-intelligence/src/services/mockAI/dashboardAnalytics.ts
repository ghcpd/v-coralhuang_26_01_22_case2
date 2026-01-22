/**
 * ============================================================================
 * Dashboard Analytics Engine
 * ============================================================================
 * 
 * Computes cross-document intelligence metrics and insights.
 * This engine aggregates data across all processed documents to surface
 * patterns, trends, and anomalies that aren't visible in individual documents.
 * 
 * Key Analytics:
 * - Entity frequency analysis across corpus
 * - Topic clustering and coherence scoring
 * - Temporal trend detection
 * - Anomaly and contradiction detection
 */

import type {
  Document,
  DashboardData,
  EntityFrequencyData,
  TopicCluster,
  TimelineTrend,
  DetectedAnomaly,
  CorpusMetrics,
  EntityType,
  ExtractedEntity,
} from '../../types';

/**
 * Generates comprehensive dashboard data from all documents.
 */
export function generateDashboardData(documents: Document[]): DashboardData {
  const completedDocs = documents.filter(
    doc => doc.processingState.status === 'completed' && doc.analysis
  );

  if (completedDocs.length === 0) {
    return getEmptyDashboardData();
  }

  return {
    entityFrequency: computeEntityFrequency(completedDocs),
    topicClusters: computeTopicClusters(completedDocs),
    timelineTrends: computeTimelineTrends(completedDocs),
    anomalies: detectAnomalies(completedDocs),
    corpusMetrics: computeCorpusMetrics(completedDocs),
  };
}

/**
 * Returns empty dashboard data structure.
 */
function getEmptyDashboardData(): DashboardData {
  return {
    entityFrequency: [],
    topicClusters: [],
    timelineTrends: [],
    anomalies: [],
    corpusMetrics: {
      totalDocuments: 0,
      totalEntities: 0,
      averageConfidence: 0,
      processingSuccessRate: 0,
      topEntityTypes: [],
      dateRange: null,
    },
  };
}

/**
 * Computes entity frequency across all documents.
 */
function computeEntityFrequency(documents: Document[]): EntityFrequencyData[] {
  const entityMap = new Map<string, {
    entity: string;
    type: EntityType;
    totalFrequency: number;
    documentIds: Set<string>;
    contexts: { documentId: string; context: string }[];
  }>();

  // Aggregate entities across documents
  documents.forEach(doc => {
    if (!doc.analysis) return;

    doc.analysis.entities.forEach(entity => {
      const key = `${entity.type}:${entity.normalizedValue.toLowerCase()}`;
      
      if (!entityMap.has(key)) {
        entityMap.set(key, {
          entity: entity.value,
          type: entity.type,
          totalFrequency: 0,
          documentIds: new Set(),
          contexts: [],
        });
      }

      const data = entityMap.get(key)!;
      data.totalFrequency += entity.metadata.frequency;
      data.documentIds.add(doc.id);
      
      if (entity.positions.length > 0 && data.contexts.length < 5) {
        data.contexts.push({
          documentId: doc.id,
          context: entity.positions[0].sentenceContext,
        });
      }
    });
  });

  // Convert to frequency data and sort by frequency
  return Array.from(entityMap.values())
    .map(data => ({
      entity: data.entity,
      entityType: data.type,
      frequency: data.totalFrequency,
      documentCount: data.documentIds.size,
      trend: determineTrend(data.documentIds.size, documents.length),
      recentMentions: data.contexts,
    }))
    .sort((a, b) => b.frequency - a.frequency)
    .slice(0, 50); // Top 50 entities
}

/**
 * Determines trend based on document coverage.
 */
function determineTrend(
  documentCount: number,
  totalDocuments: number
): 'increasing' | 'stable' | 'decreasing' {
  const coverage = documentCount / totalDocuments;
  
  // Mock trend detection - in reality would compare across time periods
  if (coverage > 0.6) return 'increasing';
  if (coverage > 0.3) return 'stable';
  return 'decreasing';
}

/**
 * Clusters documents by topic similarity.
 */
function computeTopicClusters(documents: Document[]): TopicCluster[] {
  const topicMap = new Map<string, {
    keywords: Set<string>;
    documentIds: Set<string>;
    confidenceSum: number;
    count: number;
  }>();

  // Aggregate topics
  documents.forEach(doc => {
    if (!doc.analysis) return;

    doc.analysis.topics.forEach(topic => {
      if (!topicMap.has(topic.topic)) {
        topicMap.set(topic.topic, {
          keywords: new Set(),
          documentIds: new Set(),
          confidenceSum: 0,
          count: 0,
        });
      }

      const data = topicMap.get(topic.topic)!;
      topic.keywords.forEach(kw => data.keywords.add(kw));
      data.documentIds.add(doc.id);
      data.confidenceSum += topic.confidence;
      data.count++;
    });
  });

  // Convert to clusters
  return Array.from(topicMap.entries())
    .map(([topic, data], index) => ({
      clusterId: `cluster-${index}`,
      name: topic,
      keywords: Array.from(data.keywords),
      documentIds: Array.from(data.documentIds),
      coherenceScore: Math.round(data.confidenceSum / data.count),
      centralConcepts: Array.from(data.keywords).slice(0, 5),
    }))
    .filter(cluster => cluster.documentIds.length > 0)
    .sort((a, b) => b.documentIds.length - a.documentIds.length);
}

/**
 * Computes timeline trends based on document dates.
 */
function computeTimelineTrends(documents: Document[]): TimelineTrend[] {
  // Group documents by upload date (day granularity)
  const dateMap = new Map<string, {
    documents: Document[];
    entityCounts: Record<EntityType, number>;
    topics: string[];
  }>();

  documents.forEach(doc => {
    const dateKey = doc.uploadTimestamp.toISOString().split('T')[0];
    
    if (!dateMap.has(dateKey)) {
      dateMap.set(dateKey, {
        documents: [],
        entityCounts: {
          person: 0,
          organization: 0,
          date: 0,
          metric: 0,
          location: 0,
          concept: 0,
        },
        topics: [],
      });
    }

    const data = dateMap.get(dateKey)!;
    data.documents.push(doc);

    if (doc.analysis) {
      doc.analysis.entities.forEach(entity => {
        data.entityCounts[entity.type]++;
      });
      doc.analysis.topics.forEach(topic => {
        if (!data.topics.includes(topic.topic)) {
          data.topics.push(topic.topic);
        }
      });
    }
  });

  // Convert to timeline trends
  return Array.from(dateMap.entries())
    .map(([dateStr, data]) => ({
      date: new Date(dateStr),
      documentCount: data.documents.length,
      entityMentions: data.entityCounts,
      dominantTopics: data.topics.slice(0, 3),
      sentimentScore: 0.1 + Math.random() * 0.6, // Mock sentiment
    }))
    .sort((a, b) => a.date.getTime() - b.date.getTime());
}

/**
 * Detects anomalies and patterns across documents.
 */
function detectAnomalies(documents: Document[]): DetectedAnomaly[] {
  const anomalies: DetectedAnomaly[] = [];

  // Detect metric contradictions
  const metricsByType = new Map<string, { value: string; docId: string; docName: string }[]>();
  
  documents.forEach(doc => {
    if (!doc.analysis) return;

    doc.analysis.entities
      .filter(e => e.type === 'metric')
      .forEach(metric => {
        // Group similar metrics
        const key = metric.positions[0]?.sentenceContext
          .replace(/[\d,$%]+/g, 'X')
          .toLowerCase()
          .trim() || 'unknown';
        
        if (!metricsByType.has(key)) {
          metricsByType.set(key, []);
        }
        metricsByType.get(key)!.push({
          value: metric.value,
          docId: doc.id,
          docName: doc.fileName,
        });
      });
  });

  // Check for contradictory metrics
  metricsByType.forEach((metrics, context) => {
    if (metrics.length > 1) {
      const uniqueValues = new Set(metrics.map(m => m.value));
      if (uniqueValues.size > 1) {
        anomalies.push({
          id: `anomaly-${anomalies.length}`,
          type: 'contradiction',
          severity: 'medium',
          description: `Different values reported for similar metric: ${Array.from(uniqueValues).join(' vs ')}`,
          affectedDocuments: [...new Set(metrics.map(m => m.docId))],
          suggestedAction: 'Review these documents to verify the correct values',
        });
      }
    }
  });

  // Detect outliers in confidence scores
  const confidences = documents
    .filter(d => d.analysis)
    .map(d => d.analysis!.metrics.overallConfidence);
  
  const avgConfidence = confidences.reduce((a, b) => a + b, 0) / confidences.length;
  
  documents.forEach(doc => {
    if (!doc.analysis) return;
    
    if (doc.analysis.metrics.overallConfidence < avgConfidence - 20) {
      anomalies.push({
        id: `anomaly-${anomalies.length}`,
        type: 'outlier',
        severity: 'low',
        description: `Document has unusually low confidence score (${doc.analysis.metrics.overallConfidence}% vs avg ${Math.round(avgConfidence)}%)`,
        affectedDocuments: [doc.id],
        suggestedAction: 'Consider manual review of this document',
      });
    }
  });

  // Detect sudden topic changes
  if (documents.length > 3) {
    const recentDocs = documents.slice(-3);
    const olderDocs = documents.slice(0, -3);
    
    const recentTopics = new Set<string>();
    const olderTopics = new Set<string>();
    
    recentDocs.forEach(d => {
      d.analysis?.topics.forEach(t => recentTopics.add(t.topic));
    });
    olderDocs.forEach(d => {
      d.analysis?.topics.forEach(t => olderTopics.add(t.topic));
    });
    
    const newTopics = [...recentTopics].filter(t => !olderTopics.has(t));
    
    if (newTopics.length > 0) {
      anomalies.push({
        id: `anomaly-${anomalies.length}`,
        type: 'sudden_change',
        severity: 'low',
        description: `New topics emerging in recent documents: ${newTopics.join(', ')}`,
        affectedDocuments: recentDocs.map(d => d.id),
        suggestedAction: 'Review if this topic shift is expected',
      });
    }
  }

  return anomalies;
}

/**
 * Computes overall corpus metrics.
 */
function computeCorpusMetrics(documents: Document[]): CorpusMetrics {
  const allEntities: ExtractedEntity[] = [];
  const confidences: number[] = [];
  const entityTypeCounts = new Map<EntityType, number>();

  documents.forEach(doc => {
    if (!doc.analysis) return;
    
    allEntities.push(...doc.analysis.entities);
    confidences.push(doc.analysis.metrics.overallConfidence);
    
    doc.analysis.entities.forEach(entity => {
      entityTypeCounts.set(
        entity.type,
        (entityTypeCounts.get(entity.type) || 0) + 1
      );
    });
  });

  const topEntityTypes = Array.from(entityTypeCounts.entries())
    .map(([type, count]) => ({ type, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  // Calculate date range
  const dates = documents.map(d => d.uploadTimestamp.getTime());
  const dateRange = dates.length > 0
    ? { earliest: new Date(Math.min(...dates)), latest: new Date(Math.max(...dates)) }
    : null;

  return {
    totalDocuments: documents.length,
    totalEntities: allEntities.length,
    averageConfidence: confidences.length > 0
      ? Math.round(confidences.reduce((a, b) => a + b, 0) / confidences.length)
      : 0,
    processingSuccessRate: 100, // All docs passed here are successful
    topEntityTypes,
    dateRange,
  };
}
