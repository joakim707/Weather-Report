import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import { distanceKm } from "../utils/distance";
import { useFavorites } from "../hooks/useFavorites";

export default function MapView({ userPos, places }) {
  const { toggleFavorite, isFavorite } = useFavorites();
  
  if (!userPos) return null;

  return (
    <div className="card">
      <h3 style={{ marginTop: 0, fontSize: 18, fontWeight: 800, color: "var(--text)", marginBottom: 12 }}>🗺️ Carte</h3>

      <MapContainer
        center={[userPos.lat, userPos.lon]}
        zoom={14}
        style={{ height: 420, width: "100%", borderRadius: 16, boxShadow: "var(--shadow)" }}
      >
        <TileLayer
          attribution='&copy; OpenStreetMap'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {places.map((p) => {
          const dist = distanceKm(userPos.lat, userPos.lon, p.lat, p.lon);
          return (
            <Marker key={p.id} position={[p.lat, p.lon]}>
              <Popup>
                <div style={{ minWidth: 200 }}>
                  <b style={{ fontSize: 14, display: "block", marginBottom: 6 }}>{p.name}</b>
                  <div style={{ fontSize: 12, opacity: 0.8, marginBottom: 4 }}>
                    {(() => {
                      const icons = {
                        cinema: "🎬", park: "🌳", pool: "🏊", restaurant: "🍽️", cafe: "☕",
                        museum: "🏛️", library: "📚", gym: "💪", theatre: "🎭", bar: "🍺",
                        pharmacy: "💊", hospital: "🏥", beach: "🏖️", shopping: "🛍️"
                      };
                      return `${icons[p.theme] || "📍"} ${p.theme} • ${dist.toFixed(1)} km`;
                    })()}
                  </div>
                  {p.address && (
                    <div style={{ fontSize: 11, opacity: 0.7, marginBottom: 4 }}>
                      📍 {p.address}
                    </div>
                  )}
                  {p.openingHours && (
                    <div style={{ fontSize: 11, opacity: 0.7, marginBottom: 4 }}>
                      🕐 {p.openingHours}
                    </div>
                  )}
                  <div style={{ display: "flex", gap: 6, marginTop: 8, alignItems: "center" }}>
                    <button
                      onClick={() => toggleFavorite(p)}
                      style={{ 
                        fontSize: 16, 
                        background: "none", 
                        border: "none", 
                        cursor: "pointer",
                        padding: 0
                      }}
                      title={isFavorite(p.id) ? "Retirer des favoris" : "Ajouter aux favoris"}
                    >
                      {isFavorite(p.id) ? "❤️" : "🤍"}
                    </button>
                    {p.website && (
                      <a
                        href={p.website}
                        target="_blank"
                        rel="noreferrer"
                        style={{ fontSize: 11, color: "#0066cc" }}
                      >
                        Site web
                      </a>
                    )}
                    <a
                      href={`https://www.google.com/maps?q=${p.lat},${p.lon}`}
                      target="_blank"
                      rel="noreferrer"
                      style={{ fontSize: 11, color: "#0066cc" }}
                    >
                      Google Maps
                    </a>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
