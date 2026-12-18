export const studentIndexPattern = /^[0-9]{6}[A-Z]$/;
const rosterIndexPattern = /^24[0-9]{4}[A-Za-z]$/;

export function normalizeRosterIndex(input: string): string | null {
  const value = input.trim();
  return rosterIndexPattern.test(value) ? value.toUpperCase() : null;
}

export function normalizeLoginIdentifier(input: string): string | null {
  const value = input.trim().toUpperCase();
  return value && value.length <= 256 && !value.includes('\0') ? value : null;
}

export function validPassword(input: unknown): input is string {
  if (typeof input !== 'string' || input.length < 8 || input.length > 256) return false;
  const characters = [...input].length;
  return characters >= 8 && characters <= 128;
}
