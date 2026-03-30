const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

function cacheKey(latitude, longitude) {
  return `weather:${latitude.toFixed(3)}:${longitude.toFixed(3)}`;
}

export async function fetchWeather7DaysCached({ latitude, longitude, timezone }) {
  const key = cacheKey(latitude, longitude);

  // 1) cache
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const cached = JSON.parse(raw);
      const age = Date.now() - cached.time;
      if (age < CACHE_TTL_MS) {
        return { ...cached.data, _cached: true, _cacheAgeMs: age };
      }
    }
  } catch {
    // ignore
  }

  // 2) API
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    timezone: timezone || "auto",
    daily: [
      "weathercode",
      "temperature_2m_max",
      "temperature_2m_min",
      "precipitation_probability_max",
    ].join(","),
    current_weather: "true",
  });

  const url = `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Erreur météo (API)");

  const data = await res.json();

  // 3) save cache
  try {
    localStorage.setItem(key, JSON.stringify({ time: Date.now(), data }));
  } catch {
    // ignore
  }

  return { ...data, _cached: false, _cacheAgeMs: 0 };
}
