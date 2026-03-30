export default function FiltersPanel({ filters, setFilters }) {
  return (
    <div className="card">
      <h3 style={{ marginTop: 0, fontSize: 18, fontWeight: 800, color: "var(--text)", marginBottom: 12 }}>🔍 Filtres</h3>

      <div className="row">
        <label className="row" style={{ gap: 8 }}>
          <input
            type="checkbox"
            checked={filters.family}
            onChange={(e) => setFilters((p) => ({ ...p, family: e.target.checked }))}
          />
          Famille
        </label>

        <select
          className="select"
          value={filters.budget}
          onChange={(e) => setFilters((p) => ({ ...p, budget: e.target.value }))}
        >
          <option value="">Budget (tous)</option>
          <option value="€">€</option>
          <option value="€€">€€</option>
          <option value="€€€">€€€</option>
        </select>

        <select
          className="select"
          value={filters.indoorPref}
          onChange={(e) => setFilters((p) => ({ ...p, indoorPref: e.target.value }))}
        >
          <option value="">Indoor/Outdoor (auto)</option>
          <option value="indoor">Indoor</option>
          <option value="outdoor">Outdoor</option>
        </select>

        <select
          className="select"
          value={filters.timeMin}
          onChange={(e) =>
            setFilters((p) => ({ ...p, timeMin: e.target.value ? Number(e.target.value) : 0 }))
          }
        >
          <option value={0}>Temps dispo (illimité)</option>
          <option value={45}>≤ 45 min</option>
          <option value={60}>≤ 1h</option>
          <option value={90}>≤ 1h30</option>
          <option value={120}>≤ 2h</option>
        </select>
      </div>
    </div>
  );
}
