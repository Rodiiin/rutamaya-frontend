import { legible } from "../utils/format";

const NEGATIVOS = ["CANCELADA", "CANCELADO", "DEVOLUCION_PENDIENTE", "FUERA_DE_SERVICIO", "MALO"];
const NEUTROS = ["EN_TRANSITO", "EN_CURSO", "DESCARGADO", "LIBERADO", "LIBERADA", "FINALIZADA", "DETERIORADO"];

export function Estado({ valor }: { valor: string }) {
  const tono = NEGATIVOS.includes(valor) ? "negativo" : NEUTROS.includes(valor) ? "neutro" : "positivo";
  return <span className={`estado estado--${tono}`}>{legible(valor)}</span>;
}
