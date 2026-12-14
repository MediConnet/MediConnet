/**
 * Fecha "YYYY-MM-DD" según la hora local del navegador (Ecuador).
 * No usar `toISOString().split("T")[0]`: devuelve la fecha UTC y desde
 * las 19:00 en Ecuador ya marca el día siguiente.
 */
export function toLocalYmd(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
