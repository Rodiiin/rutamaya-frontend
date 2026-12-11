import type { Escala } from "../api/types";
import { hora, sumarMinutos } from "../utils/format";

interface Props {
  escalas: Escala[];
  salida: string;            // salida programada de la corrida (escala 1)
  desde?: number;            // orden donde sube el pasajero
  hasta?: number;            // orden donde baja
  etiquetas?: boolean;       // ciudad y hora bajo cada parada
}

// Elemento distintivo de la interfaz: la ruta como secuencia ordenada de escalas.
// El tramo del pasajero (desde → hasta) va en verde; el resto de la ruta, en gris.
export function RouteLine({ escalas, salida, desde, hasta, etiquetas = true }: Props) {
  const ordenadas = [...escalas].sort((a, b) => a.orden - b.orden);
  const ini = desde ?? 1;
  const fin = hasta ?? ordenadas.length;

  return (
    <ol className={`ruta ${etiquetas ? "" : "ruta--compacta"}`} aria-label="Escalas de la ruta">
      {ordenadas.map((e, i) => {
        const enTramo = e.orden >= ini && e.orden <= fin;
        const extremo = e.orden === ini || e.orden === fin;
        const tramoSiguiente = e.orden >= ini && e.orden < fin;
        return (
          <li
            key={e.idEscala}
            className={[
              "ruta__parada",
              enTramo ? "ruta__parada--tramo" : "",
              extremo ? "ruta__parada--extremo" : "",
              i < ordenadas.length - 1 && tramoSiguiente ? "ruta__parada--sigue" : "",
            ].join(" ")}
          >
            <span className="ruta__punto" aria-hidden="true" />
            {etiquetas && (
              <span className="ruta__texto">
                <span className="ruta__ciudad">{e.terminal.ciudad}</span>
                <span className="ruta__hora">{hora(sumarMinutos(salida, e.minutosDesdeOrigen))}</span>
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
