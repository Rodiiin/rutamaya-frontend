import type { Boleto, Corrida, Escala, EstadoBoleto, TipoDescuento, TipoServicio } from "../api/types";

// Los TIMESTAMP llegan como texto "YYYY-MM-DD HH:mm:ss" (hora local de la terminal)
export function aFecha(ts: string): Date {
  const [f = "", h = "00:00"] = ts.replace("T", " ").split(" ");
  const [y, m, d] = f.split("-").map(Number);
  const [hh, mm] = h.split(":").map(Number);
  return new Date(y!, (m ?? 1) - 1, d ?? 1, hh ?? 0, mm ?? 0);
}

export const sumarMinutos = (ts: string, min: number) => new Date(aFecha(ts).getTime() + min * 60_000);

const dos = (n: number) => String(n).padStart(2, "0");

export const hora = (f: Date) => `${dos(f.getHours())}:${dos(f.getMinutes())}`;

export const fechaLarga = (f: Date) =>
  f.toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long" });

export const fechaCorta = (f: Date) =>
  f.toLocaleDateString("es-MX", { weekday: "short", day: "numeric", month: "short" });

export const fechaHora = (ts: string) => `${fechaCorta(aFecha(ts))}, ${hora(aFecha(ts))}`;

// "YYYY-MM-DD" para comparar fechas e inputs type=date
export const diaISO = (f: Date) => `${f.getFullYear()}-${dos(f.getMonth() + 1)}-${dos(f.getDate())}`;

// input type=datetime-local → "YYYY-MM-DD HH:mm" (formato que acepta la API)
export const deInputFechaHora = (v: string) => v.replace("T", " ");

export const duracion = (min: number) => {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h} h${m ? ` ${m} min` : ""}` : `${m} min`;
};

export const dinero = (n: number) =>
  n.toLocaleString("es-MX", { style: "currency", currency: "MXN" });

export const folio = (id: number) => `RM-${String(id).padStart(6, "0")}`;

// Acepta "RM-000012", "rm12" o "12"
export const folioANumero = (texto: string): number | null => {
  const n = Number(texto.replace(/[^0-9]/g, ""));
  return Number.isInteger(n) && n > 0 ? n : null;
};

export const SERVICIO: Record<TipoServicio, string> = {
  ECONOMICO: "Económico",
  PRIMERA_CLASE: "Primera clase",
  EJECUTIVO: "Ejecutivo",
};

export const DESCUENTO: Record<TipoDescuento, string> = {
  NINGUNO: "Adulto",
  ESTUDIANTE: "Estudiante",
  INAPAM: "INAPAM",
  MENOR: "Menor de edad",
  VIAJE_REDONDO: "Viaje redondo",
};

// Texto legible para cualquier valor de enum: "EN_TRANSITO" → "En tránsito"
const LEGIBLE: Record<string, string> = {
  PROGRAMADA: "Programada", EN_CURSO: "En curso", FINALIZADA: "Finalizada", CANCELADA: "Cancelada",
  EMITIDO: "Emitido", CONFIRMADO: "Confirmado", CANCELADO: "Cancelado",
  ASIGNADA: "Asignado", LIBERADO: "Liberado", OCUPADA: "Ocupado", LIBERADA: "Liberado",
  DOCUMENTADO: "Documentado", EN_TRANSITO: "En tránsito", DESCARGADO: "Descargado",
  ENTREGADO: "Entregado", DEVOLUCION_PENDIENTE: "Devolución pendiente",
  TITULAR: "Titular", RELEVO: "Relevo", ABORDAJE: "Abordaje", DESCENSO: "Descenso", ESCALA: "Escala",
  EXCELENTE: "Excelente", BUENO: "Bueno", DETERIORADO: "Deteriorado", MALO: "Malo", FUERA_DE_SERVICIO: "Fuera de servicio",
};
export const legible = (v: string) => LEGIBLE[v] ?? v;

// ---- Reglas de dominio que usa la interfaz ----

export const escalaPorOrden = (c: Corrida, orden: number): Escala | undefined =>
  c.ruta.escalas.find((e) => e.orden === orden);

export const BOLETO_ACTIVO: EstadoBoleto[] = ["EMITIDO", "CONFIRMADO"];

// Misma regla que el trigger: dos tramos chocan si origen < otroDestino y destino > otroOrigen
export const tramosSeCruzan = (o1: number, d1: number, o2: number, d2: number) => o1 < d2 && d1 > o2;

export const asientosOcupados = (boletos: Boleto[], origen: number, destino: number, excepto?: number) =>
  new Set(
    boletos
      .filter((b) => BOLETO_ACTIVO.includes(b.estado) && b.idBoleto !== excepto)
      .filter((b) => tramosSeCruzan(origen, destino, b.ordenEscalaOrigen, b.ordenEscalaDestino))
      .map((b) => b.idAsiento),
  );

export const autobusActivo = (c: Corrida) =>
  c.asignacionesUnidad?.find((a) => a.estadoAsignacion === "ASIGNADA")?.autobus;
