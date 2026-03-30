export default function SearchBar({ value, onChange, onSubmit, loading }) {
  return (
    <form onSubmit={onSubmit} className="row" style={{ flex: 1 }}>
      <input
        className="input"
        placeholder="🔍 Ville… (ex: Paris)"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{ flex: 1 }}
      />
      <button className="btn primary" disabled={loading || !value.trim()}>
        {loading ? "⏳ Recherche…" : "🔎 Rechercher"}
      </button>
    </form>
  );
}
