/**
 * Datos del usuario que inicio sesion, con la forma que pide la cabecera.
 *
 * Antes cada pagina del panel de admin definia su propio `CURRENT_ADMIN` a
 * mano: 16 constantes con nombres distintos ("Administrador", "Admin General",
 * "Administrador General") y un correo inventado, `admin@mediconnect.ec`, de un
 * dominio que no es nuestro. La cabecera mostraba eso en lugar de quien
 * realmente habia entrado.
 */
import { useMemo } from 'react';
import { useAuthStore } from '../../app/store/auth.store';
import type { UserHeaderProfile } from '../ui/dashboard/Header';

/** Saca las iniciales de un nombre: "Ana Maria Suarez" -> "AS". */
function iniciales(nombre: string): string {
  const partes = nombre.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return '?';
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
}

const ETIQUETA_POR_ROL: Record<string, string> = {
  admin: 'Administrador',
  provider: 'Proveedor',
  profesional: 'Profesional',
  patient: 'Paciente',
};

/**
 * @param etiquetaRol texto a mostrar bajo el nombre. Si se omite, se deduce
 *                    del rol del usuario.
 */
export function useHeaderProfile(etiquetaRol?: string): UserHeaderProfile {
  const user = useAuthStore((s) => s.user);

  return useMemo(() => {
    // Sin sesion la cabecera no deberia pintarse, pero el guard de ruta corre
    // despues del primer render: se devuelve algo neutro en vez de romper.
    const nombre = user?.name || user?.email?.split('@')[0] || 'Usuario';
    const rol = (user?.role || '').toLowerCase();

    return {
      name: nombre,
      roleLabel: etiquetaRol || ETIQUETA_POR_ROL[rol] || 'Usuario',
      initials: iniciales(nombre),
    };
  }, [user, etiquetaRol]);
}
