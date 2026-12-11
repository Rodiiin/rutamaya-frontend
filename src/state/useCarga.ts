import { useCallback, useEffect, useState } from "react";

// Carga datos de la API y permite recargarlos después de una operación
export function useCarga<T>(cargar: () => Promise<{ data: T }>, deps: unknown[]) {
  const [datos, setDatos] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);

  const recargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const r = await cargar();
      setDatos(r.data);
      return r.data;
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      return null;
    } finally {
      setCargando(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    void recargar();
  }, [recargar]);

  return { datos, setDatos, error, cargando, recargar };
}
