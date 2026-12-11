import { useEffect, useState } from "react";

// Router mínimo por hash (#/ruta?param=1): no necesita dependencias
// y funciona igual en `vite dev` y en un build estático.
export interface Ubicacion {
  partes: string[];               // "#/terminal/corrida/3" → ["terminal", "corrida", "3"]
  query: URLSearchParams;
}

const leer = (): Ubicacion => {
  const [ruta = "", qs = ""] = window.location.hash.replace(/^#\/?/, "").split("?");
  return { partes: ruta.split("/").filter(Boolean), query: new URLSearchParams(qs) };
};

export function useUbicacion(): Ubicacion {
  const [ubicacion, setUbicacion] = useState(leer);
  useEffect(() => {
    const alCambiar = () => {
      setUbicacion(leer());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener("hashchange", alCambiar);
    return () => window.removeEventListener("hashchange", alCambiar);
  }, []);
  return ubicacion;
}

export const navegar = (ruta: string) => {
  window.location.hash = ruta;
};
