import { useMemo, useState } from "react";
import "./styles.css";

import SearchBar from "./components/SearchBar";
import WeatherPanel from "./components/WeatherPanel";
import FiltersPanel from "./components/FiltersPanel";
import ActivityList from "./components/ActivityList";
import MapView from "./components/MapView";

import { geocodeCity } from "./services/geoService";
import { fetchWeather7DaysCached } from "./services/weatherService";
import { fetchPlacesAround } from "./services/placesService";

import { activities } from "./data/activities";
import { labelForKind, suggestActivities, weatherKindFromCode } from "./utils/rules";
import { distanceKm } from "./utils/distance";
import { useFavorites } from "./hooks/useFavorites";

const RADIUS_METERS = 10_000; // 10 km
const PLACES_LIMIT = 10;

const THEME_LABEL = {
  cinema: "Cinéma",
  park: "Parc",
  pool: "Piscine",
  restaurant: "Restaurant",
  cafe: "Café",
  museum: "Musée",
  library: "Bibliothèque",
  gym: "Salle de sport",
  theatre: "Théâtre",
  bar: "Bar",
  pharmacy: "Pharmacie",
  hospital: "Hôpital",
  beach: "Plage",
  shopping: "Shopping",
};

const THEME_ICON = {
  cinema: "🎬",
  park: "🌳",
  pool: "🏊",
  restaurant: "🍽️",
  cafe: "☕",
  museum: "🏛️",
  library: "📚",
  gym: "💪",
  theatre: "🎭",
  bar: "🍺",
  pharmacy: "💊",
  hospital: "🏥",
  beach: "🏖️",
  shopping: "🛍️",
};

// Associe certaines suggestions -> thème Overpass
function themeFromActivityTitle(title = "") {
  const t = title.toLowerCase();
  if (t.includes("cinéma") || t.includes("cinema")) return "cinema";
  if (t.includes("parc") || t.includes("jardin")) return "park";
  if (t.includes("piscine") || t.includes("pool")) return "pool";
  if (t.includes("restaurant") || t.includes("manger")) return "restaurant";
  if (t.includes("café") || t.includes("cafe") || t.includes("salon de thé")) return "cafe";
  if (t.includes("musée") || t.includes("museum")) return "museum";
  if (t.includes("bibliothèque") || t.includes("library")) return "library";
  if (t.includes("sport") || t.includes("gym") || t.includes("fitness")) return "gym";
  if (t.includes("théâtre") || t.includes("theatre")) return "theatre";
  if (t.includes("bar")) return "bar";
  if (t.includes("plage") || t.includes("beach")) return "beach";
  return null;
}

