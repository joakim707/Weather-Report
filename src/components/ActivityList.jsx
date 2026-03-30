import { useFavorites } from "../hooks/useFavorites";

export default function ActivityList({
  items,
  kindLabel,
  userPos,
  themeFromActivityTitle,
  nearestPlaces,
  loadPlacesForTheme,
  loadingPlacesTheme,
}) {
  const { toggleFavorite, isFavorite } = useFavorites();
  return (
    <div className="card">
      <h2 style={{ marginTop: 0, fontSize: 22, fontWeight: 800, color: "var(--text)", marginBottom: 8 }}>💡 Suggestions</h2>
      <div className="muted" style={{ marginBottom: 16, fontSize: 13 }}>
        Adaptées à la météo : <b style={{ color: "var(--primary)" }}>{kindLabel}</b>
      </div>

      <div style={{ display: "grid", gap: 12 }}>
        {items.length === 0 ? (
          <div className="muted" style={{ 
            textAlign: "center", 
            padding: "40px 20px",
            background: "rgba(102, 126, 234, 0.03)",
            borderRadius: 12,
            border: "1px dashed var(--border)"
          }}>
            😔 Aucune activité suggérée pour cette météo et ces filtres.
          </div>
        ) : (
          items.map((a) => {
            const theme = themeFromActivityTitle?.(a.name || a.title);
            const showPlaces = Boolean(userPos && theme);
            const near = showPlaces ? nearestPlaces(theme, 3) : [];

            return (
              <div key={a.id || a.name || a.title} className="card" style={{ padding: "16px" }}>
                <div style={{ fontSize: 17, fontWeight: 800, marginBottom: 6, color: "var(--text)" }}>{a.name || a.title}</div>
                <div className="muted" style={{ fontSize: 13, lineHeight: 1.6 }}>
                  {a.indoor ? "🏠 Indoor" : "🌳 Outdoor"} • {a.type || a.category} • {a.price || a.budget} • ~{a.durationMin} min{" "}
                  {a.family ? "• 👨‍👩‍👧‍👦 Famille" : ""}
                </div>

              {/* Lieux réels liés */}
              {showPlaces && (
                <div style={{ marginTop: 14, paddingTop: 14, borderTop: "1px solid var(--border)" }}>
                  <div className="muted" style={{ marginBottom: 10, fontSize: 12, fontWeight: 600 }}>
                    📍 Lieux réels proches ({theme}) :
                  </div>

                  {/* si pas encore chargé */}
                  {near.length === 0 ? (
                    <button
                      className="btn"
                      onClick={() => loadPlacesForTheme(theme)}
                      disabled={loadingPlacesTheme?.[theme]}
                    >
                      {loadingPlacesTheme?.[theme] ? "Chargement..." : "Charger les lieux proches"}
                    </button>
                  ) : (
                    <div style={{ display: "grid", gap: 10 }}>
                      {near.map((p) => (
                        <div
                          key={p.id}
                          className="card"
                          style={{ 
                            display: "flex", 
                            justifyContent: "space-between", 
                            gap: 12,
                            alignItems: "flex-start",
                            padding: "14px",
                            background: "rgba(102, 126, 234, 0.02)"
                          }}
                        >
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 800, marginBottom: 4 }}>{p.name}</div>
                            <div className="muted" style={{ fontSize: 12, marginBottom: 2 }}>
                              📍 {p.distance.toFixed(1)} km
                            </div>
                            {p.address && (
                              <div className="muted" style={{ fontSize: 11 }}>
                                {p.address}
                              </div>
                            )}
                            {p.openingHours && (
                              <div className="muted" style={{ fontSize: 11, marginTop: 2 }}>
                                🕐 {p.openingHours}
                              </div>
                            )}
                          </div>

                          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                            <button
                              className="btn"
                              onClick={() => toggleFavorite(p)}
                              style={{ fontSize: 11, padding: "6px 10px" }}
                              title={isFavorite(p.id) ? "Retirer des favoris" : "Ajouter aux favoris"}
                            >
                              {isFavorite(p.id) ? "❤️" : "🤍"}
                            </button>
                            {p.website && (
                              <a
                                className="btn"
                                target="_blank"
                                rel="noreferrer"
                                href={p.website}
                                style={{ fontSize: 11, padding: "6px 10px" }}
                                title="Site web"
                              >
                                🌐
                              </a>
                            )}
                            <a
                              className="btn"
                              target="_blank"
                              rel="noreferrer"
                              href={`https://www.google.com/maps?q=${p.lat},${p.lon}`}
                              style={{ fontSize: 11, padding: "6px 10px" }}
                              title="Ouvrir dans Google Maps"
                            >
                              🗺️
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
          })
        )}
      </div>
    </div>
  );
}
