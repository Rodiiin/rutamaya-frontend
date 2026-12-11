import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { ApiError } from "../api/client";

type Tipo = "exito" | "rechazo";
interface Aviso { id: number; tipo: Tipo; titulo: string; detalle: string }

interface ToastApi {
  exito: (detalle: string) => void;
  // Muestra el mensaje exacto de la API (incluye los RAISE EXCEPTION de los triggers)
  error: (e: unknown) => void;
}

const Contexto = createContext<ToastApi | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [avisos, setAvisos] = useState<Aviso[]>([]);

  // Al cambiar de página se quitan los avisos de la página anterior
  useEffect(() => {
    const limpiar = () => setAvisos((a) => a.filter((x) => Date.now() - x.id < 1500));
    window.addEventListener("hashchange", limpiar);
    return () => window.removeEventListener("hashchange", limpiar);
  }, []);

  const quitar = useCallback((id: number) => setAvisos((a) => a.filter((x) => x.id !== id)), []);

  const agregar = useCallback((tipo: Tipo, titulo: string, detalle: string) => {
    const id = Date.now() + Math.random(); // también marca cuándo se creó
    setAvisos((a) => [...a.slice(-2), { id, tipo, titulo, detalle }]);
    window.setTimeout(() => quitar(id), tipo === "exito" ? 5000 : 9000);
  }, [quitar]);

  const api: ToastApi = {
    exito: (detalle) => agregar("exito", "Listo", detalle),
    error: (e) => {
      if (e instanceof ApiError) {
        const titulo = e.status === 0 ? "Sin conexión" : e.status >= 500 ? "Error del servidor" : "Operación rechazada";
        agregar("rechazo", titulo, e.message);
      } else {
        agregar("rechazo", "Error", e instanceof Error ? e.message : String(e));
      }
    },
  };

  return (
    <Contexto.Provider value={api}>
      {children}
      <div className="avisos" role="status" aria-live="polite">
        {avisos.map((a) => (
          <div key={a.id} className={`aviso aviso--${a.tipo}`}>
            <div>
              <strong>{a.titulo}</strong>
              <p>{a.detalle}</p>
            </div>
            <button className="aviso__cerrar" onClick={() => quitar(a.id)} aria-label="Cerrar aviso">×</button>
          </div>
        ))}
      </div>
    </Contexto.Provider>
  );
}

export function useToast(): ToastApi {
  const ctx = useContext(Contexto);
  if (!ctx) throw new Error("useToast debe usarse dentro de ToastProvider");
  return ctx;
}
