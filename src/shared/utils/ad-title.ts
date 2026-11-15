/**
 * Formatea el descuento de un anuncio para mostrarlo.
 *
 * Los anuncios de proveedor guardan el descuento como numero pelado ("30"): el
 * formulario pide solo la cifra y el simbolo lo pone la interfaz. Los banners
 * del admin pueden llevar texto libre, y ese se muestra tal cual.
 *
 * El mismo criterio vive en el backend (shared/ad-discount.ts) y en la app
 * movil (features/notificaciones/utils/adTitle.ts): un titulo que no es un
 * numero no es un descuento y no se le agrega nada.
 */

/** true si el valor es un porcentaje (un numero pelado). */
export const esPorcentaje = (valor?: string | number | null): boolean => {
  if (typeof valor === "number") return Number.isFinite(valor) && valor > 0;
  return !!valor && /^\d+(?:\.\d+)?$/.test(String(valor).trim());
};

export const formatDiscount = (
  valor?: string | number | null,
  sufijo = "%",
): string => {
  if (valor === null || valor === undefined) return "";
  const texto = String(valor).trim();
  if (!texto) return "";
  return esPorcentaje(texto) ? `${texto}${sufijo}` : texto;
};
