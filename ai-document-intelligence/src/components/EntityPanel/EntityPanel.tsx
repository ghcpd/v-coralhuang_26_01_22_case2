/**
 * ============================================================================
 * Entity Panel
 * ============================================================================
 * 
 * Side panel displaying all extracted entities from the selected document.
 * Provides entity filtering, grouping by type, and click-to-navigate functionality.
 * 
 * Features:
 * - Grouped by entity type with color coding
 * - Frequency indicators
 * - Click to scroll to entity in document
 * - Filter by entity type
 */

import React, { useState, useMemo } from 'react';
import { Users, Building2, Calendar, TrendingUp, MapPin, Lightbulb, Filter, ChevronDown, ChevronRight } from 'lucide-react';
import { useDocumentIntelligence } from '../../context/DocumentIntelligenceContext';
import { getEntityColor, getConfidenceLevel } from '../../utils/helpers';
import type { ExtractedEntity, EntityType } from '../../types';
import './EntityPanel.css';

const ENTITY_ICONS: Record<EntityType, React.ReactNode> = {
  person: <Users size={14} />,
  organization: <Building2 size={14} />,
  date: <Calendar size={14} />,
  metric: <TrendingUp size={14} />,
  location: <MapPin size={14} />,
  concept: <Lightbulb size={14} />,
};

const ENTITY_LABELS: Record<EntityType, string> = {
  person: 'People',
  organization: 'Organizations',
  date: 'Dates',
  metric: 'Metrics & KPIs',
  location: 'Locations',
  concept: 'Concepts',
};

export const EntityPanel: React.FC = () => {
  const { selectedDocument, state, updateUIState } = useDocumentIntelligence();
  const [expandedTypes, setExpandedTypes] = useState<Set<EntityType>>(
    new Set(['person', 'organization', 'metric'])
  );
  const [typeFilter, setTypeFilter] = useState<EntityType | 'all'>('all');

  // Group entities by type
  const groupedEntities = useMemo(() => {
    if (!selectedDocument?.analysis) return {};

    const groups: Partial<Record<EntityType, ExtractedEntity[]>> = {};
    
    selectedDocument.analysis.entities.forEach(entity => {
      if (!groups[entity.type]) {
        groups[entity.type] = [];
      }
      groups[entity.type]!.push(entity);
    });

    // Sort each group by frequency
    Object.values(groups).forEach(group => {
      group?.sort((a, b) => b.metadata.frequency - a.metadata.frequency);
    });

    return groups;
  }, [selectedDocument?.analysis]);

  // Filter entities if filter is active
  const filteredGroups = useMemo(() => {
    if (typeFilter === 'all') return groupedEntities;
    return { [typeFilter]: groupedEntities[typeFilter] };
  }, [groupedEntities, typeFilter]);

  const toggleType = (type: EntityType) => {
    const newExpanded = new Set(expandedTypes);
    if (newExpanded.has(type)) {
      newExpanded.delete(type);
    } else {
      newExpanded.add(type);
    }
    setExpandedTypes(newExpanded);
  };

  const handleEntityClick = (entityId: string) => {
    updateUIState({ selectedEntityId: entityId });
    
    // Scroll to entity in document viewer
    const element = document.querySelector(`[data-entity-id="${entityId}"]`);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      element.classList.add('highlight-pulse');
      setTimeout(() => element.classList.remove('highlight-pulse'), 2000);
    }
  };

  if (!selectedDocument) {
    return (
      <div className="entity-panel empty">
        <p className="empty-message">Select a document to view entities</p>
      </div>
    );
  }

  if (selectedDocument.processingState.status !== 'completed') {
    return (
      <div className="entity-panel empty">
        <p className="empty-message">Entities will appear after processing</p>
      </div>
    );
  }

  const totalEntities = selectedDocument.analysis?.entities.length || 0;

  return (
    <div className="entity-panel">
      {/* Header */}
      <div className="entity-panel-header">
        <h3>Extracted Entities</h3>
        <span className="entity-count">{totalEntities}</span>
      </div>

      {/* Filter */}
      <div className="entity-filter">
        <Filter size={14} />
        <select 
          value={typeFilter} 
          onChange={(e) => setTypeFilter(e.target.value as EntityType | 'all')}
          className="filter-select"
        >
          <option value="all">All Types</option>
          {Object.entries(ENTITY_LABELS).map(([type, label]) => (
            <option key={type} value={type}>{label}</option>
          ))}
        </select>
      </div>

      {/* Entity Groups */}
      <div className="entity-groups">
        {totalEntities === 0 ? (
          <div className="no-entities">
            <p>No entities extracted</p>
          </div>
        ) : (
          Object.entries(filteredGroups).map(([type, entities]) => {
            if (!entities || entities.length === 0) return null;
            
            const entityType = type as EntityType;
            const isExpanded = expandedTypes.has(entityType);
            const colors = getEntityColor(entityType);

            return (
              <div key={type} className="entity-group">
                <button 
                  className="entity-group-header"
                  onClick={() => toggleType(entityType)}
                  style={{ 
                    backgroundColor: colors.bg,
                    borderColor: colors.border,
                  }}
                >
                  <div className="group-title" style={{ color: colors.text }}>
                    {ENTITY_ICONS[entityType]}
                    <span>{ENTITY_LABELS[entityType]}</span>
                  </div>
                  <div className="group-right">
                    <span className="group-count" style={{ color: colors.text }}>
                      {entities.length}
                    </span>
                    {isExpanded ? (
                      <ChevronDown size={14} style={{ color: colors.text }} />
                    ) : (
                      <ChevronRight size={14} style={{ color: colors.text }} />
                    )}
                  </div>
                </button>

                {isExpanded && (
                  <div className="entity-list">
                    {entities.map(entity => (
                      <EntityItem
                        key={entity.id}
                        entity={entity}
                        isSelected={entity.id === state.uiState.selectedEntityId}
                        onClick={() => handleEntityClick(entity.id)}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Entity Legend */}
      <div className="entity-legend">
        <p className="legend-title">Entity Colors</p>
        <div className="legend-items">
          {Object.entries(ENTITY_LABELS).map(([type, label]) => {
            const colors = getEntityColor(type);
            return (
              <div key={type} className="legend-item">
                <span 
                  className="legend-color"
                  style={{ backgroundColor: colors.border }}
                />
                <span className="legend-label">{label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/**
 * Individual entity item component.
 */
interface EntityItemProps {
  entity: ExtractedEntity;
  isSelected: boolean;
  onClick: () => void;
}

const EntityItem: React.FC<EntityItemProps> = ({ entity, isSelected, onClick }) => {
  const colors = getEntityColor(entity.type);
  const confidenceLevel = getConfidenceLevel(entity.confidence);

  return (
    <button
      className={`entity-item ${isSelected ? 'selected' : ''}`}
      onClick={onClick}
    >
      <div className="entity-item-main">
        <span className="entity-value">{entity.value}</span>
        <div className="entity-meta">
          <span className="entity-frequency">×{entity.metadata.frequency}</span>
          <span 
            className={`entity-confidence confidence-${confidenceLevel}`}
            title={`${entity.confidence}% confidence`}
          >
            {entity.confidence}%
          </span>
        </div>
      </div>
      {entity.positions[0]?.sentenceContext && (
        <p className="entity-context">
          "{entity.positions[0].sentenceContext.slice(0, 80)}..."
        </p>
      )}
    </button>
  );
};

export default EntityPanel;
