import { useState } from "react";
import type { FormEvent } from "react";
import type { Conductor, RolConductor } from "../api/types";
import { aFecha, fechaCorta } from "../utils/format";

interface Props {
  conductores: Conductor[];
  textoBoton: string;
  // Devuelve true si se agregó (para limpiar el formulario)
  onAgregar: (c: { idConductor: number; rol: RolConductor }) => Promise<boolean>;
}

export function SelectorConductor({ conductores, textoBoton, onAgregar }: Props) {
  const [idConductor, setIdConductor] = useState<number | "">("");
  const [rol, setRol] = useState<RolConductor>("TITULAR");
  const [enviando, setEnviando] = useState(false);

  const agregar = async (e: FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    try {
      await onAgregar({ idConductor: Number(idConductor || conductores[0]?.idConductor), rol });
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form className="formulario formulario--linea" onSubmit={agregar}>
      <label className="campo campo--ancho">
        <span>Conductor</span>
        <select value={idConductor || conductores[0]?.idConductor || ""} onChange={(e) => setIdConductor(Number(e.target.value))}>
          {conductores.map((k) => (
            <option key={k.idConductor} value={k.idConductor}>
              {k.nombre} {k.apellido} (licencia vence {fechaCorta(aFecha(k.fechaVencimientoLicencia))} {aFecha(k.fechaVencimientoLicencia).getFullYear()})
            </option>
          ))}
        </select>
      </label>
      <label className="campo">
        <span>Rol</span>
        <select value={rol} onChange={(e) => setRol(e.target.value as RolConductor)}>
          <option value="TITULAR">Titular</option>
          <option value="RELEVO">Relevo</option>
        </select>
      </label>
      <button className="boton" disabled={enviando || conductores.length === 0}>{enviando ? "Agregando…" : textoBoton}</button>
    </form>
  );
}
