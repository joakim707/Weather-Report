import { useState, useEffect } from "react";

const FAVORITES_KEY = "weather-report-favorites";

export function useFavorites() {
  const [favorites, setFavorites] = useState(() => {
    try {
      const stored = localStorage.getItem(FAVORITES_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    } catch {
      // Ignore storage errors
    }
  }, [favorites]);

  const addFavorite = (place) => {
    setFavorites((prev) => {
      if (prev.some((p) => p.id === place.id)) return prev;
      return [...prev, { ...place, addedAt: Date.now() }];
    });
  };

  const removeFavorite = (placeId) => {
    setFavorites((prev) => prev.filter((p) => p.id !== placeId));
  };

  const toggleFavorite = (place) => {
    if (isFavorite(place.id)) {
      removeFavorite(place.id);
    } else {
      addFavorite(place);
    }
  };

  const isFavorite = (placeId) => {
    return favorites.some((p) => p.id === placeId);
  };

  return {
    favorites,
    addFavorite,
    removeFavorite,
    toggleFavorite,
    isFavorite,
  };
}
