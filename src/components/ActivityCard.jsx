export default function ActivityCard({ a }) {
  return (
    <div className="activity">
      <div style={{ fontWeight: 900 }}>{a.name}</div>
      <div className="muted">
        {a.indoor ? "Indoor" : "Outdoor"} • {a.type} • {a.price} • ~{a.durationMin} min
        {a.family ? " • Famille" : ""}
      </div>
    </div>
  );
}
