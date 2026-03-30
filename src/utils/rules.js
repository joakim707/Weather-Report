export function weatherKindFromCode(code) {
  if (code === 0) return "sun";
  if (code >= 1 && code <= 3) return "cloud";
  if (code === 45 || code === 48) return "fog";
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return "rain";
  if (code >= 71 && code <= 77) return "snow";
  if (code >= 95) return "storm";
  return "unknown";
}

export function labelForKind(kind) {
  switch (kind) {
    case "sun": return "Soleil";
    case "cloud": return "Nuageux";
    case "rain": return "Pluie";
    case "snow": return "Neige";
    case "storm": return "Orage";
    case "fog": return "Brouillard";
    default: return "Météo";
  }
}

export function iconForKind(kind) {
  switch (kind) {
    case "sun": return "☀️";
    case "cloud": return "☁️";
    case "rain": return "🌧️";
    case "snow": return "❄️";
    case "storm": return "⛈️";
    case "fog": return "🌫️";
    default: return "🌡️";
  }
}

export function suggestActivities({ kind, filters, list }) {
  const { family, budget, timeMin, indoorPref } = filters;

  return list
    .filter((a) => {
      // météo “force” indoor si mauvais temps
      if (kind === "rain" || kind === "storm" || kind === "snow") {
        if (!a.indoor) return false;
      }

      // préférences utilisateur
      if (indoorPref === "indoor" && !a.indoor) return false;
      if (indoorPref === "outdoor" && a.indoor) return false;

      // filtres
      if (family && !a.family) return false;
      if (budget && a.price.length > budget.length) return false; // € < €€ < €€€
      if (timeMin && a.durationMin > timeMin) return false;

      return true;
    })
    .slice(0, 8);
}
