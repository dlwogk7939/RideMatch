export type ParticipantInputSource =
  | "manual"
  | "registration-form"
  | "google-sheets"
  | "excel"
  | "csv";

export type NormalizedParticipantInput = {
  name: string;
  email?: string;
  phone?: string;
  address: string;
  role: "driver" | "passenger" | "either";
  vehicleCapacity?: number;
  preferredDepartureTime?: string;
  notes?: string;
  source: ParticipantInputSource;
  sourceRowId?: string;
};

export interface ParticipantInputAdapter<TInput> {
  parse(input: TInput): Promise<NormalizedParticipantInput[]>;
}
