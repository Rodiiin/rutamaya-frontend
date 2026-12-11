import { useState } from "react";
import { api } from "../api/rutamaya";
import type { Corrida, RolConductor } from "../api/types";
import { SelectorConductor } from "../components/SelectorConductor";
import { SelectorAnden } from "../components/SelectorAnden";
import type { AndenElegido } from "../components/SelectorAnden";
import { RouteLine } from "../components/RouteLine";
import { Estado } from "../components/Estado";
import { Cargando, ErrorCarga, Vacio } from "../components/Mensajes";
import { useCatalogos } from "../state/catalogos";
import { useCarga } from "../state/useCarga";
import { useToast } from "../state/toast";
import {
  SERVICIO, aFecha, autobusActivo, dinero, escalaPorOrden, fechaHora,
  fechaLarga, folio, hora, legible,
} from "../utils/format";

interface Cambio { que: string; antes: string; despues: string }

// Compara la corrida antes y después de cancelarla para mostrar lo que hizo el trigger
function cambiosPorCancelacion(antes: Corrida, despues: Corrida): Cambio[] {
  const cambios: Cambio[] = [];
  const comparar = <T,>(lista1: T[] = [], lista2: T[] = [], id: (x: T) => number, estado: (x: T) => string, nombre: (x: T) => string) => {
    lista1.forEach((a) => {
      const d = lista2.find((x) => id(x) === id(a));
      if (d && estado(a) !== estado(d)) cambios.push({ que: nombre(d), antes: estado(a), despues: estado(d) });
    });
  };
  if (antes.estado !== despues.estado) cambios.push({ que: "Corrida", antes: antes.estado, despues: despues.estado });
  comparar(antes.boletos, despues.boletos, (b) => b.idBoleto, (b) => b.estado, (b) => `Boleto ${folio(b.idBoleto)}`);
  comparar(antes.asignacionesConductor, despues.asignacionesConductor, (a) => a.idAsignacionConductor, (a) => a.estadoAsignacion,
    (a) => `Conductor ${a.conductor.nombre} ${a.conductor.apellido}`);
  comparar(antes.asignacionesUnidad, despues.asignacionesUnidad, (a) => a.idAsignacionUnidad, (a) => a.estadoAsignacion,
    (a) => `Autobús ${a.autobus.numeroEconomico}`);
  comparar(antes.asignacionesAnden, despues.asignacionesAnden, (a) => a.idAsignacionAnden, (a) => a.estadoOcupacion,
    (a) => `Andén ${a.anden.numero} de ${a.anden.terminal.ciudad}`);
  const piezas = (c: Corrida) => (c.boletos ?? []).flatMap((b) => b.equipajes ?? []);
  comparar(piezas(antes), piezas(despues), (e) => e.idEquipaje, (e) => e.estado, (e) => `Equipaje ${e.talon}`);
  return cambios;
}

