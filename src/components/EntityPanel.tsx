/**
 * Entity Panel Component
 * Displays extracted entities with filtering and selection
 */

import { Document, ExtractedEntity, ENTITY_COLORS, EntityType } from '../types';
import { Tag, Filter } from 'lucide-react';
import { useState } from 'react';
import './EntityPanel.css';

interface EntityPanelProps {
  document: Document;
  selectedEntityId: string | null;
  onEntitySelect: (entityId: string) => void;
}

export default function EntityPanel({
  document,
  selectedEntityId,
  onEntitySelect,
}: EntityPanelProps) {
  const [filterType, setFilterType] = useState<EntityType | 'all'>('all');
  const [sortBy, setSortBy] = useState<'type' | 'confidence' | 'frequency'>('type');

  if (!document.entities || document.entities.length === 0) {
    return (
      <div className="entity-panel-empty">
        <Tag size={32} className="empty-icon" />
        <p className="text-secondary">No entities extracted</p>
      </div>
    );
  }

  const filteredEntities = filterType === 'all'
    ? document.entities
    : document.entities.filter(e => e.type === filterType);

  const sortedEntities = [...filteredEntities].sort((a, b) => {
    switch (sortBy) {
      case 'confidence':
        return b.confidence - a.confidence;
      case 'frequency':
        return b.occurrences.length - a.occurrences.length;
      case 'type':
      default:
        return a.type.localeCompare(b.type);
    }
  });

  const entityTypes = Array.from(new Set(document.entities.map(e => e.type)));
  const entityCounts = entityTypes.reduce((acc, type) => {
    acc[type] = document.entities!.filter(e => e.type === type).length;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="entity-panel">
      <div className="entity-panel-header">
        <h3>
          <Tag size={18} style={{ verticalAlign: 'middle', marginRight: '8px' }} />
          Entities ({document.entities.length})
        </h3>
      </div>

      <div className="entity-panel-controls">
        <div className="control-group">
          <label>
            <Filter size={14} />
            Filter by Type
          </label>
          <select value={filterType} onChange={(e) => setFilterType(e.target.value as EntityType | 'all')}>
            <option value="all">All Types ({document.entities.length})</option>
            {entityTypes.map(type => (
              <option key={type} value={type}>
                {type} ({entityCounts[type]})
              </option>
            ))}
          </select>
        </div>

        <div className="control-group">
          <label>Sort by</label>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)}>
            <option value="type">Type</option>
            <option value="confidence">Confidence</option>
            <option value="frequency">Frequency</option>
          </select>
        </div>
      </div>

      <div className="entity-list">
        {sortedEntities.map((entity) => (
          <div
            key={entity.id}
            className={`entity-item ${selectedEntityId === entity.id ? 'selected' : ''}`}
            onClick={() => onEntitySelect(entity.id)}
          >
            <div className="entity-item-header">
              <div
                className="entity-type-indicator"
                style={{ background: ENTITY_COLORS[entity.type] }}
              />
              <span className="entity-type-label">{entity.type}</span>
              <span className="entity-frequency text-tertiary">
                ×{entity.occurrences.length}
              </span>
            </div>

            <div className="entity-text">{entity.text}</div>

            <div className="entity-meta">
              <div className="entity-confidence">
                <div
                  className="confidence-bar"
                  style={{ width: `${entity.confidence}%` }}
                />
              </div>
              <span className="confidence-label text-tertiary">
                {entity.confidence}% confidence
              </span>
            </div>

            {entity.normalizedValue && entity.normalizedValue !== entity.text && (
              <div className="entity-normalized text-tertiary">
                Normalized: {entity.normalizedValue}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="entity-panel-stats">
        <div className="stat-item">
          <strong>{document.entities.length}</strong>
          <span className="text-secondary">Total Entities</span>
        </div>
        <div className="stat-item">
          <strong>{entityTypes.length}</strong>
          <span className="text-secondary">Types</span>
        </div>
        <div className="stat-item">
          <strong>
            {Math.round(
              document.entities.reduce((sum, e) => sum + e.confidence, 0) / document.entities.length
            )}%
          </strong>
          <span className="text-secondary">Avg Confidence</span>
        </div>
      </div>
    </div>
  );
}
