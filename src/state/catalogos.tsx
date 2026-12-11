import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { api } from "../api/rutamaya";
import type { Catalogos } from "../api/types";

interface Estado {
  catalogos: Catalogos | null;
  error: string | null;
  recargar: () => void;
}

const Contexto = createContext<Estado>({ catalogos: null, error: null, recargar: () => {} });

// Los catálogos (seed.sql) se piden una vez y los comparten todas las páginas
export function CatalogosProvider({ children }: { children: ReactNode }) {
  const [catalogos, setCatalogos] = useState<Catalogos | null>(null);
  const [error, setError] = useState<string | null>(null);

  const recargar = useCallback(() => {
    setError(null);
    api.catalogos()
      .then((r) => setCatalogos(r.data))
      .catch((e: Error) => setError(e.message));
  }, []);

  useEffect(recargar, [recargar]);

  return <Contexto.Provider value={{ catalogos, error, recargar }}>{children}</Contexto.Provider>;
}

export const useCatalogos = () => useContext(Contexto);
