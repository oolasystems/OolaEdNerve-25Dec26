import { useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Minus, Plus } from "lucide-react";

import { findAreaByPath, findItemByPath } from "../../config/navigation/resolve";
import { toRbacSubject, canAccess } from "../lib/rbac";
import { useAuth } from "../../contexts/AuthContext";
import type { NavigationAreaConfig } from "../../config/navigation/navigation.types";

interface ContextualSidebarProps {
  navigation: NavigationAreaConfig[];
}

/**
 * Unified hierarchical navigation. It deliberately reuses the existing
 * navigation configuration, route metadata, icons and RBAC rules.
 */
const ContextualSidebar = ({ navigation }: ContextualSidebarProps) => {
  const { user } = useAuth();
  const subject = toRbacSubject(user);
  const location = useLocation();
  const resolved = findItemByPath(location.pathname, navigation);
  const activeArea = findAreaByPath(location.pathname, navigation) ?? resolved?.area;
  const activeItemId = resolved?.item.id;

  const visibleAreas = useMemo(
    () => navigation
      .filter((area) => canAccess(subject, area.accountTypes, area.permissions))
      .map((area) => ({
        ...area,
        sections: area.sections
          .map((section) => ({
            ...section,
            items: section.items.filter((item) =>
              canAccess(subject, item.accountTypes, item.permissions)
            ),
          }))
          .filter((section) => section.items.length > 0),
      }))
      .filter((area) => area.sections.length > 0),
    [navigation, subject],
  );

  const [expandedAreas, setExpandedAreas] = useState<Record<string, boolean>>({});
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});



  return (
    <aside className="contextual-sidebar" aria-label="Application sidebar">
      <nav className="contextual-sidebar-navigation" aria-label="Application navigation">
        {visibleAreas.map((area) => {
          const AreaIcon = area.icon;
          const isActiveArea = activeArea?.id === area.id;
          const isOverview = area.id === "overview";
          const isAreaExpanded = expandedAreas[area.id] ?? isActiveArea;
          const areaLabel = area.label;

          return (
            <section className={`sidebar-module ${isActiveArea ? "active-module" : ""}`} key={area.id}>
              {isOverview ? (
                <Link
                  to={area.route}
                  className={`sidebar-module-link ${isActiveArea ? "active" : ""}`}
                  title={areaLabel}
                  aria-current={isActiveArea ? "page" : undefined}
                >
                  <AreaIcon size={20} strokeWidth={1.9} aria-hidden="true" />
                  <span>{areaLabel}</span>
                </Link>
              ) : (
                <button
                  type="button"
                  className={`sidebar-module-toggle ${isActiveArea ? "active" : ""}`}
                  aria-expanded={isAreaExpanded}
                  aria-controls={`sidebar-module-${area.id}`}
                  onClick={() => setExpandedAreas((current) => ({
                    ...current,
                    [area.id]: !isAreaExpanded,
                  }))}
                >
                  <AreaIcon size={20} strokeWidth={1.9} aria-hidden="true" />
                  <span className="sidebar-module-label">{areaLabel}</span>
                  <span className="sidebar-expand-indicator" aria-hidden="true">
                    {isAreaExpanded ? <Minus size={17} /> : <Plus size={17} />}
                  </span>
                </button>
              )}

              {!isOverview && isAreaExpanded && (
                <div className="sidebar-module-content" id={`sidebar-module-${area.id}`}>
                  {area.sections.map((section) => {
                    const sectionKey = `${area.id}:${section.id}`;
                    const hasActiveItem = section.items.some((item) => item.id === activeItemId);
                    const isSectionExpanded = expandedSections[sectionKey] ?? hasActiveItem;

                    return (
                      <section className="sidebar-section" key={section.id}>
                        <button
                          type="button"
                          className="sidebar-section-toggle"
                          aria-expanded={isSectionExpanded}
                          aria-controls={`sidebar-section-${area.id}-${section.id}`}
                          onClick={() => setExpandedSections((current) => ({
                            ...current,
                            [sectionKey]: !isSectionExpanded,
                          }))}
                        >
                          <span className="sidebar-section-title">{section.title}</span>
                          <span className="sidebar-section-indicator" aria-hidden="true">
                            {isSectionExpanded ? <Minus size={14} /> : <Plus size={14} />}
                          </span>
                        </button>

                        {isSectionExpanded && (
                          <div
                            className="sidebar-section-items"
                            id={`sidebar-section-${area.id}-${section.id}`}
                          >
                            {section.items.map((item) => {
                              const ItemIcon = item.icon;
                              const isActive = activeItemId === item.id;
                              return (
                                <Link
                                  key={item.id}
                                  to={item.route}
                                  className={`sidebar-nav-item ${isActive ? "active" : ""}`}
                                  title={item.description || item.label}
                                  aria-label={`${item.label}: ${item.description}`}
                                  aria-current={isActive ? "page" : undefined}
                                >
                                  <ItemIcon size={16} strokeWidth={1.8} aria-hidden="true" />
                                  <span>{item.label}</span>
                                </Link>
                              );
                            })}
                          </div>
                        )}
                      </section>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </nav>
    </aside>
  );
};

export default ContextualSidebar;
