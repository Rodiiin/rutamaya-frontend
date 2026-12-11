import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { api } from "../api/rutamaya";
import type { Corrida, Equipaje } from "../api/types";
import { RouteLine } from "../components/RouteLine";
import { SeatMap } from "../components/SeatMap";
import { Estado } from "../components/Estado";
import { Cargando, ErrorCarga, Vacio } from "../components/Mensajes";
import { useCatalogos } from "../state/catalogos";
import { useCarga } from "../state/useCarga";
import { useToast } from "../state/toast";
import { navegar } from "../router";
import {
  DESCUENTO, SERVICIO, aFecha, asientosOcupados, autobusActivo, dinero, escalaPorOrden,
  fechaHora, fechaLarga, folio, folioANumero, hora, sumarMinutos,
} from "../utils/format";

// Consulta por folio (GET /api/boletos/:id)
export function BuscarBoleto() {
  const [texto, setTexto] = useState("");
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const n = folioANumero(texto);
    if (n) navegar(`/boleto/${n}`);
  };
  return (
    <div className="contenedor pagina pagina--angosta">
      <h1 className="titulo-pagina">Consulta tu boleto</h1>
      <p className="subtitulo">Con el folio puedes cambiar de asiento o de tramo y documentar tu equipaje.</p>
      <form className="panel formulario" onSubmit={enviar}>
        <label className="campo">
          <span>Folio del boleto</span>
          <input autoFocus placeholder="RM-000001" value={texto} onChange={(e) => setTexto(e.target.value)} />
        </label>
        <button className="boton" disabled={!folioANumero(texto)}>Consultar boleto</button>
      </form>
    </div>
  );
}

