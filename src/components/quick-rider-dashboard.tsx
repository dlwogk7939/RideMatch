"use client";

import { FormEvent, useState } from "react";
import {
  CarFront,
  Check,
  MapPin,
  Plus,
  UserRound,
  UsersRound,
  X,
} from "lucide-react";
import { AddressAutocomplete } from "@/components/address-autocomplete";

export type MapPoint = {
  latitude: number;
  longitude: number;
};

export type Destination = MapPoint & {
  label: string;
};

export type RideParticipant = MapPoint & {
  id: string;
  name: string;
  pickup: string;
  role: "driver" | "rider";
  capacity?: number;
};

type QuickRiderDashboardProps = {
  participants: RideParticipant[];
  destination: Destination | null;
  destinationLabel: string;
  selectedLocation: MapPoint | null;
  selectionTarget: "pickup" | "destination";
  onDestinationLabelChange: (label: string) => void;
  onSelectionTargetChange: (target: "pickup" | "destination") => void;
  onAddressFound: (target: "pickup" | "destination", point: MapPoint, label?: string) => void;
  onAdd: (participant: RideParticipant) => void;
  onRemove: (id: string) => void;
};

export function QuickRiderDashboard({
  participants,
  destination,
  destinationLabel,
  selectedLocation,
  selectionTarget,
  onDestinationLabelChange,
  onSelectionTargetChange,
  onAddressFound,
  onAdd,
  onRemove,
}: QuickRiderDashboardProps) {
  const [role, setRole] = useState<"driver" | "rider">("rider");
  const [name, setName] = useState("");
  const [pickup, setPickup] = useState("");
  const [capacity, setCapacity] = useState("3");
  const drivers = participants.filter((person) => person.role === "driver");
  const riders = participants.filter((person) => person.role === "rider");

  function addParticipant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanName = name.trim();
    const cleanPickup = pickup.trim();
    const passengerCapacity = Number.parseInt(capacity, 10);
    if (
      !cleanName ||
      !cleanPickup ||
      !selectedLocation ||
      selectionTarget !== "pickup" ||
      (role === "driver" && (!Number.isInteger(passengerCapacity) || passengerCapacity < 1))
    ) return;

    onAdd({
      id: crypto.randomUUID(),
      name: cleanName,
      pickup: cleanPickup,
      role,
      capacity: role === "driver" ? passengerCapacity : undefined,
      ...selectedLocation,
    });
    setName("");
    setPickup("");
  }

  return (
    <section className="rider-dashboard" aria-labelledby="rider-dashboard-heading">
      <div className="dashboard-heading">
        <div>
          <p className="eyebrow">Ride dashboard</p>
          <h1 id="rider-dashboard-heading">Build your ride</h1>
        </div>
        <span className="rider-count" aria-label={`${participants.length} people`}>
          <UsersRound size={15} />
          {participants.length}
        </span>
      </div>

      <div className="destination-setup">
        <label htmlFor="destination-label">Final destination</label>
        <AddressAutocomplete
          id="destination-label"
          value={destinationLabel}
          onChange={onDestinationLabelChange}
          onFocus={() => onSelectionTargetChange("destination")}
          onSelect={(suggestion) => onAddressFound("destination", suggestion, suggestion.label)}
          placeholder="Start typing an English address"
        />
        <button
          type="button"
          className={`map-select-button ${destination ? "is-selected" : ""}`}
          onClick={() => onSelectionTargetChange("destination")}
        >
          {destination ? <Check size={17} /> : <MapPin size={17} />}
          <span>
            <strong>{destination ? "Destination pinned" : "Select on map"}</strong>
            <small>
              {destination
                ? `${destination.latitude.toFixed(5)}, ${destination.longitude.toFixed(5)}`
                : "Then tap the final destination"}
            </small>
          </span>
        </button>
      </div>

      <div className="dashboard-divider" />

      <div className="role-switch" aria-label="Participant type">
        <button
          type="button"
          className={role === "rider" ? "is-active" : ""}
          onClick={() => setRole("rider")}
        >
          <UserRound size={16} />
          Rider
        </button>
        <button
          type="button"
          className={role === "driver" ? "is-active" : ""}
          onClick={() => setRole("driver")}
        >
          <CarFront size={16} />
          Driver
        </button>
      </div>

      <form className="quick-rider-form" onSubmit={addParticipant}>
        <label htmlFor="quick-person-name">{role === "driver" ? "Driver" : "Rider"} name</label>
        <div className="quick-input">
          {role === "driver" ? <CarFront size={18} /> : <UserRound size={18} />}
          <input
            id="quick-person-name"
            name="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Enter a name"
            autoComplete="name"
            required
          />
        </div>
        <label htmlFor="quick-person-pickup">Starting location</label>
        <AddressAutocomplete
          id="quick-person-pickup"
          value={pickup}
          onChange={setPickup}
          onFocus={() => onSelectionTargetChange("pickup")}
          onSelect={(suggestion) => onAddressFound("pickup", suggestion)}
          placeholder="Start typing an English address"
          required
        />

        {role === "driver" && (
          <>
            <label htmlFor="driver-capacity">Maximum riders</label>
            <div className="quick-input">
              <UsersRound size={18} aria-hidden="true" />
              <input
                id="driver-capacity"
                name="capacity"
                type="number"
                inputMode="numeric"
                min="1"
                max="20"
                value={capacity}
                onChange={(event) => setCapacity(event.target.value)}
                required
              />
            </div>
          </>
        )}

        <button
          type="button"
          className={`map-select-button ${selectedLocation && selectionTarget === "pickup" ? "is-selected" : ""}`}
          onClick={() => onSelectionTargetChange("pickup")}
        >
          {selectedLocation && selectionTarget === "pickup" ? <Check size={17} /> : <MapPin size={17} />}
          <span>
            <strong>
              {selectedLocation && selectionTarget === "pickup"
                ? "Starting point pinned"
                : "Select starting point"}
            </strong>
            <small>Tap this, then tap the map</small>
          </span>
        </button>
        <button
          className="add-rider-button"
          type="submit"
          disabled={!selectedLocation || selectionTarget !== "pickup"}
        >
          <Plus size={19} strokeWidth={2.5} />
          Add {role}
        </button>
      </form>

      <div className="participant-summary">
        <span><CarFront size={14} /> {drivers.length} drivers</span>
        <span><UserRound size={14} /> {riders.length} riders</span>
      </div>

      <div className="rider-list" aria-live="polite">
        {participants.length === 0 ? (
          <div className="empty-riders">
            <span><UsersRound size={19} /></span>
            <div>
              <strong>No one added yet</strong>
              <p>Add drivers and riders to the map.</p>
            </div>
          </div>
        ) : (
          participants.map((person) => (
            <article className={`draft-rider is-${person.role}`} key={person.id}>
              <span className="rider-avatar">
                {person.role === "driver" ? <CarFront size={16} /> : person.name.slice(0, 1).toUpperCase()}
              </span>
              <div>
                <strong>{person.name}</strong>
                <p>
                  {person.role === "driver" ? `Driver · ${person.capacity} riders` : "Rider"}
                  {" · "}{person.pickup}
                </p>
              </div>
              <button type="button" aria-label={`Remove ${person.name}`} onClick={() => onRemove(person.id)}>
                <X size={16} />
              </button>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
