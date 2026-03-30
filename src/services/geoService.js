export async function geocodeCity(name) {
  const url =
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=5&language=fr&format=json`;

  const res = await fetch(url);
  if (!res.ok) throw new Error("Erreur géocoding");
  const data = await res.json();

  const first = data?.results?.[0];
  if (!first) return null;

  return {
    name: first.name,
    country: first.country,
    admin1: first.admin1,
    latitude: first.latitude,
    longitude: first.longitude,
    timezone: first.timezone,
  };
}
