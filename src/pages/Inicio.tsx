import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import { api } from "../api/rutamaya";
import type { Corrida, Terminal } from "../api/types";
import { RouteLine } from "../components/RouteLine";
import { Estado } from "../components/Estado";
import { Cargando, ErrorCarga, Vacio } from "../components/Mensajes";
import { useCatalogos } from "../state/catalogos";
import { useCarga } from "../state/useCarga";
import { navegar } from "../router";
import {
  SERVICIO, aFecha, diaISO, dinero, duracion, fechaLarga, folioANumero, hora, sumarMinutos,
} from "../utils/format";

interface Resultado {
  corrida: Corrida;
  ordenOrigen: number;
  ordenDestino: number;
  salida: Date;
  llegada: Date;
  minutos: number;
  intermedias: number;
  km: number;
}

export function Inicio() {
  const { catalogos } = useCatalogos();
  const corridas = useCarga(() => api.corridas(), []);

  // Terminales que aparecen en alguna ruta, sin repetir
  const terminales = useMemo(() => {
    const mapa = new Map<number, Terminal>();
    catalogos?.rutas.forEach((r) => r.escalas.forEach((e) => mapa.set(e.idTerminal, e.terminal)));
    return [...mapa.values()];
  }, [catalogos]);

  const [origen, setOrigen] = useState<number | "">("");
  const [destino, setDestino] = useState<number | "">("");
  const [fecha, setFecha] = useState("");
  const [folio, setFolio] = useState("");

  const idOrigen = origen || terminales[0]?.idTerminal;
  const idDestino = destino || terminales[terminales.length - 1]?.idTerminal;

  // Una corrida sirve si su ruta pasa por el origen y después por el destino
  const resultados = useMemo<Resultado[]>(() => {
    if (!corridas.datos || !idOrigen || !idDestino) return [];
    return corridas.datos.flatMap((c) => {
      const o = c.ruta.escalas.find((e) => e.idTerminal === idOrigen);
      const d = c.ruta.escalas.find((e) => e.idTerminal === idDestino);
      if (!o || !d || d.orden <= o.orden) return [];
      const salida = sumarMinutos(c.fechaHoraSalidaProg, o.minutosDesdeOrigen);
      if (fecha && diaISO(salida) !== fecha) return [];
      return [{
        corrida: c, ordenOrigen: o.orden, ordenDestino: d.orden, salida,
        llegada: sumarMinutos(c.fechaHoraSalidaProg, d.minutosDesdeOrigen),
        minutos: d.minutosDesdeOrigen - o.minutosDesdeOrigen,
        intermedias: d.orden - o.orden - 1,
        km: d.distanciaKm - o.distanciaKm,
      }];
    });
  }, [corridas.datos, idOrigen, idDestino, fecha]);

  // Agrupadas por día, como en un tablero de salidas
  const porDia = useMemo(() => {
    const grupos = new Map<string, Resultado[]>();
    resultados.forEach((r) => {
      const k = diaISO(r.salida);
      grupos.set(k, [...(grupos.get(k) ?? []), r]);
    });
    return [...grupos.entries()];
  }, [resultados]);

  const consultarFolio = (e: FormEvent) => {
    e.preventDefault();
    const n = folioANumero(folio);
    if (n) navegar(`/boleto/${n}`);
  };

  const ciudad = (id?: number) => terminales.find((t) => t.idTerminal === id)?.ciudad ?? "";

  return (
    <>
      <section className="hero">
        <div className="contenedor">
          <h1 className="hero__titulo">Viaja por el sureste, parada por parada</h1>
          <p className="hero__texto">Compra solo el tramo que necesitas entre {new Intl.ListFormat("es", { type: "conjunction" }).format(terminales.map((t) => t.ciudad)) || "nuestras terminales"}.</p>

          <form
            className="buscador"
            aria-label="Buscar viajes"
            onSubmit={(e) => { e.preventDefault(); document.getElementById("resultados")?.scrollIntoView({ behavior: "smooth" }); }}
          >
            <label className="campo">
              <span>Origen</span>
              <select value={idOrigen ?? ""} onChange={(e) => setOrigen(Number(e.target.value))}>
                {terminales.map((t) => <option key={t.idTerminal} value={t.idTerminal}>{t.ciudad}</option>)}
              </select>
            </label>
            <button
              type="button"
              className="buscador__invertir"
              aria-label="Invertir origen y destino"
              onClick={() => { setOrigen(idDestino ?? ""); setDestino(idOrigen ?? ""); }}
            >⇄</button>
            <label className="campo">
              <span>Destino</span>
              <select value={idDestino ?? ""} onChange={(e) => setDestino(Number(e.target.value))}>
                {terminales.map((t) => <option key={t.idTerminal} value={t.idTerminal}>{t.ciudad}</option>)}
              </select>
            </label>
            <label className="campo">
              <span>Fecha</span>
              <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
            </label>
            <button className="boton boton--maiz">Buscar viajes</button>
          </form>
        </div>
      </section>

      <div className="contenedor">
        <form className="consulta-folio" onSubmit={consultarFolio}>
          <label htmlFor="folio">¿Ya tienes boleto? Consulta, cambia tu asiento o documenta equipaje con tu folio.</label>
          <div className="consulta-folio__fila">
            <input id="folio" placeholder="RM-000001" value={folio} onChange={(e) => setFolio(e.target.value)} />
            <button className="boton boton--secundario" disabled={!folioANumero(folio)}>Consultar boleto</button>
          </div>
        </form>

        <section id="resultados" className="resultados" aria-live="polite">
          <h2 className="titulo-seccion">
            {ciudad(idOrigen)} a {ciudad(idDestino)}
          </h2>

          {corridas.cargando && <Cargando texto="Buscando corridas…" />}
          {corridas.error && <ErrorCarga mensaje={corridas.error} onReintentar={corridas.recargar} />}
          {!corridas.cargando && !corridas.error && resultados.length === 0 && (
            <Vacio>
              <p>No hay corridas de {ciudad(idOrigen)} a {ciudad(idDestino)}{fecha ? " en esa fecha" : ""}.</p>
              <p>Prueba otra fecha o programa una corrida desde <a href="#/terminal">Terminal</a>.</p>
            </Vacio>
          )}

          {porDia.map(([dia, lista]) => (
            <div key={dia} className="dia">
              <h3 className="dia__titulo">{fechaLarga(aFecha(dia))}</h3>
              <ul className="viajes">
                {lista.map((r) => {
                  const c = r.corrida;
                  const cancelada = c.estado === "CANCELADA" || c.estado === "FINALIZADA";
                  const desde = catalogos ? r.km * catalogos.tarifas.porKm[c.tipoServicio] : null;
                  return (
                    <li key={c.idCorrida} className={`viaje ${cancelada ? "viaje--inactivo" : ""}`}>
                      <div className="viaje__extremo">
                        <span className="viaje__hora">{hora(r.salida)}</span>
                        <span className="viaje__ciudad">{ciudad(idOrigen)}</span>
                      </div>
                      <div className="viaje__centro">
                        <span className="viaje__duracion">{duracion(r.minutos)}</span>
                        <RouteLine
                          escalas={c.ruta.escalas}
                          salida={c.fechaHoraSalidaProg}
                          desde={r.ordenOrigen}
                          hasta={r.ordenDestino}
                          etiquetas={false}
                        />
                        <span className="viaje__paradas">
                          {r.intermedias === 0 ? "Directo" : `${r.intermedias} ${r.intermedias === 1 ? "parada" : "paradas"} en el camino`}
                        </span>
                      </div>
                      <div className="viaje__extremo viaje__extremo--fin">
                        <span className="viaje__hora">{hora(r.llegada)}</span>
                        <span className="viaje__ciudad">{ciudad(idDestino)}</span>
                      </div>
                      <div className="viaje__compra">
                        <span className="viaje__servicio">{SERVICIO[c.tipoServicio]}</span>
                        {cancelada ? (
                          <Estado valor={c.estado} />
                        ) : (
                          <>
                            {desde !== null && <span className="precio">{dinero(desde)}</span>}
                            <a className="boton" href={`#/comprar/${c.idCorrida}?o=${r.ordenOrigen}&d=${r.ordenDestino}`}>
                              Elegir
                            </a>
                          </>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}
