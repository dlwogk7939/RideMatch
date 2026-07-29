"use client";

import { useEffect } from "react";
import {
  CircleMarker,
  MapContainer,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import type {
  Destination,
  MapPoint,
  RideParticipant,
} from "@/components/quick-rider-dashboard";

type OpenStreetMapProps = {
  participants: RideParticipant[];
  destination: Destination | null;
  selectedLocation: MapPoint | null;
  selectionTarget: "pickup" | "destination";
  onLocationSelect: (point: MapPoint) => void;
};

function MapInteraction({
  selectedLocation,
  onLocationSelect,
}: Pick<OpenStreetMapProps, "selectedLocation" | "onLocationSelect">) {
  const map = useMap();

  useMapEvents({
    click(event) {
      onLocationSelect({
        latitude: event.latlng.lat,
        longitude: event.latlng.lng,
      });
    },
  });

  useEffect(() => {
    if (selectedLocation) {
      map.flyTo([selectedLocation.latitude, selectedLocation.longitude], Math.max(map.getZoom(), 15), {
        duration: 0.7,
      });
    }
  }, [map, selectedLocation]);

  return null;
}

export function OpenStreetMap({
  participants,
  destination,
  selectedLocation,
  selectionTarget,
  onLocationSelect,
}: OpenStreetMapProps) {
  return (
    <MapContainer
      center={[37.5665, 126.978]}
      zoom={13}
      className="leaflet-map"
      zoomControl
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <MapInteraction
        selectedLocation={selectedLocation}
        onLocationSelect={onLocationSelect}
      />

      {participants.map((person) => (
        <CircleMarker
          key={person.id}
          center={[person.latitude, person.longitude]}
          radius={person.role === "driver" ? 11 : 9}
          pathOptions={{
            color: "#ffffff",
            weight: 3,
            fillColor: person.role === "driver" ? "#1d1d1f" : "#0071e3",
            fillOpacity: 1,
          }}
        >
          <Popup>
            <strong>{person.name}</strong>
            <br />
            {person.role === "driver" ? `Driver · up to ${person.capacity} riders` : "Rider"}
            <br />
            {person.pickup}
          </Popup>
        </CircleMarker>
      ))}

      {selectedLocation && (
        <CircleMarker
          center={[selectedLocation.latitude, selectedLocation.longitude]}
          radius={11}
          pathOptions={{
            color: "#ffffff",
            weight: 3,
            fillColor: selectionTarget === "destination" ? "#ff453a" : "#ff9f0a",
            fillOpacity: 1,
          }}
        >
          <Popup>{selectionTarget === "destination" ? "Final destination" : "New starting point"}</Popup>
        </CircleMarker>
      )}

      {destination && selectionTarget !== "destination" && (
        <CircleMarker
          center={[destination.latitude, destination.longitude]}
          radius={12}
          pathOptions={{
            color: "#ffffff",
            weight: 3,
            fillColor: "#ff453a",
            fillOpacity: 1,
          }}
        >
          <Popup><strong>Final destination</strong><br />{destination.label}</Popup>
        </CircleMarker>
      )}
    </MapContainer>
  );
}
