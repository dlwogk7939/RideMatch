"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { LocateFixed, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import {
  type Destination,
  type MapPoint,
  type RideParticipant,
  QuickRiderDashboard,
} from "@/components/quick-rider-dashboard";

const OpenStreetMap = dynamic(
  () => import("@/components/openstreet-map").then((module) => module.OpenStreetMap),
  {
    ssr: false,
    loading: () => <div className="map-loading">Loading OpenStreetMap…</div>,
  },
);

export function RideMapWorkspace({ deleted = false }: { deleted?: boolean }) {
  const [participants, setParticipants] = useState<RideParticipant[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<MapPoint | null>(null);
  const [destination, setDestination] = useState<Destination | null>(null);
  const [destinationLabel, setDestinationLabel] = useState("");
  const [selectionTarget, setSelectionTarget] = useState<"pickup" | "destination">("destination");
  const [locationError, setLocationError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);

  function useCurrentLocation() {
    setLocationError("");
    if (!navigator.geolocation) {
      setLocationError("Location is not supported by this browser.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        selectLocation({
          latitude: coords.latitude,
          longitude: coords.longitude,
        });
      },
      () => setLocationError("Allow location access or tap a point on the map."),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  function selectLocation(point: MapPoint) {
    if (selectionTarget === "destination") {
      setDestination({ ...point, label: destinationLabel.trim() || "Final destination" });
      return;
    }
    setSelectedLocation(point);
  }

  function changeSelectionTarget(target: "pickup" | "destination") {
    setSelectionTarget(target);
    if (target === "pickup") setSelectedLocation(null);
  }

  function addParticipant(participant: RideParticipant) {
    setParticipants((current) => [...current, participant]);
    setSelectedLocation(null);
  }

  return (
    <main className="map-workspace">
      <div className="map-canvas" aria-label="Interactive OpenStreetMap">
        <OpenStreetMap
          participants={participants}
          destination={destination}
          selectedLocation={selectionTarget === "destination" ? destination : selectedLocation}
          selectionTarget={selectionTarget}
          onLocationSelect={selectLocation}
        />
        <button className="locate-button" type="button" onClick={useCurrentLocation}>
          <LocateFixed size={20} />
          <span>My location</span>
        </button>
        <div className="map-status">
          <span className="status-dot" />
          OpenStreetMap
        </div>
        {locationError && <p className="map-error" role="alert">{locationError}</p>}
      </div>

      {!sidebarOpen && (
        <button
          className="sidebar-open-button"
          type="button"
          aria-controls="ride-dashboard-sidebar"
          aria-expanded="false"
          onClick={() => setSidebarOpen(true)}
        >
          <PanelLeftOpen size={19} />
          <span>Riders</span>
        </button>
      )}

      {sidebarOpen && (
        <button
          className="sidebar-scrim"
          type="button"
          aria-label="Close ride dashboard"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        id="ride-dashboard-sidebar"
        className={`dashboard-sidebar ${sidebarOpen ? "is-open" : ""}`}
        aria-hidden={!sidebarOpen}
      >
        <button
          className="sidebar-close-button"
          type="button"
          aria-label="Close ride dashboard"
          aria-controls="ride-dashboard-sidebar"
          aria-expanded="true"
          onClick={() => setSidebarOpen(false)}
        >
          <PanelLeftClose size={19} />
        </button>
        {deleted && (
          <p className="alert success mb-4">The ride plan and its private data were deleted.</p>
        )}
        <QuickRiderDashboard
          participants={participants}
          destination={destination}
          destinationLabel={destinationLabel}
          selectedLocation={selectedLocation}
          selectionTarget={selectionTarget}
          onDestinationLabelChange={(label) => {
            setDestinationLabel(label);
            setDestination((current) => current ? { ...current, label: label || "Final destination" } : null);
          }}
          onSelectionTargetChange={changeSelectionTarget}
          onAddressFound={(target, point, label) => {
            setSelectionTarget(target);
            if (target === "destination") {
              setDestination({
                ...point,
                label: (label ?? destinationLabel.trim()) || "Final destination",
              });
            } else {
              setSelectedLocation(point);
            }
          }}
          onAdd={addParticipant}
          onRemove={(id) => setParticipants((current) => current.filter((person) => person.id !== id))}
        />
      </aside>
    </main>
  );
}
