export type AccessTokenType = "ORGANIZER" | "PARTICIPANT_REGISTRATION";

export function isTokenAccessAllowed(
  access: {
    tokenType: AccessTokenType;
    expiresAt: Date;
    revokedAt: Date | null;
    event: { expiresAt: Date; status: string };
  } | null,
  expectedType: AccessTokenType,
  now = new Date(),
) {
  return Boolean(
    access &&
      access.tokenType === expectedType &&
      !access.revokedAt &&
      access.expiresAt > now &&
      access.event.expiresAt > now &&
      access.event.status !== "CANCELED",
  );
}
