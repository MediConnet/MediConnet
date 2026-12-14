/**
 * Normaliza un número a formato internacional para wa.me (Ecuador por defecto).
 * Acepta: "0987654321", "987654321", "593987654321", "+593 98 765 4321",
 * "00593987654321", "+5930987654321". Devuelve solo dígitos (ej. "593987654321")
 * o null si no hay un número utilizable.
 */
export function toWhatsAppNumber(raw?: string | null): string | null {
  if (!raw) return null;
  let d = String(raw).replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2); // prefijo internacional 00
  if (d.startsWith("593")) {
    d = "593" + d.slice(3).replace(/^0+/, ""); // +593 0987... -> 593987...
  } else if (d.startsWith("0")) {
    d = "593" + d.replace(/^0+/, ""); // 0987... / 02... -> 593...
  } else if (d.length === 9 && d.startsWith("9")) {
    d = "593" + d; // 987654321 -> 593987654321
  }
  return d.length >= 10 ? d : null;
}

export function buildWhatsAppUrl(raw?: string | null, message?: string): string | null {
  const n = toWhatsAppNumber(raw);
  if (!n) return null;
  return message ? `https://wa.me/${n}?text=${encodeURIComponent(message)}` : `https://wa.me/${n}`;
}
