
const GOOGLE_ROUTES_URL =
  "https://routes.googleapis.com/directions/v2:computeRoutes";

const createWaypoint = (place) => {
  if (typeof place === "object" && place !== null) {
    if (
      typeof place.lat === "number" &&
      typeof place.lng === "number"
    ) {
      return {
        location: {
          latLng: {
            latitude: place.lat,
            longitude: place.lng,
          },
        },
      };
    }

    if (place.address) {
      return { address: place.address };
    }
  }

  return { address: String(place) };
};

const getRouteDistance = async (origin, destination) => {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    throw new Error("Google Maps API key is missing.");
  }

  const response = await fetch(GOOGLE_ROUTES_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask": "routes.distanceMeters,routes.duration,routes.polyline.encodedPolyline",
    },
    body: JSON.stringify({
      origin: createWaypoint(origin),
      destination: createWaypoint(destination),
      travelMode: "DRIVE",
      routingPreference: "TRAFFIC_AWARE",
      units: "METRIC",
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    console.error("Google Routes API error:", data.error?.message);
    throw new Error(
      data.error?.message || "Unable to calculate route distance."
    );
  }

  if (!data.routes || data.routes.length === 0) {
    throw new Error("No driving route found for these locations.");
  }

  return {
    distanceKm: Number(
      (data.routes[0].distanceMeters / 1000).toFixed(2)
    ),
    duration: data.routes[0].duration,
    encodedPolyline: data.routes[0].polyline?.encodedPolyline || null,
  };
};

module.exports = { getRouteDistance };
