import { useState } from "react";
import type { FormEvent } from "react";
import type { ReservaAnden, TerminalDeRuta } from "../api/types";
import { aFecha, deInputFechaHora, hora, legible } from "../utils/format";

export interface AndenElegido {
  idAnden: number;
  horaInicioProg: string;
  horaFinProg: string;
  numero: number;
  terminal: TerminalDeRuta["terminal"];
  operacion: TerminalDeRuta["operacion"];
}

interface Props {
  terminales: TerminalDeRuta[];      // solo las terminales que aún no tienen andén
  textoBoton: string;
  onAgregar: (a: AndenElegido) => Promise<boolean>;
}

// input datetime-local usa "YYYY-MM-DDTHH:mm"
const aInput = (ts: string) => ts.slice(0, 16).replace(" ", "T");
const aTexto = (v: string) => deInputFechaHora(v).padEnd(19, ":00").slice(0, 19);

// Misma regla que el trigger de cupo: reservas que se cruzan con la ventana
export const ocupacion = (reservas: Pick<ReservaAnden, "horaInicioProg" | "horaFinProg">[], desde: string, hasta: string) =>
  reservas.filter((r) => aTexto(desde) < r.horaFinProg && aTexto(hasta) > r.horaInicioProg).length;

// Primero la terminal (propone la ventana con la hora de paso), luego el andén con su ocupación
export function SelectorAnden({ terminales, textoBoton, onAgregar }: Props) {
  const [orden, setOrden] = useState<number | "">("");
  const [idAnden, setIdAnden] = useState<number | "">("");
  const [inicio, setInicio] = useState("");
  const [fin, setFin] = useState("");
  const [enviando, setEnviando] = useState(false);

  const elegida = terminales.find((t) => t.orden === orden);

  const elegirTerminal = (o: number) => {
    setOrden(o);
    const t = terminales.find((x) => x.orden === o);
    if (!t) return;
    setInicio(aInput(t.ventanaSugerida.inicio));
    setFin(aInput(t.ventanaSugerida.fin));
    const libre = t.andenes.find((a) => ocupacion(a.reservas, t.ventanaSugerida.inicio, t.ventanaSugerida.fin) < a.cupoMaximo);
    setIdAnden(libre?.idAnden ?? t.andenes[0]?.idAnden ?? "");
  };

  const agregar = async (e: FormEvent) => {
    e.preventDefault();
    const anden = elegida?.andenes.find((a) => a.idAnden === idAnden);
    if (!elegida || !anden) return;
    setEnviando(true);
    try {
      const ok = await onAgregar({
        idAnden: anden.idAnden, numero: anden.numero, terminal: elegida.terminal, operacion: elegida.operacion,
        horaInicioProg: deInputFechaHora(inicio), horaFinProg: deInputFechaHora(fin),
      });
      if (ok) { setOrden(""); setIdAnden(""); }
    } finally {
      setEnviando(false);
    }
  };

  if (terminales.length === 0) {
    return <p className="nota">Todas las terminales de la ruta ya tienen andén.</p>;
  }

  const andenElegido = elegida?.andenes.find((x) => x.idAnden === idAnden);
  const lleno = andenElegido && ocupacion(andenElegido.reservas, inicio, fin) >= andenElegido.cupoMaximo;

  return (
    <form className="formulario formulario--linea" onSubmit={agregar}>
      <label className="campo campo--ancho">
        <span>Terminal</span>
        <select required value={orden} onChange={(e) => elegirTerminal(Number(e.target.value))}>
          <option value="" disabled>Elige una terminal</option>
          {terminales.map((t) => (
            <option key={t.orden} value={t.orden}>
              {t.terminal.ciudad}: {legible(t.operacion).toLowerCase()} a las {hora(aFecha(t.paso))}
            </option>
          ))}
        </select>
      </label>

      {elegida && (
        <>
          <label className="campo campo--ancho">
            <span>Andén de {legible(elegida.operacion).toLowerCase()} en {elegida.terminal.ciudad}</span>
            <select required value={idAnden} onChange={(e) => setIdAnden(Number(e.target.value))}>
              {elegida.andenes.map((a) => {
                const ocupados = ocupacion(a.reservas, inicio, fin);
                return (
                  <option key={a.idAnden} value={a.idAnden}>
                    Andén {a.numero}: {ocupados >= a.cupoMaximo ? "lleno" : `${ocupados} de ${a.cupoMaximo} ocupados`} en ese horario
                  </option>
                );
              })}
            </select>
          </label>
          <label className="campo">
            <span>Desde</span>
            <input required type="datetime-local" value={inicio} onChange={(e) => setInicio(e.target.value)} />
          </label>
          <label className="campo">
            <span>Hasta</span>
            <input required type="datetime-local" value={fin} onChange={(e) => setFin(e.target.value)} />
          </label>
          {lleno && <p className="nota nota--alerta campo--ancho">Ese andén está lleno en ese horario. La terminal rechazará la reserva.</p>}
          {elegida.andenes.length === 0 && (
            <p className="nota nota--alerta campo--ancho">{elegida.terminal.ciudad} no tiene andenes de {legible(elegida.operacion).toLowerCase()}.</p>
          )}
          <button className="boton" disabled={enviando || !idAnden}>{enviando ? "Agregando…" : textoBoton}</button>
        </>
      )}
    </form>
  );
}
