import { z } from "zod";

const optionalText = z
  .string()
  .trim()
  .max(500)
  .optional()
  .transform((value) => value || undefined);

export const eventSchema = z.object({
  name: z.string().trim().min(2, "Enter an event name.").max(100),
  destinationAddress: z.string().trim().min(5, "Enter a destination address.").max(300),
  eventDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose an event date.")
    .transform((value) => new Date(`${value}T12:00:00`)),
  departureTime: z.string().regex(/^\d{2}:\d{2}$/, "Choose a departure time."),
  returnTime: z.string().regex(/^\d{2}:\d{2}$/).optional().or(z.literal("")),
  description: optionalText,
});

const participantBaseSchema = z.object({
    name: z.string().trim().min(2, "Enter a name.").max(100),
    email: z.string().trim().email("Enter a valid email.").optional().or(z.literal("")),
    phone: z.string().trim().max(30).optional(),
    address: z.string().trim().min(5, "Enter a pickup address.").max(300),
    role: z.enum(["driver", "passenger", "either"]),
    vehicleCapacity: z.coerce.number().int().min(2).max(20).optional(),
    preferredDepartureTime: z.string().regex(/^\d{2}:\d{2}$/).optional().or(z.literal("")),
    notes: optionalText,
  });

export const participantSchema = participantBaseSchema.superRefine((data, context) => {
    if (data.role !== "passenger" && !data.vehicleCapacity) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["vehicleCapacity"],
        message: "Enter total vehicle capacity, including the driver.",
      });
    }
});

export const registrationSchema = participantBaseSchema.omit({ role: true }).extend({
  canDrive: z.boolean(),
  vehicleCapacity: z.coerce.number().int().min(2).max(20).optional(),
}).superRefine((data, context) => {
  if (data.canDrive && !data.vehicleCapacity) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["vehicleCapacity"],
      message: "Enter total vehicle capacity, including you.",
    });
  }
});

export type EventFormInput = z.infer<typeof eventSchema>;
export type ParticipantFormInput = z.infer<typeof participantSchema>;
