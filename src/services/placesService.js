const OVERPASS_URL = "https://overpass-api.de/api/interpreter";

const THEME_TO_TAG = {
  cinema: { key: "amenity", value: "cinema" },
  park: { key: "leisure", value: "park" },
  pool: { key: "leisure", value: "swimming_pool" },
  restaurant: { key: "amenity", value: "restaurant" },
  cafe: { key: "amenity", value: "cafe" },
  museum: { key: "tourism", value: "museum" },
  library: { key: "amenity", value: "library" },
  gym: { key: "leisure", value: "fitness_centre" },
  theatre: { key: "amenity", value: "theatre" },
  bar: { key: "amenity", value: "bar" },
  pharmacy: { key: "amenity", value: "pharmacy" },
  hospital: { key: "amenity", value: "hospital" },
  beach: { key: "natural", value: "beach" },
  shopping: { key: "shop", value: "supermarket" }, // Magasins/supermarchés
};

// Retry logic pour gérer les erreurs temporaires
async function fetchWithRetry(url, options, maxRetries = 2) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      const res = await fetch(url, options);
      if (res.ok) return res;
      if (i === maxRetries - 1) throw new Error("Erreur Overpass (service occupé). Réessaie.");
      await new Promise((resolve) => setTimeout(resolve, 1000 * (i + 1))); // Délai progressif
    } catch (err) {
      if (i === maxRetries - 1) throw err;
      await new Promise((resolve) => setTimeout(resolve, 1000 * (i + 1)));
    }
  }
}

// Récupère le centre d'un way ou relation
function getCenter(element) {
  if (element.type === "node") {
    return { lat: element.lat, lon: element.lon };
  }
  if (element.type === "way" && element.center) {
    return { lat: element.center.lat, lon: element.center.lon };
  }
  if (element.type === "relation" && element.center) {
    return { lat: element.center.lat, lon: element.center.lon };
  }
  // Fallback : utiliser les bounds si disponibles
  if (element.bounds) {
    return {
      lat: (element.bounds.minlat + element.bounds.maxlat) / 2,
      lon: (element.bounds.minlon + element.bounds.maxlon) / 2,
    };
  }
  return null;
}

export async function fetchPlacesAround({
  lat,
  lon,
  theme,
  radius = 10000, // 10 km par défaut
  limit = 10,
}) {
  const tag = THEME_TO_TAG[theme];
  if (!tag) throw new Error("Thème inconnu");

  // ✅ Version améliorée : nodes, ways et relations avec centre
  const query = `
[out:json][timeout:25];
(
  node["${tag.key}"="${tag.value}"](around:${radius},${lat},${lon});
  way["${tag.key}"="${tag.value}"](around:${radius},${lat},${lon});
  relation["${tag.key}"="${tag.value}"](around:${radius},${lat},${lon});
);
out center ${limit};
`;

  const res = await fetchWithRetry(OVERPASS_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=UTF-8" },
    body: query,
  });

  const data = await res.json();

  // Traitement des éléments (nodes, ways, relations)
  const places = (data.elements || [])
    .map((el) => {
      const name = el.tags?.name || "(Sans nom)";
      const center = getCenter(el);
      
      if (!center || typeof center.lat !== "number" || typeof center.lon !== "number") {
        return null;
      }

      return {
        id: `${el.type}-${el.id}`,
        name,
        lat: center.lat,
        lon: center.lon,
        theme,
        // Informations supplémentaires
        address: el.tags?.["addr:street"] 
          ? `${el.tags["addr:street"]}${el.tags["addr:housenumber"] ? ` ${el.tags["addr:housenumber"]}` : ""}, ${el.tags["addr:city"] || el.tags["addr:postcode"] || ""}`.trim()
          : null,
        website: el.tags?.website || el.tags?.["contact:website"] || null,
        phone: el.tags?.phone || el.tags?.["contact:phone"] || null,
        openingHours: el.tags?.["opening_hours"] || null,
        type: el.type, // node, way, relation
      };
    })
    .filter(Boolean);

  // Tri : ceux avec un vrai nom d'abord, puis par distance (approximative)
  places.sort((a, b) => {
    const nameA = a.name === "(Sans nom)";
    const nameB = b.name === "(Sans nom)";
    if (nameA !== nameB) return nameA - nameB;
    
    // Tri approximatif par distance (plus proche d'abord)
    const distA = Math.sqrt(
      Math.pow(a.lat - lat, 2) + Math.pow(a.lon - lon, 2)
    );
    const distB = Math.sqrt(
      Math.pow(b.lat - lat, 2) + Math.pow(b.lon - lon, 2)
    );
    return distA - distB;
  });

  return places.slice(0, limit);
}
