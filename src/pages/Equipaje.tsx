import { useState } from "react";
import type { FormEvent } from "react";
import { api } from "../api/rutamaya";
import type { Boleto, EstadoEquipaje } from "../api/types";
import { Estado } from "../components/Estado";
import { Cargando, ErrorCarga, Vacio } from "../components/Mensajes";
import { useCarga } from "../state/useCarga";
import { useToast } from "../state/toast";
import { navegar } from "../router";
import { fechaHora, folio, folioANumero, legible } from "../utils/format";

const ESTADOS: EstadoEquipaje[] = ["DOCUMENTADO", "EN_TRANSITO", "DESCARGADO", "ENTREGADO", "DEVOLUCION_PENDIENTE"];

// Buscar piezas por folio de boleto
export function BuscarEquipaje({ query }: { query: URLSearchParams }) {
  const toast = useToast();
  const [texto, setTexto] = useState(query.get("folio") ?? "");
  const [boleto, setBoleto] = useState<Boleto | null>(null);
  const [buscando, setBuscando] = useState(false);

  const buscar = async (e: FormEvent) => {
    e.preventDefault();
    const n = folioANumero(texto);
    if (!n) return;
    setBuscando(true);
    try {
      setBoleto((await api.boleto(n)).data);
    } catch (err) {
      setBoleto(null);
      toast.error(err);
    } finally {
      setBuscando(false);
    }
  };

  return (
    <div className="contenedor pagina pagina--angosta">
      <h1 className="titulo-pagina">Entrega de equipaje</h1>
      <p className="subtitulo">Busca las piezas con el folio del boleto del pasajero.</p>
      <form className="panel formulario formulario--linea" onSubmit={buscar}>
        <label className="campo campo--ancho">
          <span>Folio del boleto</span>
          <input autoFocus placeholder="RM-000001" value={texto} onChange={(e) => setTexto(e.target.value)} />
        </label>
        <button className="boton" disabled={!folioANumero(texto) || buscando}>{buscando ? "Buscando…" : "Buscar piezas"}</button>
      </form>

      {boleto && (
        <section className="panel">
          <h2 className="titulo-seccion">
            {folio(boleto.idBoleto)}, {boleto.pasajero?.nombre} {boleto.pasajero?.apellido}
          </h2>
          {!boleto.equipajes?.length ? <Vacio><p>Este boleto no tiene piezas documentadas.</p></Vacio> : (
            <ul className="lista">
              {boleto.equipajes.map((p) => (
                <li key={p.idEquipaje} className="lista__enlace" onClick={() => navegar(`/equipaje/${p.idEquipaje}`)}>
                  <div>
                    <a href={`#/equipaje/${p.idEquipaje}`}><strong>{p.descripcion}</strong></a>
                    <span>{p.peso} kg</span>
                  </div>
                  <Estado valor={p.estado} />
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}

// Endpoint 8: PATCH /api/equipaje/:id/estado (+ historial que escribe el trigger)
export function Equipaje({ idEquipaje }: { idEquipaje: number }) {
  const toast = useToast();
  const carga = useCarga(() => api.equipaje(idEquipaje), [idEquipaje]);
  const p = carga.datos;
  const [estado, setEstado] = useState<EstadoEquipaje | "">("");
  const [talon, setTalon] = useState("");
  const [observacion, setObservacion] = useState("");
  const [enviando, setEnviando] = useState(false);

  if (carga.cargando && !p) return <div className="contenedor pagina"><Cargando /></div>;
  if (carga.error || !p) return <div className="contenedor pagina"><ErrorCarga mensaje={carga.error ?? "Pieza no encontrada"} /></div>;

  const opciones = ESTADOS.filter((e) => e !== p.estado);
  const nuevo = estado || opciones[0];
  const entregado = p.estado === "ENTREGADO";

  const actualizar = async (e: FormEvent) => {
    e.preventDefault();
    if (!nuevo) return;
    setEnviando(true);
    try {
      const r = await api.cambiarEstadoEquipaje(idEquipaje, {
        estado: nuevo,
        ...(nuevo === "ENTREGADO" ? { talon } : {}),
        ...(observacion.trim() ? { observacion: observacion.trim() } : {}),
      });
      toast.exito(r.message);
      carga.setDatos(r.data);
      setEstado(""); setTalon(""); setObservacion("");
    } catch (err) {
      toast.error(err);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="contenedor pagina pagina--angosta">
      <a className="volver" href={`#/equipaje?folio=${p.idBoleto}`}>Piezas del boleto {folio(p.idBoleto)}</a>
      <header className="cabecera-detalle">
        <div>
          <h1 className="titulo-pagina">{p.descripcion}</h1>
          <p className="subtitulo">
            {p.peso} kg, pasajero {p.boleto?.pasajero?.nombre} {p.boleto?.pasajero?.apellido}
          </p>
        </div>
        <Estado valor={p.estado} />
      </header>

      {entregado ? (
        <p className="nota">Entregada el {p.fechaEntrega ? fechaHora(p.fechaEntrega) : ""}, con el talón validado.</p>
      ) : (
        <form className="panel formulario" onSubmit={actualizar}>
          <h2 className="titulo-seccion">Actualizar estado</h2>
          <label className="campo">
            <span>Nuevo estado</span>
            <select value={nuevo} onChange={(e) => setEstado(e.target.value as EstadoEquipaje)}>
              {opciones.map((o) => <option key={o} value={o}>{legible(o)}</option>)}
            </select>
          </label>
          {nuevo === "ENTREGADO" && (
            <label className="campo">
              <span>Talón que presenta el pasajero</span>
              <input value={talon} onChange={(e) => setTalon(e.target.value)} placeholder="RM-1-ABC123" />
            </label>
          )}
          <label className="campo">
            <span>Observación (opcional)</span>
            <input maxLength={120} value={observacion} onChange={(e) => setObservacion(e.target.value)} placeholder="Descargada en Valladolid" />
          </label>
          <button className="boton" disabled={enviando}>
            {enviando ? "Actualizando…" : nuevo === "ENTREGADO" ? "Validar talón y entregar" : `Marcar como ${legible(nuevo ?? "").toLowerCase()}`}
          </button>
        </form>
      )}

      <section className="panel">
        <h2 className="titulo-seccion">Historial</h2>
        {!p.historial?.length ? (
          <Vacio><p>Sin movimientos. Cada cambio de estado queda registrado aquí automáticamente.</p></Vacio>
        ) : (
          <ol className="historial">
            {p.historial.map((h) => (
              <li key={h.idHistorial} className="historial__paso">
                <span className="historial__punto" aria-hidden="true" />
                <div>
                  <p><strong>{legible(h.estadoNuevo)}</strong>{h.estadoAnterior ? `, antes ${legible(h.estadoAnterior).toLowerCase()}` : ""}</p>
                  <p className="historial__meta">{fechaHora(h.fechaCambio)}{h.observacion ? `. ${h.observacion}` : ""}</p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
