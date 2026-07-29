import type { ParticipantFormInput } from "@/lib/validation";
import type {
  NormalizedParticipantInput,
  ParticipantInputAdapter,
} from "./types";

export class ManualParticipantAdapter
  implements ParticipantInputAdapter<ParticipantFormInput>
{
  async parse(input: ParticipantFormInput) {
    return [{ ...input, source: "manual" as const }];
  }
}

type RegistrationInput = Omit<ParticipantFormInput, "role"> & {
  canDrive: boolean;
};

export class RegistrationFormAdapter
  implements ParticipantInputAdapter<RegistrationInput>
{
  async parse(input: RegistrationInput): Promise<NormalizedParticipantInput[]> {
    return [{
      ...input,
      role: input.canDrive ? "either" : "passenger",
      source: "registration-form",
    }];
  }
}