export default function App() {
  // --- favoris
  const { favorites, removeFavorite } = useFavorites();

  // --- météo (API centrale)
  const [city, setCity] = useState("");
  const [place, setPlace] = useState(null);
  const [daily, setDaily] = useState(null);

  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  const [kind, setKind] = useState("unknown");

  const [loadingWeather, setLoadingWeather] = useState(false);
  const [errorWeather, setErrorWeather] = useState("");

  const [isCached, setIsCached] = useState(false);
  const [cacheAgeMin, setCacheAgeMin] = useState(0);

  // --- filtres activités
  const [filters, setFilters] = useState({
    family: false,
    budget: "",
    timeMin: 0,
    indoorPref: "",
  });

  // --- géoloc + lieux (Overpass)
  const [userPos, setUserPos] = useState(null); // {lat, lon}
  const allThemes = ["cinema", "park", "pool", "restaurant", "cafe", "museum", "library", "gym", "theatre", "bar", "pharmacy", "hospital", "beach", "shopping"];
  
  const [placesByTheme, setPlacesByTheme] = useState(
    allThemes.reduce((acc, theme) => ({ ...acc, [theme]: [] }), {})
  );

  const [loadingPlacesTheme, setLoadingPlacesTheme] = useState(
    allThemes.reduce((acc, theme) => ({ ...acc, [theme]: false }), {})
  );

  const [errorPlacesTheme, setErrorPlacesTheme] = useState(
    allThemes.reduce((acc, theme) => ({ ...acc, [theme]: "" }), {})
  );

  // --- suggestions (base locale)
  const suggestions = useMemo(() => {
    return suggestActivities({ kind, filters, list: activities });
  }, [kind, filters]);

  // Trie des lieux par distance
  function nearestPlaces(theme, max = 3) {
    if (!userPos) return [];
    const list = placesByTheme[theme] || [];
    const sorted = [...list].sort((a, b) => {
      const da = distanceKm(userPos.lat, userPos.lon, a.lat, a.lon);
      const db = distanceKm(userPos.lat, userPos.lon, b.lat, b.lon);
      return da - db;
    });
    return sorted.slice(0, max).map((p) => ({
      ...p,
      distance: distanceKm(userPos.lat, userPos.lon, p.lat, p.lon),
    }));
  }

  function setKindFromDailyAndIndex(d, idx) {
    const code = d?.weathercode?.[idx];
    const k = weatherKindFromCode(typeof code === "number" ? code : -1);
    setKind(k);
  }

  async function loadWeatherFromCoords(coords) {
    const w = await fetchWeather7DaysCached({
      latitude: coords.latitude,
      longitude: coords.longitude,
      timezone: "auto",
    });

    setIsCached(Boolean(w._cached));
    setCacheAgeMin(Math.round(((w._cacheAgeMs || 0) / 60000)));

    const d = w?.daily;
    if (!d) throw new Error("Réponse météo invalide");

    setDaily(d);

    // Par défaut on se met sur Aujourd’hui
    setSelectedDayIndex(0);
    setKindFromDailyAndIndex(d, 0);
  }

  async function onSearchCity(e) {
    e.preventDefault();
    setErrorWeather("");
    setLoadingWeather(true);

    try {
      const p = await geocodeCity(city.trim());
      if (!p) {
        setPlace(null);
        setDaily(null);
        setKind("unknown");
        setSelectedDayIndex(0);
        setIsCached(false);
        setCacheAgeMin(0);
        setErrorWeather("Ville introuvable.");
        return;
      }

      setPlace(p);

      await loadWeatherFromCoords({
        latitude: p.latitude,
        longitude: p.longitude,
      });
    } catch (err) {
      setErrorWeather(err?.message || "Erreur météo inconnue");
    } finally {
      setLoadingWeather(false);
    }
  }

  async function loadPlacesForTheme(theme) {
    if (!userPos) return;

    // évite de relancer si déjà chargé
    if ((placesByTheme[theme] || []).length > 0) return;

    setErrorPlacesTheme((prev) => ({ ...prev, [theme]: "" }));
    setLoadingPlacesTheme((prev) => ({ ...prev, [theme]: true }));

    try {
      const list = await fetchPlacesAround({
        lat: userPos.lat,
        lon: userPos.lon,
        theme,
        radius: RADIUS_METERS,
        limit: PLACES_LIMIT,
      });

      setPlacesByTheme((prev) => ({ ...prev, [theme]: list }));
    } catch (err) {
      setPlacesByTheme((prev) => ({ ...prev, [theme]: [] }));
      setErrorPlacesTheme((prev) => ({
        ...prev,
        [theme]:
          err?.message ||
          "Le service de lieux est temporairement indisponible (API gratuite). Réessaie.",
      }));
    } finally {
      setLoadingPlacesTheme((prev) => ({ ...prev, [theme]: false }));
    }
  }

  function onUseMyLocation() {
    setErrorWeather("");

    if (!navigator.geolocation) {
      setErrorWeather("La géolocalisation n’est pas disponible sur ce navigateur.");
      return;
    }

    setLoadingWeather(true);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const lat = pos.coords.latitude;
          const lon = pos.coords.longitude;

          setUserPos({ lat, lon });

          // reset lieux (nouvelle position)
          setPlacesByTheme(allThemes.reduce((acc, theme) => ({ ...acc, [theme]: [] }), {}));
          setErrorPlacesTheme(allThemes.reduce((acc, theme) => ({ ...acc, [theme]: "" }), {}));

          // météo
          await loadWeatherFromCoords({ latitude: lat, longitude: lon });

          // affichage "Autour de moi"
          setPlace({
            name: "Autour de moi",
            admin1: "",
            country: "",
            latitude: lat,
            longitude: lon,
          });

          // Chargement auto du thème le plus logique selon météo du jour sélectionné (simple)
          // Pluie => cinéma / Soleil => parc / sinon cinéma
          const autoTheme = kind === "sun" ? "park" : "cinema";
          await loadPlacesForTheme(autoTheme);
        } catch (err) {
          setErrorWeather(err?.message || "Erreur géolocalisation/météo");
        } finally {
          setLoadingWeather(false);
        }
      },

      (err) => {
        setLoadingWeather(false);

        const msgByCode = {
          1: "Permission refusée : autorise la localisation dans le navigateur.",
          2: "Position indisponible : Windows ne fournit pas la localisation (souvent services désactivés).",
          3: "Timeout : la localisation met trop de temps. Réessaie.",
        };

        setErrorWeather(msgByCode[err.code] || `Erreur localisation: ${err.message}`);
      },

      { enableHighAccuracy: false, timeout: 20000, maximumAge: 60000 }
    );
  }

  function onSelectDay(idx) {
    setSelectedDayIndex(idx);
    setKindFromDailyAndIndex(daily, idx);
  }

  // Carte : on affiche tous les lieux chargés
  const mapPlaces = useMemo(() => {
    const all = allThemes.flatMap((theme) => placesByTheme[theme] || []);
    // éviter doublons id si jamais
    const uniq = new Map();
    all.forEach((p) => uniq.set(p.id, p));
    return Array.from(uniq.values());
  }, [placesByTheme]);

  return (
    <div className="container">
      <div className="header">
        <div>
          <div style={{ fontSize: 28, fontWeight: 900, letterSpacing: "-0.5px" }}>
            <span style={{ background: "linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
              Weather Report
            </span>
          </div>
          <div className="muted" style={{ marginTop: 4, fontSize: 12 }}>
            V1 — Météo réelle (Open-Meteo) + sorties + lieux réels (OSM/Overpass)
          </div>
        </div>

        <div className="badge" style={{ 
          background: isCached ? "rgba(237, 137, 54, 0.1)" : "rgba(72, 187, 120, 0.1)",
          color: isCached ? "var(--warning)" : "var(--success)",
          borderColor: isCached ? "rgba(237, 137, 54, 0.2)" : "rgba(72, 187, 120, 0.2)"
        }}>
          {isCached ? `💾 Cache (${cacheAgeMin} min)` : "⚡ API (live)"}
        </div>
      </div>

      <div className="row" style={{ justifyContent: "space-between" }}>
        <SearchBar
          value={city}
          onChange={setCity}
          onSubmit={onSearchCity}
          loading={loadingWeather}
        />

        <button className="btn primary" onClick={onUseMyLocation} disabled={loadingWeather}>
          📍 Autour de moi
        </button>
      </div>

      {errorWeather && (
        <div className="card" style={{ 
          borderColor: "var(--error)", 
          background: "rgba(245, 101, 101, 0.1)",
          color: "var(--error)",
          fontWeight: 500
        }}>
          ⚠️ {errorWeather}
        </div>
      )}

      <div className="grid">
        {/* Colonne gauche */}
        <div style={{ display: "grid", gap: 14 }}>
          <WeatherPanel
            place={place}
            daily={daily}
            kind={kind}
            selectedDayIndex={selectedDayIndex}
            onSelectDay={onSelectDay}
          />

          <FiltersPanel filters={filters} setFilters={setFilters} />

          <div className="card">
            <h3 style={{ marginTop: 0, fontSize: 18, fontWeight: 800, color: "var(--text)", marginBottom: 12 }}>📍 Lieux réels autour de moi</h3>

            {!userPos ? (
              <div className="muted">
                Clique sur <b>📍 Autour de moi</b> pour charger des lieux réels (rayon 10 km).
              </div>
            ) : (
              <>
                <div style={{ marginBottom: 12 }}>
                  <div className="muted" style={{ marginBottom: 8, fontSize: 12, fontWeight: 600 }}>
                    Catégories disponibles :
                  </div>
                  <div style={{ 
                    display: "grid", 
                    gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", 
                    gap: 8,
                    marginBottom: 12
                  }}>
                    {allThemes.map((t) => (
                      <button
                        key={t}
                        className="btn"
                        onClick={() => loadPlacesForTheme(t)}
                        disabled={loadingPlacesTheme[t]}
                        title={`Charger des ${THEME_LABEL[t].toLowerCase()} proches`}
                        style={{ 
                          fontSize: 13,
                          padding: "10px 12px",
                          display: "flex",
                          alignItems: "center",
                          gap: 6,
                          justifyContent: "center"
                        }}
                      >
                        <span>{THEME_ICON[t]}</span>
                        <span>{THEME_LABEL[t]}</span>
                      </button>
                    ))}
                  </div>
                  <span className="badge" style={{ fontSize: 11 }}>Rayon: 10 km • Limite: 10 par catégorie</span>
                </div>

                {/* petit état par thème */}
                <div className="muted" style={{ 
                  display: "grid", 
                  gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))", 
                  gap: 8,
                  padding: 12,
                  background: "rgba(102, 126, 234, 0.03)",
                  borderRadius: 12,
                  marginBottom: 8
                }}>
                  {allThemes.map((t) => {
                    const nb = (placesByTheme[t] || []).length;
                    return (
                      <div key={t} style={{ fontSize: 12 }}>
                        <span>{THEME_ICON[t]}</span> <b>{THEME_LABEL[t]}</b>: {loadingPlacesTheme[t] ? "..." : nb}
                      </div>
                    );
                  })}
                </div>

                {/* erreurs (si présent) */}
                {allThemes.some((t) => errorPlacesTheme[t]) && (
                  <div className="muted" style={{ 
                    color: "var(--error)", 
                    marginTop: 12,
                    padding: 12,
                    background: "rgba(245, 101, 101, 0.05)",
                    borderRadius: 12,
                    border: "1px solid rgba(245, 101, 101, 0.2)"
                  }}>
                    {allThemes
                      .filter((t) => errorPlacesTheme[t])
                      .map((t) => (
                        <div key={t} style={{ marginBottom: 4 }}>
                          <b>{THEME_ICON[t]} {THEME_LABEL[t]}:</b> {errorPlacesTheme[t]}
                        </div>
                      ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Colonne droite */}
        <div style={{ display: "grid", gap: 14 }}>
          <ActivityList
            items={suggestions}
            kindLabel={labelForKind(kind)}
            userPos={userPos}
            // pour lier suggestions -> lieux
            themeFromActivityTitle={themeFromActivityTitle}
            nearestPlaces={nearestPlaces}
            loadPlacesForTheme={loadPlacesForTheme}
            loadingPlacesTheme={loadingPlacesTheme}
          />

          {userPos && <MapView userPos={userPos} places={mapPlaces} />}

          {/* Panneau Favoris */}
          {favorites.length > 0 && (
            <div className="card">
              <h3 style={{ marginTop: 0, fontSize: 18, fontWeight: 800, color: "var(--text)", marginBottom: 12 }}>⭐ Favoris ({favorites.length})</h3>
              <div style={{ display: "grid", gap: 8 }}>
                {favorites.map((p) => (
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
                      <div className="muted" style={{ fontSize: 12 }}>
                        {THEME_ICON[p.theme] || "📍"} {THEME_LABEL[p.theme] || p.theme}
                      </div>
                      {p.address && (
                        <div className="muted" style={{ fontSize: 11, marginTop: 2 }}>
                          📍 {p.address}
                        </div>
                      )}
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                      <button
                        className="btn"
                        onClick={() => removeFavorite(p.id)}
                        style={{ fontSize: 11, padding: "6px 10px" }}
                        title="Retirer des favoris"
                      >
                        ❌
                      </button>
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
            </div>
          )}
        </div>
      </div>

      <div className="muted">
        V2 possible : tri par distance + plan de sortie.
      </div>
    </div>
  );
}