export function CorridaDetalle({ idCorrida }: { idCorrida: number }) {
  const carga = useCarga(() => api.corrida(idCorrida), [idCorrida]);
  const c = carga.datos;
  const [cambios, setCambios] = useState<Cambio[] | null>(null);

  if (carga.cargando && !c) return <div className="contenedor pagina"><Cargando /></div>;
  if (carga.error || !c) return <div className="contenedor pagina"><ErrorCarga mensaje={carga.error ?? "Corrida no encontrada"} /></div>;

  const operable = c.estado === "PROGRAMADA" || c.estado === "EN_CURSO";
  const ultima = [...c.ruta.escalas].sort((a, b) => b.orden - a.orden)[0];
  const recargar = async () => { await carga.recargar(); };

  return (
    <div className="contenedor pagina">
      <a className="volver" href="#/terminal">Todas las corridas</a>
      <header className="cabecera-detalle">
        <div>
          <p className="boleto__folio">Corrida #{c.idCorrida}</p>
          <h1 className="titulo-pagina">{c.ruta.nombre}</h1>
          <p className="subtitulo">
            {fechaLarga(aFecha(c.fechaHoraSalidaProg))}, {SERVICIO[c.tipoServicio]}, autobús {autobusActivo(c)?.numeroEconomico ?? "liberado"}
          </p>
        </div>
        <Estado valor={c.estado} />
      </header>

      <div className="panel panel--ruta">
        <RouteLine escalas={c.ruta.escalas} salida={c.fechaHoraSalidaProg} />
        <p className="nota">
          Sale {hora(aFecha(c.fechaHoraSalidaProg))} y llega a {ultima?.terminal.ciudad} {hora(aFecha(c.fechaHoraLlegadaProg))}
        </p>
      </div>

      {cambios && (
        <section className="panel panel--cambios" aria-live="polite">
          <h2 className="titulo-seccion">Lo que cambió la base de datos al cancelar</h2>
          {cambios.length === 0 ? <p>No había boletos, asignaciones ni equipaje activos.</p> : (
            <table className="tabla">
              <thead><tr><th>Registro</th><th>Antes</th><th>Ahora</th></tr></thead>
              <tbody>
                {cambios.map((x, i) => (
                  <tr key={i}><td>{x.que}</td><td><Estado valor={x.antes} /></td><td><Estado valor={x.despues} /></td></tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}

      <div className="columnas">
        <Conductores corrida={c} operable={operable} onCambio={recargar} />
        <Andenes corrida={c} operable={operable} onCambio={recargar} />
      </div>

      <Boletos corrida={c} />

      {operable && <Cancelar corrida={c} onCancelada={(antes, despues) => { carga.setDatos(despues); setCambios(cambiosPorCancelacion(antes, despues)); }} />}
    </div>
  );
}

// Endpoint 3: POST /api/corridas/:id/asignar-conductor
function Conductores({ corrida, operable, onCambio }: { corrida: Corrida; operable: boolean; onCambio: () => Promise<void> }) {
  const { catalogos } = useCatalogos();
  const toast = useToast();
  const [quitando, setQuitando] = useState<number | null>(null);
  const asignaciones = corrida.asignacionesConductor ?? [];

  const quitar = async (idAsignacionConductor: number) => {
    setQuitando(idAsignacionConductor);
    try {
      const r = await api.quitarConductor(corrida.idCorrida, idAsignacionConductor);
      toast.exito(`${r.message}: ${r.data.conductor.nombre} ${r.data.conductor.apellido}`);
      await onCambio();
    } catch (err) {
      toast.error(err);
    } finally {
      setQuitando(null);
    }
  };

  const asignar = async (c: { idConductor: number; rol: RolConductor }) => {
    try {
      const r = await api.asignarConductor(corrida.idCorrida, c);
      toast.exito(`${r.message}: ${r.data.conductor.nombre} ${r.data.conductor.apellido}`);
      await onCambio();
      return true;
    } catch (err) {
      toast.error(err);
      return false;
    }
  };

  return (
    <section className="panel">
      <h2 className="titulo-seccion">Conductores</h2>
      {asignaciones.length === 0 ? <Vacio><p>Sin conductores asignados.</p></Vacio> : (
        <ul className="lista">
          {asignaciones.map((a) => (
            <li key={a.idAsignacionConductor}>
              <div>
                <strong>{a.conductor.nombre} {a.conductor.apellido}</strong>
                <span>{legible(a.rol)}, licencia {a.conductor.numeroLicencia}</span>
              </div>
              <div className="lista__acciones">
                <Estado valor={a.estadoAsignacion} />
                {operable && a.estadoAsignacion === "ASIGNADA" && (
                  <button
                    type="button"
                    className="boton-texto"
                    disabled={quitando === a.idAsignacionConductor}
                    onClick={() => quitar(a.idAsignacionConductor)}
                  >
                    {quitando === a.idAsignacionConductor ? "Quitando…" : "Quitar conductor"}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {operable && <SelectorConductor conductores={catalogos?.conductores ?? []} textoBoton="Asignar conductor" onAgregar={asignar} />}
    </section>
  );
}

// Endpoint 4: POST /api/corridas/:id/asignar-anden (+ cancelar una reserva hecha por error)
function Andenes({ corrida, operable, onCambio }: { corrida: Corrida; operable: boolean; onCambio: () => Promise<void> }) {
  const toast = useToast();
  const disponibilidad = useCarga(() => api.andenesDisponibles(corrida.idCorrida), [corrida]);
  const [cancelando, setCancelando] = useState<number | null>(null);
  const asignaciones = corrida.asignacionesAnden ?? [];
  const pendientes = (disponibilidad.datos ?? []).filter((t) => !t.reservaActual);

  const reservar = async (a: AndenElegido) => {
    try {
      const r = await api.asignarAnden(corrida.idCorrida, { idAnden: a.idAnden, horaInicioProg: a.horaInicioProg, horaFinProg: a.horaFinProg });
      toast.exito(`${r.message}: andén ${r.data.anden.numero} de ${r.data.anden.terminal.ciudad}`);
      await onCambio();
      return true;
    } catch (err) {
      toast.error(err);
      void disponibilidad.recargar();
      return false;
    }
  };

  const cancelarReserva = async (idAsignacionAnden: number) => {
    setCancelando(idAsignacionAnden);
    try {
      const r = await api.cancelarAnden(corrida.idCorrida, idAsignacionAnden);
      toast.exito(`${r.message}: andén ${r.data.anden.numero} de ${r.data.anden.terminal.ciudad}`);
      await onCambio();
    } catch (err) {
      toast.error(err);
    } finally {
      setCancelando(null);
    }
  };

  return (
    <section className="panel">
      <h2 className="titulo-seccion">Andenes</h2>
      {asignaciones.length === 0 ? <Vacio><p>Sin andenes reservados.</p></Vacio> : (
        <ul className="lista">
          {asignaciones.map((a) => (
            <li key={a.idAsignacionAnden}>
              <div>
                <strong>Andén {a.anden.numero}, {a.anden.terminal.ciudad}</strong>
                <span>{legible(a.anden.tipoOperacion)}, {hora(aFecha(a.horaInicioProg))} a {hora(aFecha(a.horaFinProg))}</span>
              </div>
              <div className="lista__acciones">
                <Estado valor={a.estadoOcupacion} />
                {operable && a.estadoOcupacion === "PROGRAMADA" && (
                  <button
                    type="button"
                    className="boton-texto"
                    disabled={cancelando === a.idAsignacionAnden}
                    onClick={() => cancelarReserva(a.idAsignacionAnden)}
                  >
                    {cancelando === a.idAsignacionAnden ? "Cancelando…" : "Cancelar reserva"}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {operable && disponibilidad.cargando && !disponibilidad.datos && <Cargando texto="Consultando andenes…" />}
      {operable && disponibilidad.error && (
        <ErrorCarga
          mensaje={`No se pudo consultar la disponibilidad de andenes: ${disponibilidad.error}`}
          onReintentar={disponibilidad.recargar}
        />
      )}
      {operable && disponibilidad.datos && <SelectorAnden terminales={pendientes} textoBoton="Reservar andén" onAgregar={reservar} />}
    </section>
  );
}

function Boletos({ corrida }: { corrida: Corrida }) {
  const boletos = corrida.boletos ?? [];
  return (
    <section className="panel">
      <h2 className="titulo-seccion">Boletos vendidos</h2>
      {boletos.length === 0 ? <Vacio><p>Aún no se vende ningún boleto. <a href="#/">Compra uno desde Viajar</a>.</p></Vacio> : (
        <div className="tabla-scroll">
          <table className="tabla">
            <thead>
              <tr><th>Folio</th><th>Pasajero</th><th>Asiento</th><th>Tramo</th><th>Precio</th><th>Equipaje</th><th>Estado</th></tr>
            </thead>
            <tbody>
              {boletos.map((b) => (
                <tr key={b.idBoleto}>
                  <td><a href={`#/boleto/${b.idBoleto}?corrida=${corrida.idCorrida}`}>{folio(b.idBoleto)}</a></td>
                  <td>{b.pasajero?.nombre} {b.pasajero?.apellido}</td>
                  <td>{b.asiento?.numero}</td>
                  <td>{escalaPorOrden(corrida, b.ordenEscalaOrigen)?.terminal.ciudad} a {escalaPorOrden(corrida, b.ordenEscalaDestino)?.terminal.ciudad}</td>
                  <td>{dinero(b.precio)}</td>
                  <td>{b.equipajes?.length ? `${b.equipajes.length} ${b.equipajes.length === 1 ? "pieza" : "piezas"}` : "Sin piezas"}</td>
                  <td><Estado valor={b.estado} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

// Endpoint 2: PATCH /api/corridas/:id/cancelar
function Cancelar({ corrida, onCancelada }: { corrida: Corrida; onCancelada: (antes: Corrida, despues: Corrida) => void }) {
  const toast = useToast();
  const [confirmando, setConfirmando] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const cancelar = async () => {
    setEnviando(true);
    try {
      const r = await api.cancelarCorrida(corrida.idCorrida);
      toast.exito("Corrida cancelada");
      onCancelada(corrida, r.data);
    } catch (err) {
      toast.error(err);
    } finally {
      setEnviando(false);
      setConfirmando(false);
    }
  };

  return (
    <section className="panel panel--peligro">
      <h2 className="titulo-seccion">Cancelar corrida</h2>
      <p>
        Se cancelan los boletos activos, se liberan el autobús, los conductores y los andenes,
        y el equipaje documentado queda pendiente de devolución. Esta acción no se puede deshacer.
      </p>
      {confirmando ? (
        <div className="acciones">
          <button className="boton boton--peligro" disabled={enviando} onClick={cancelar}>
            {enviando ? "Cancelando…" : `Sí, cancelar la corrida del ${fechaHora(corrida.fechaHoraSalidaProg)}`}
          </button>
          <button className="boton boton--secundario" onClick={() => setConfirmando(false)}>No cancelar</button>
        </div>
      ) : (
        <button className="boton boton--peligro-borde" onClick={() => setConfirmando(true)}>Cancelar corrida</button>
      )}
    </section>
  );
}