export function Boleto({ idBoleto, desdeCorrida }: { idBoleto: number; desdeCorrida?: number }) {
  const carga = useCarga(() => api.boleto(idBoleto), [idBoleto]);
  const boleto = carga.datos;

  // La corrida completa trae los demás boletos: sirven para pintar los asientos ocupados
  const [corrida, setCorrida] = useState<Corrida | null>(null);
  const cargarCorrida = (id: number) => api.corrida(id).then((r) => setCorrida(r.data)).catch(() => setCorrida(null));
  useEffect(() => {
    if (boleto) void cargarCorrida(boleto.idCorrida);
  }, [boleto]);

  if (carga.cargando && !boleto) return <div className="contenedor pagina"><Cargando /></div>;
  if (carga.error || !boleto || !boleto.corrida) {
    return (
      <div className="contenedor pagina pagina--angosta">
        <ErrorCarga mensaje={carga.error ?? "Boleto no encontrado"} />
        <a className="volver" href="#/boleto">Buscar otro folio</a>
      </div>
    );
  }

  const c = boleto.corrida;
  const eo = escalaPorOrden(c, boleto.ordenEscalaOrigen);
  const ed = escalaPorOrden(c, boleto.ordenEscalaDestino);
  const activo = boleto.estado !== "CANCELADO";
  const corridaActiva = c.estado === "PROGRAMADA" || c.estado === "EN_CURSO";

  const recargarTodo = async () => {
    await carga.recargar();
    await cargarCorrida(boleto.idCorrida);
  };

  return (
    <div className="contenedor pagina">
      <nav className="regresos" aria-label="Regresar">
        {desdeCorrida && (
          <a className="volver" href={`#/terminal/corrida/${desdeCorrida}`}>Volver a la corrida #{desdeCorrida}</a>
        )}
        <a className="volver" href="#/boleto">Consultar otro folio</a>
      </nav>

      <article className="boleto">
        <header className="boleto__cabecera">
          <div>
            <p className="boleto__folio">Folio {folio(boleto.idBoleto)}</p>
            <h1 className="titulo-pagina">{eo?.terminal.ciudad} a {ed?.terminal.ciudad}</h1>
            <p className="subtitulo">{fechaLarga(aFecha(c.fechaHoraSalidaProg))}</p>
          </div>
          <Estado valor={boleto.estado} />
        </header>

        <RouteLine
          escalas={c.ruta.escalas}
          salida={c.fechaHoraSalidaProg}
          desde={boleto.ordenEscalaOrigen}
          hasta={boleto.ordenEscalaDestino}
        />

        <dl className="datos">
          <div><dt>Pasajero</dt><dd>{boleto.pasajero?.nombre} {boleto.pasajero?.apellido}</dd></div>
          <div><dt>Sale</dt><dd>{eo ? hora(sumarMinutos(c.fechaHoraSalidaProg, eo.minutosDesdeOrigen)) : ""}</dd></div>
          <div><dt>Llega</dt><dd>{ed ? hora(sumarMinutos(c.fechaHoraSalidaProg, ed.minutosDesdeOrigen)) : ""}</dd></div>
          <div><dt>Asiento</dt><dd className="datos__grande">{boleto.asiento?.numero}</dd></div>
          <div><dt>Servicio</dt><dd>{SERVICIO[c.tipoServicio]}</dd></div>
          <div><dt>Tarifa</dt><dd>{DESCUENTO[boleto.tipoDescuento]}</dd></div>
          <div><dt>Precio</dt><dd className="precio">{dinero(boleto.precio)}</dd></div>
          <div><dt>Autobús</dt><dd>{autobusActivo(c)?.numeroEconomico ?? "Liberado"}</dd></div>
        </dl>

        {!activo && (
          <p className="nota nota--alerta">
            Este boleto se canceló{boleto.fechaCancelacion ? ` el ${fechaHora(boleto.fechaCancelacion)}` : ""}
            {c.estado === "CANCELADA" ? " porque la corrida fue cancelada." : "."}
          </p>
        )}
      </article>

      <div className="columnas">
        {activo && corridaActiva && corrida && (
          <CambiarAsiento boletoId={boleto.idBoleto} corrida={corrida}
            actual={{ idAsiento: boleto.idAsiento, origen: boleto.ordenEscalaOrigen, destino: boleto.ordenEscalaDestino }}
            onCambio={recargarTodo} />
        )}
        <EquipajeBoleto
          boletoId={boleto.idBoleto}
          piezas={boleto.equipajes ?? []}
          puedeDocumentar={activo && corridaActiva}
          onCambio={recargarTodo}
        />
      </div>
    </div>
  );
}

