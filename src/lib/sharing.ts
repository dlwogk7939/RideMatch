export type SharePassenger = {
  name: string;
  address: string;
  pickupOrder: number;
};

export function buildDriverMessage(input: {
  driverName: string;
  eventName: string;
  passengers: SharePassenger[];
  destinationAddress: string;
  departureTime: string;
  routeLink: string;
}) {
  return [
    `Hi ${input.driverName},`,
    "",
    `You are assigned as a driver for ${input.eventName}.`,
    "",
    "Passengers:",
    ...input.passengers.map(
      (passenger) =>
        `${passenger.pickupOrder}. ${passenger.name} - ${passenger.address}`,
    ),
    "",
    "Destination:",
    input.destinationAddress,
    "",
    "Departure time:",
    input.departureTime,
    "",
    "Route:",
    input.routeLink,
  ].join("\n");
}

export function buildPassengerMessage(input: {
  passengerName: string;
  eventName: string;
  driverName: string;
  driverPhone?: string;
  pickupOrder: number;
  pickupAddress: string;
  departureTime: string;
}) {
  return [
    `Hi ${input.passengerName},`,
    "",
    `Your ride for ${input.eventName} has been assigned.`,
    "",
    `Driver: ${input.driverName}`,
    `Driver phone: ${input.driverPhone || "Not provided"}`,
    `Pickup position: ${input.pickupOrder}`,
    `Pickup address: ${input.pickupAddress}`,
    `Departure time: ${input.departureTime}`,
  ].join("\n");
}
