/**
 * Utility to scan text for disallowed contact details (anti-bypass checks) before launch.
 * Detects phone numbers, handles, and common chat app triggers.
 */
export function hasContactDetails(text: string): boolean {
  if (!text) return false;

  const normalizedText = text.toLowerCase();

  // 1. Disallowed app links/keywords
  const appPatterns = [
    /whatsapp/i,
    /wa\.me/i,
    /snapchat/i,
    /snap:/i,
    /instagram/i,
    /insta/i,
    /telegram/i,
    /t\.me/i,
  ];

  for (const pattern of appPatterns) {
    if (pattern.test(normalizedText)) {
      return true;
    }
  }

  // 2. Instagram/Telegram handles (e.g. @username)
  // Catches "@" followed by typical handle structures (length >= 3)
  const handlePattern = /@[a-zA-Z0-9._]{3,}/;
  if (handlePattern.test(text)) {
    return true;
  }

  // 3. Nigerian phone numbers
  // Matches: 08031234567, +2349021234567, 2348121234567, 070... etc.
  const phonePattern = /(\+?234|0)[7-9][01]\d{8}/;
  if (phonePattern.test(text.replace(/\s+/g, ''))) { // Remove spaces to catch spaces within numbers (e.g. "080 312 345")
    return true;
  }

  // 4. Raw consecutive digit sequences (10 to 11 digits)
  // Often used to bypass standard filters (e.g. "08031234567")
  const rawDigitsPattern = /\d{10,11}/;
  if (rawDigitsPattern.test(text.replace(/[^0-9]/g, ''))) { // strip non-numeric and check total length of digits
    return true;
  }

  return false;
}