// Endpoint 6: PATCH /api/boletos/:id/cambiar-asiento
function CambiarAsiento({ boletoId, corrida, actual, onCambio }: {
  boletoId: number;
  corrida: Corrida;
  actual: { idAsiento: number; origen: number; destino: number };
  onCambio: () => Promise<void>;
}) {
  const { catalogos } = useCatalogos();
  const toast = useToast();
  const [origen, setOrigen] = useState(actual.origen);
  const [destino, setDestino] = useState(actual.destino);
  const [idAsiento, setIdAsiento] = useState<number | null>(actual.idAsiento);
  const [enviando, setEnviando] = useState(false);

  const escalas = [...corrida.ruta.escalas].sort((a, b) => a.orden - b.orden);
  const idAutobus = autobusActivo(corrida)?.idAutobus;
  const asientos = catalogos?.autobuses.find((a) => a.idAutobus === idAutobus)?.asientos ?? [];
  const ocupados = useMemo(
    () => asientosOcupados(corrida.boletos ?? [], origen, destino, boletoId),
    [corrida, origen, destino, boletoId],
  );
  const sinCambios = idAsiento === actual.idAsiento && origen === actual.origen && destino === actual.destino;

  const guardar = async () => {
    if (!idAsiento) return;
    setEnviando(true);
    try {
      const r = await api.cambiarAsiento(boletoId, { idAsiento, ordenEscalaOrigen: origen, ordenEscalaDestino: destino });
      toast.exito(`${r.message}: asiento ${r.data.asiento?.numero}, ${dinero(r.data.precio)}`);
      await onCambio();
    } catch (e) {
      toast.error(e);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section className="panel formulario">
      <h2 className="titulo-seccion">Cambiar asiento o tramo</h2>
      <div className="fila-campos">
        <label className="campo">
          <span>Sube en</span>
          <select value={origen} onChange={(e) => setOrigen(Number(e.target.value))}>
            {escalas.slice(0, -1).map((e) => <option key={e.orden} value={e.orden}>{e.terminal.ciudad}</option>)}
          </select>
        </label>
        <label className="campo">
          <span>Baja en</span>
          <select value={destino} onChange={(e) => setDestino(Number(e.target.value))}>
            {escalas.filter((e) => e.orden > origen).map((e) => <option key={e.orden} value={e.orden}>{e.terminal.ciudad}</option>)}
          </select>
        </label>
      </div>
      <SeatMap asientos={asientos} ocupados={ocupados} seleccionado={idAsiento} actual={actual.idAsiento} onElegir={setIdAsiento} />
      {idAsiento !== null && ocupados.has(idAsiento) && (
        <p className="nota nota--alerta">Ese asiento está ocupado en parte del tramo. La terminal rechazará el cambio.</p>
      )}
      <button className="boton boton--inicio" disabled={sinCambios || enviando} onClick={guardar}>
        {enviando ? "Guardando…" : "Guardar cambio"}
      </button>
    </section>
  );
}

// Endpoint 7: POST /api/boletos/:id/equipaje
function EquipajeBoleto({ boletoId, piezas, puedeDocumentar, onCambio }: {
  boletoId: number;
  piezas: Equipaje[];
  puedeDocumentar: boolean;
  onCambio: () => Promise<void>;
}) {
  const toast = useToast();
  const [descripcion, setDescripcion] = useState("");
  const [peso, setPeso] = useState("");
  const [talon, setTalon] = useState("");
  const [enviando, setEnviando] = useState(false);

  const documentar = async (e: FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    try {
      const r = await api.documentarEquipaje(boletoId, {
        descripcion: descripcion.trim(),
        peso: Number(peso),
        ...(talon.trim() ? { talon: talon.trim() } : {}),
      });
      toast.exito(`Pieza documentada con el talón ${r.data.talon}`);
      setDescripcion(""); setPeso(""); setTalon("");
      await onCambio();
    } catch (err) {
      toast.error(err);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section className="panel">
      <h2 className="titulo-seccion">Equipaje en bodega</h2>
      {piezas.length === 0 ? (
        <Vacio><p>No hay piezas documentadas en este boleto.</p></Vacio>
      ) : (
        <ul className="piezas">
          {piezas.map((p) => (
            <li key={p.idEquipaje} className="pieza">
              <div className="pieza__talon" aria-label="Talón">{p.talon}</div>
              <div className="pieza__info">
                <strong>{p.descripcion}</strong>
                <span>{p.peso} kg</span>
              </div>
              <Estado valor={p.estado} />
            </li>
          ))}
        </ul>
      )}

      {puedeDocumentar && (
        <form className="formulario formulario--linea" onSubmit={documentar}>
          <label className="campo campo--ancho">
            <span>Descripción</span>
            <input required maxLength={120} placeholder="Maleta negra" value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />
          </label>
          <label className="campo">
            <span>Peso (kg)</span>
            <input required type="number" min="0.1" step="0.1" value={peso} onChange={(e) => setPeso(e.target.value)} />
          </label>
          <label className="campo">
            <span>Talón (opcional)</span>
            <input maxLength={20} placeholder="Se genera solo" value={talon} onChange={(e) => setTalon(e.target.value)} />
          </label>
          <button className="boton" disabled={enviando}>{enviando ? "Documentando…" : "Documentar pieza"}</button>
        </form>
      )}
    </section>
  );
}
