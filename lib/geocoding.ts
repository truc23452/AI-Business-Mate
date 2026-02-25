export interface GeocodeResult {
  latitude: number;
  longitude: number;
  provider: "nominatim";
}

export async function geocodeAddress(address: string): Promise<GeocodeResult | null> {
  const query = address.trim();
  if (!query) {
    return null;
  }
  try {
    const url =
      "https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=vn&q=" +
      encodeURIComponent(query);
    const response = await fetch(url, {
      headers: {
        "Accept-Language": "vi",
        "User-Agent": "bus-mate-ai-app",
      },
    });
    if (!response.ok) {
      console.log("[Geocode] HTTP error", response.status);
      return null;
    }
    const data = (await response.json()) as Array<{ lat: string; lon: string }>;
    if (!data || data.length === 0) {
      console.log("[Geocode] No result for address", query);
      return null;
    }
    const first = data[0];
    const latitude = parseFloat(first.lat);
    const longitude = parseFloat(first.lon);
    if (Number.isNaN(latitude) || Number.isNaN(longitude)) {
      console.log("[Geocode] Invalid coordinates in response", first);
      return null;
    }
    console.log("[Geocode] Success", { query, latitude, longitude });
    return {
      latitude,
      longitude,
      provider: "nominatim",
    };
  } catch (e) {
    console.log("[Geocode] Error", e);
    return null;
  }
}

