import type { ReactNode } from "react";

export const Cargando = ({ texto = "Cargando…" }: { texto?: string }) => (
  <p className="cargando" role="status">{texto}</p>
);

export const ErrorCarga = ({ mensaje, onReintentar }: { mensaje: string; onReintentar?: () => void }) => (
  <div className="error-carga" role="alert">
    <p>{mensaje}</p>
    {onReintentar && <button className="boton boton--secundario" onClick={onReintentar}>Reintentar</button>}
  </div>
);

export const Vacio = ({ children }: { children: ReactNode }) => <div className="vacio">{children}</div>;
