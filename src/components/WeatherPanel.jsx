import { labelForKind, iconForKind, weatherKindFromCode } from "../utils/rules";

function formatDayLabel(dateStr) {
  // dateStr = "2026-01-08"
  const d = new Date(dateStr);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const date = new Date(d);
  date.setHours(0, 0, 0, 0);
  
  if (date.getTime() === today.getTime()) {
    return "Aujourd'hui";
  }
  if (date.getTime() === today.getTime() + 86400000) {
    return "Demain";
  }
  return d.toLocaleDateString("fr-FR", { weekday: "short", day: "2-digit", month: "2-digit" });
}

export default function WeatherPanel({
  place,
  daily,
  kind,
  selectedDayIndex = 0,
  onSelectDay,
}) {
  if (!place || !daily) {
    return (
      <div className="card" style={{ 
        textAlign: "center", 
        padding: "40px 20px",
        background: "rgba(102, 126, 234, 0.03)",
        border: "1px dashed var(--border)"
      }}>
        <div className="muted" style={{ fontSize: 14 }}>
          🔍 Cherche une ville pour afficher la météo réelle.
        </div>
      </div>
    );
  }

  const nameLine = [place.name, place.admin1, place.country].filter(Boolean).join(", ");

  const dates = daily.time || [];
  const tmax = daily.temperature_2m_max || [];
  const tmin = daily.temperature_2m_min || [];
  const rain = daily.precipitation_probability_max || [];

  return (
    <div className="card">
      <div className="muted" style={{ marginBottom: 8, textTransform: "uppercase", fontSize: 11, letterSpacing: "0.5px", fontWeight: 600 }}>Jour sélectionné</div>
      <div style={{ fontSize: 24, fontWeight: 800, marginBottom: 12, color: "var(--text)" }}>{nameLine}</div>

      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: 40, lineHeight: 1 }}>{iconForKind(kind)}</span>
          <div style={{ fontSize: 32, fontWeight: 900, color: "var(--text)" }}>{labelForKind(kind)}</div>
        </div>
        <div className="badge" style={{ fontSize: 13, padding: "8px 14px" }}>
          🌡️ {Math.round(tmin[selectedDayIndex] ?? 0)}° → {Math.round(tmax[selectedDayIndex] ?? 0)}°
        </div>
        {rain[selectedDayIndex] > 0 && (
          <div className="badge" style={{ fontSize: 13, padding: "8px 14px", background: "rgba(102, 126, 234, 0.15)" }}>
            🌧️ {rain[selectedDayIndex] ?? 0}% pluie
          </div>
        )}
      </div>

      <hr style={{ opacity: 0.1, margin: "16px 0" }} />

      <div className="muted" style={{ margin: "12px 0", fontSize: 12, fontWeight: 500 }}>
        📅 Prévisions (7 jours) — clique pour changer le jour
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10 }}>
        {dates.slice(0, 7).map((d, idx) => {
          const active = idx === selectedDayIndex;
          // Déterminer le type de météo pour l'icône
          const code = daily?.weathercode?.[idx];
          const dayKind = weatherKindFromCode(typeof code === "number" ? code : -1);
          return (
            <button
              key={d}
              onClick={() => onSelectDay?.(idx)}
              className="card"
              style={{
                textAlign: "left",
                cursor: "pointer",
                border: active ? "2px solid var(--primary)" : "2px solid var(--border)",
                background: active 
                  ? "linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%)" 
                  : "white",
                transition: "all 0.2s ease",
                padding: "14px",
              }}
              onMouseEnter={(e) => {
                if (!active) {
                  e.currentTarget.style.background = "rgba(102, 126, 234, 0.05)";
                  e.currentTarget.style.borderColor = "var(--primary)";
                }
              }}
              onMouseLeave={(e) => {
                if (!active) {
                  e.currentTarget.style.background = "white";
                  e.currentTarget.style.borderColor = "var(--border)";
                }
              }}
              title="Choisir ce jour"
            >
              <div className="muted" style={{ fontSize: 12 }}>{formatDayLabel(d)}</div>
              <div style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 4 }}>
                <span style={{ fontSize: 18 }}>{iconForKind(dayKind)}</span>
                <div style={{ fontWeight: 900, fontSize: 16 }}>
                  {Math.round(tmin[idx] ?? 0)}° / {Math.round(tmax[idx] ?? 0)}°
                </div>
              </div>
              {rain[idx] > 0 && (
                <div className="muted" style={{ fontSize: 11, marginTop: 2 }}>
                  🌧️ {rain[idx] ?? 0}%
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
