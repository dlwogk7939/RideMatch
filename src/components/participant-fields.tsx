type Defaults = {
  name?: string;
  email?: string | null;
  phone?: string | null;
  address?: string;
  role?: string;
  vehicleCapacity?: number | null;
  preferredDepartureTime?: string | null;
  notes?: string | null;
};

export function ParticipantFields({ defaults = {} }: { defaults?: Defaults }) {
  return (
    <>
      <div className="field">
        <label htmlFor="name">Name</label>
        <input id="name" name="name" required autoFocus autoComplete="name" defaultValue={defaults.name} />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="field">
          <label htmlFor="email">Email <span className="hint">(optional)</span></label>
          <input id="email" name="email" type="email" inputMode="email" autoComplete="email" defaultValue={defaults.email ?? ""} />
        </div>
        <div className="field">
          <label htmlFor="phone">Phone <span className="hint">(optional)</span></label>
          <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" defaultValue={defaults.phone ?? ""} />
        </div>
      </div>
      <div className="field">
        <label htmlFor="address">Pickup address</label>
        <input id="address" name="address" required autoComplete="street-address" defaultValue={defaults.address} />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="field">
          <label htmlFor="role">Role</label>
          <select id="role" name="role" defaultValue={defaults.role?.toLowerCase() ?? "passenger"}>
            <option value="passenger">Passenger</option>
            <option value="driver">Driver</option>
            <option value="either">Either</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="vehicleCapacity">Vehicle capacity <span className="hint">(drivers/either)</span></label>
          <input id="vehicleCapacity" name="vehicleCapacity" type="number" inputMode="numeric" min={2} max={20} defaultValue={defaults.vehicleCapacity ?? ""} />
          <p className="hint">Total people including the driver. Available seats = capacity − 1.</p>
        </div>
      </div>
      <div className="field">
        <label htmlFor="preferredDepartureTime">Preferred departure <span className="hint">(optional)</span></label>
        <input id="preferredDepartureTime" name="preferredDepartureTime" type="time" defaultValue={defaults.preferredDepartureTime ?? ""} />
      </div>
      <div className="field">
        <label htmlFor="notes">Notes <span className="hint">(optional)</span></label>
        <textarea id="notes" name="notes" maxLength={500} defaultValue={defaults.notes ?? ""} />
      </div>
    </>
  );
}
