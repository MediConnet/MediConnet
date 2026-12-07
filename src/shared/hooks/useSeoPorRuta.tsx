import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/**
 * Pone un titulo y una descripcion distintos en cada pagina publica.
 *
 * Por que hace falta: el panel es una SPA, asi que el index.html es uno solo
 * y hasta ahora Google veia el mismo <title> en /home, /services y /supplies.
 * Para el buscador eso es practicamente una unica pagina. Esto lo separa.
 *
 * Ojo con el alcance: el HTML que Vercel entrega sigue siendo el mismo para
 * todas las rutas. Esto lo corrige despues, cuando el navegador ejecuta el
 * JavaScript. Googlebot renderiza JavaScript y lo lee, pero lo hace en una
 * segunda pasada y no siempre. La solucion completa es renderizado en
 * servidor para las rutas publicas; esto es el 80% del beneficio sin tocar
 * la arquitectura.
 */

const BASE = "https://www.docalink.com";
const SUFIJO = " | DOCALINK";

type Seo = { titulo: string; descripcion: string };

/** Rutas exactas. */
const RUTAS: Record<string, Seo> = {
  "/home": {
    titulo: "Conecta tu salud",
    descripcion:
      "Agenda citas médicas, encuentra doctores, farmacias, laboratorios, " +
      "ambulancias e insumos médicos en Ecuador. Tu salud en la palma de tu mano.",
  },
  "/services": {
    titulo: "Doctores, laboratorios y farmacias en Ecuador",
    descripcion:
      "Catálogo de servicios de salud en Ecuador: médicos por especialidad, " +
      "laboratorios clínicos, farmacias, ambulancias y centros estéticos. " +
      "Busca por ciudad y agenda tu cita en línea.",
  },
  "/supplies": {
    titulo: "Insumos médicos y tiendas",
    descripcion:
      "Encuentra tiendas de insumos médicos en Ecuador: material de curación, " +
      "equipos y suministros. Consulta ubicaciones y contacto.",
  },
  "/register": {
    titulo: "Registra tu consultorio, farmacia o laboratorio",
    descripcion:
      "Únete a DOCALINK y haz que los pacientes te encuentren. Registro para " +
      "médicos, farmacias, laboratorios, ambulancias y centros estéticos en Ecuador.",
  },
  "/login": {
    titulo: "Iniciar sesión",
    descripcion: "Accede a tu cuenta de DOCALINK.",
  },
};

/** Prefijos, para las rutas con parametro. */
const PREFIJOS: Array<[string, Seo]> = [
  [
    "/supplies/",
    {
      titulo: "Tienda de insumos médicos",
      descripcion:
        "Detalle de la tienda de insumos médicos: ubicación, horarios y contacto.",
    },
  ],
];

const POR_DEFECTO: Seo = {
  titulo: "Plataforma de servicios médicos en Ecuador",
  descripcion:
    "Plataforma integral de servicios médicos en Ecuador. Agenda citas, " +
    "encuentra doctores, farmacias, laboratorios, ambulancias y más.",
};

function buscarSeo(ruta: string): Seo {
  if (RUTAS[ruta]) return RUTAS[ruta];
  for (const [prefijo, seo] of PREFIJOS) {
    if (ruta.startsWith(prefijo)) return seo;
  }
  return POR_DEFECTO;
}

/** Crea la etiqueta si no existe todavia, para no depender del index.html. */
function fijarMeta(selector: string, crear: () => HTMLElement, valor: string) {
  let etiqueta = document.head.querySelector(selector) as HTMLElement | null;
  if (!etiqueta) {
    etiqueta = crear();
    document.head.appendChild(etiqueta);
  }
  if (etiqueta.tagName === "LINK") {
    etiqueta.setAttribute("href", valor);
  } else {
    etiqueta.setAttribute("content", valor);
  }
}

export function SeoPorRuta() {
  const { pathname } = useLocation();

  useEffect(() => {
    const { titulo, descripcion } = buscarSeo(pathname);
    const completo = `DOCALINK - ${titulo}`;
    // La canonica se queda sin barra final salvo en la raiz, para no generar
    // dos direcciones distintas para la misma pagina.
    const canonica = BASE + (pathname === "/" ? "/" : pathname);

    document.title = titulo + SUFIJO;

    fijarMeta(
      'meta[name="description"]',
      () => {
        const m = document.createElement("meta");
        m.setAttribute("name", "description");
        return m;
      },
      descripcion,
    );

    fijarMeta(
      'link[rel="canonical"]',
      () => {
        const l = document.createElement("link");
        l.setAttribute("rel", "canonical");
        return l;
      },
      canonica,
    );

    fijarMeta(
      'meta[property="og:title"]',
      () => {
        const m = document.createElement("meta");
        m.setAttribute("property", "og:title");
        return m;
      },
      completo,
    );

    fijarMeta(
      'meta[property="og:description"]',
      () => {
        const m = document.createElement("meta");
        m.setAttribute("property", "og:description");
        return m;
      },
      descripcion,
    );

    fijarMeta(
      'meta[property="og:url"]',
      () => {
        const m = document.createElement("meta");
        m.setAttribute("property", "og:url");
        return m;
      },
      canonica,
    );
  }, [pathname]);

  return null;
}
