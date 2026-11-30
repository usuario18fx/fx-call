/** Syntax only. These helpers never look up whether an account exists. */
export const isEmail = (value: string) => /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(value.trim());
export const validUsername = (value: string) => !value.trim() || /^[a-z0-9][a-z0-9_]{2,23}$/i.test(value.trim());
export const emailForRegistration = (value: string) => isEmail(value) ? value.trim() : "";

/** Crown charge is a decorative format hint, NOT email ownership validation. */
export function emailCharge(value: string): number {
  const text = value.trim();
  if (isEmail(text)) return 1;
  const match = text.match(/^[^@\s]+@([a-z0-9.-]*)$/i);
  if (!match) return 0;
  return Math.min(0.85, 0.2 + match[1].replace(/\./g, "").length * 0.07);
}
