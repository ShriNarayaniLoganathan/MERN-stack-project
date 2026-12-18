
import React, { useRef, useState } from "react";
import {
  GoogleMap,
  Marker,
  Autocomplete,
  Polyline,
  useLoadScript,
} from "@react-google-maps/api";

const libraries = ["places", "geometry"];

const mapContainerStyle = {
  width: "100%",
  height: "380px",
  borderRadius: "14px",
};

const defaultCenter = {
  lat: 11.0168,
  lng: 76.9558,
};

const mapOptions = {
  streetViewControl: false,
  mapTypeControl: false,
  fullscreenControl: true,
};

function GoogleMapPicker({
  pickup,
  dropoff,
  encodedPolyline,
  onPickupChange,
  onDropoffChange,
}) {
  const [activeField, setActiveField] = useState("pickup");
  const [directions, setDirections] = useState(null);
  const [mapCenter, setMapCenter] = useState(defaultCenter);
  const [searchingAddress, setSearchingAddress] = useState(false);

  const pickupAutocomplete = useRef(null);
  const dropoffAutocomplete = useRef(null);
  const mapRef = useRef(null);
  const geocoderRef = useRef(null);

  const { isLoaded, loadError } = useLoadScript({
    googleMapsApiKey: process.env.REACT_APP_GOOGLE_MAPS_API_KEY,
    libraries,
  });

  const handlePlaceSelect = (field) => {
    const autocomplete =
      field === "pickup"
        ? pickupAutocomplete.current
        : dropoffAutocomplete.current;

    if (!autocomplete) return;

    const place = autocomplete.getPlace();

    if (!place.geometry?.location) return;

    const location = {
      address: place.formatted_address || place.name,
      lat: place.geometry.location.lat(),
      lng: place.geometry.location.lng(),
    };

    setDirections(null);
    setMapCenter({ lat: location.lat, lng: location.lng });

    if (field === "pickup") {
      onPickupChange(location);
    } else {
      onDropoffChange(location);
    }

    mapRef.current?.panTo({
      lat: location.lat,
      lng: location.lng,
    });
    mapRef.current?.setZoom(15);
  };

  const handleMapClick = async (event) => {
    if (!event.latLng) return;

    const lat = event.latLng.lat();
    const lng = event.latLng.lng();
    const selectedField = activeField;

    setDirections(null);
    setMapCenter({ lat, lng });

    const location = {
      lat,
      lng,
      address: `${lat.toFixed(6)}, ${lng.toFixed(6)}`,
    };

    if (selectedField === "pickup") {
      onPickupChange(location);
    } else {
      onDropoffChange(location);
    }

    if (!geocoderRef.current) return;

    setSearchingAddress(true);

    try {
      const result = await geocoderRef.current.geocode({
        location: { lat, lng },
      });

      const address = result.results?.[0]?.formatted_address;

      if (address) {
        const updatedLocation = { ...location, address };

        if (selectedField === "pickup") {
          onPickupChange(updatedLocation);
        } else {
          onDropoffChange(updatedLocation);
        }
      }
    } catch (error) {
      console.error("Reverse geocoding failed:", error);
    } finally {
      setSearchingAddress(false);
    }
  };

  if (loadError) {
    return <p>Google Maps could not be loaded. Check your API key settings.</p>;
  }

  if (!isLoaded) {
    return <p>Loading Google Maps...</p>;
  }

  const hasPickup =
    typeof pickup?.lat === "number" &&
    typeof pickup?.lng === "number";

  const hasDropoff =
    typeof dropoff?.lat === "number" &&
    typeof dropoff?.lng === "number";

  const hasRoute = hasPickup && hasDropoff;

  return (
    <div className="google-map-picker">
      <div className="map-search-fields">
        <label className="field">
          <span>Pickup Location</span>
          <Autocomplete
            onLoad={(autocomplete) =>
              (pickupAutocomplete.current = autocomplete)
            }
            onPlaceChanged={() => handlePlaceSelect("pickup")}
          >
            <input
              type="text"
              placeholder="Type pickup location..."
              value={pickup?.address || ""}
              onChange={(event) => {
                setDirections(null);
                onPickupChange({
                  address: event.target.value,
                  lat: null,
                  lng: null,
                });
              }}
              onFocus={() => setActiveField("pickup")}
            />
          </Autocomplete>
        </label>

        <label className="field">
          <span>Drop-off Location</span>
          <Autocomplete
            onLoad={(autocomplete) =>
              (dropoffAutocomplete.current = autocomplete)
            }
            onPlaceChanged={() => handlePlaceSelect("dropoff")}
          >
            <input
              type="text"
              placeholder="Type destination..."
              value={dropoff?.address || ""}
              onChange={(event) => {
                setDirections(null);
                onDropoffChange({
                  address: event.target.value,
                  lat: null,
                  lng: null,
                });
              }}
              onFocus={() => setActiveField("dropoff")}
            />
          </Autocomplete>
        </label>
      </div>

      <GoogleMap
        mapContainerStyle={mapContainerStyle}
        center={mapCenter}
        zoom={13}
        options={mapOptions}
        onLoad={(map) => {
          mapRef.current = map;
          geocoderRef.current = new window.google.maps.Geocoder();
        }}
        onClick={handleMapClick}
      >
        {hasPickup && (
          <Marker
            position={{ lat: pickup.lat, lng: pickup.lng }}
            label="P"
          />
        )}

        {hasDropoff && (
          <Marker
            position={{ lat: dropoff.lat, lng: dropoff.lng }}
            label="D"
          />
        )}

        {encodedPolyline &&
  window.google?.maps?.geometry?.encoding && (
    <Polyline
      path={window.google.maps.geometry.encoding.decodePath(
        encodedPolyline
      )}
      options={{
        strokeColor: "#2563eb",
        strokeOpacity: 0.85,
        strokeWeight: 5,
      }}
    />
  )}
</GoogleMap>
      <p className="map-hint">
        {searchingAddress
          ? "Finding selected address..."
          : "Select a pickup or drop-off field, then click the map. You can also search for a place."}
      </p>
    </div>
  );
}

export default GoogleMapPicker;
