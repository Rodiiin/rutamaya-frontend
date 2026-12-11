import { useState } from "react";
import type { FormEvent } from "react";
import { api } from "../api/rutamaya";
import type { TipoServicio } from "../api/types";
import { Estado } from "../components/Estado";
import { Cargando, ErrorCarga, Vacio } from "../components/Mensajes";
import { useCatalogos } from "../state/catalogos";
import { useCarga } from "../state/useCarga";
import { useToast } from "../state/toast";
import { navegar } from "../router";
import { SERVICIO, autobusActivo, deInputFechaHora, fechaCorta, fechaHora, hora, legible, sumarMinutos } from "../utils/format";

// Lista de corridas + endpoint 1 (POST /api/corridas)
type Orden = "numero" | "salida";

// El último orden elegido se recuerda en este navegador
const CLAVE_ORDEN = "rutamaya.ordenCorridas";
const leerOrden = (): Orden => {
  try {
    return localStorage.getItem(CLAVE_ORDEN) === "salida" ? "salida" : "numero";
  } catch {
    return "numero";
  }
};

export function Terminal() {
  const corridas = useCarga(() => api.corridas(), []);
  const [orden, setOrdenEstado] = useState<Orden>(leerOrden);
  const setOrden = (o: Orden) => {
    setOrdenEstado(o);
    try {
      localStorage.setItem(CLAVE_ORDEN, o);
    } catch {
      // sin almacenamiento disponible: solo dura mientras la página esté abierta
    }
  };

  // Las fechas vienen como "YYYY-MM-DD HH:mm:ss", así que se pueden comparar como texto
  const ordenadas = [...(corridas.datos ?? [])].sort((x, y) =>
    orden === "numero"
      ? x.idCorrida - y.idCorrida
      : x.fechaHoraSalidaProg.localeCompare(y.fechaHoraSalidaProg) || x.idCorrida - y.idCorrida,
  );

  return (
    <div className="contenedor pagina">
      <h1 className="titulo-pagina">Operación de la terminal</h1>
      <p className="subtitulo">Programa corridas y asígnales conductores y andenes.</p>

      <div className="columnas columnas--lateral">
        <section className="panel">
          <div className="encabezado-panel">
            <h2 className="titulo-seccion">Corridas</h2>
            <div className="opciones opciones--compactas" role="radiogroup" aria-label="Ordenar corridas por">
              <span className="opciones__etiqueta">Ordenar por</span>
              {([["numero", "Número"], ["salida", "Salida"]] as const).map(([valor, texto]) => (
                <label key={valor} className={`opcion ${orden === valor ? "opcion--activa" : ""}`}>
                  <input type="radio" name="orden-corridas" checked={orden === valor} onChange={() => setOrden(valor)} />
                  {texto}
                </label>
              ))}
            </div>
          </div>
          {corridas.cargando && <Cargando />}
          {corridas.error && <ErrorCarga mensaje={corridas.error} onReintentar={corridas.recargar} />}
          {corridas.datos?.length === 0 && <Vacio><p>Todavía no hay corridas. Programa la primera con el formulario.</p></Vacio>}
          {!!corridas.datos?.length && (
            <div className="tabla-scroll">
              <table className="tabla">
                <thead>
                  <tr><th>#</th><th>Salida</th><th>Ruta</th><th>Servicio</th><th>Autobús</th><th>Estado</th></tr>
                </thead>
                <tbody>
                  {ordenadas.map((c) => (
                    <tr key={c.idCorrida} onClick={() => navegar(`/terminal/corrida/${c.idCorrida}`)} className="tabla__fila-enlace">
                      <td><strong>#{c.idCorrida}</strong></td>
                      <td><a href={`#/terminal/corrida/${c.idCorrida}`}>{fechaHora(c.fechaHoraSalidaProg)}</a></td>
                      <td className="tabla__texto">{c.ruta.nombre}</td>
                      <td>{SERVICIO[c.tipoServicio]}</td>
                      <td>{autobusActivo(c)?.numeroEconomico ?? "Liberado"}</td>
                      <td><Estado valor={c.estado} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <ProgramarCorrida />
      </div>
    </div>
  );
}

function ProgramarCorrida() {
  const { catalogos } = useCatalogos();
  const toast = useToast();
  const [idRuta, setIdRuta] = useState<number | "">("");
  const [idAutobus, setIdAutobus] = useState<number | "">("");
  const [servicio, setServicio] = useState<TipoServicio>("ECONOMICO");
  const [salida, setSalida] = useState("");
  const [enviando, setEnviando] = useState(false);

  const ruta = catalogos?.rutas.find((r) => r.idRuta === (idRuta || catalogos.rutas[0]?.idRuta));
  const minutos = ruta ? Math.max(...ruta.escalas.map((e) => e.minutosDesdeOrigen)) : 0;
  const llegada = salida ? sumarMinutos(deInputFechaHora(salida), minutos) : null;

  const programar = async (e: FormEvent) => {
    e.preventDefault();
    if (!ruta) return;
    setEnviando(true);
    try {
      const r = await api.crearCorrida({
        idRuta: ruta.idRuta,
        idAutobus: Number(idAutobus || catalogos?.autobuses[0]?.idAutobus),
        tipoServicio: servicio,
        fechaHoraSalidaProg: deInputFechaHora(salida),
      });
      toast.exito(r.message);
      navegar(`/terminal/corrida/${r.data.idCorrida}`);
    } catch (err) {
      toast.error(err);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form className="panel formulario" onSubmit={programar}>
      <h2 className="titulo-seccion">Programar corrida</h2>
      <label className="campo">
        <span>Ruta</span>
        <select value={ruta?.idRuta ?? ""} onChange={(e) => setIdRuta(Number(e.target.value))}>
          {catalogos?.rutas.map((r) => <option key={r.idRuta} value={r.idRuta}>{r.nombre}</option>)}
        </select>
      </label>
      <label className="campo">
        <span>Autobús</span>
        <select value={idAutobus || catalogos?.autobuses[0]?.idAutobus || ""} onChange={(e) => setIdAutobus(Number(e.target.value))}>
          {catalogos?.autobuses.map((a) => (
            <option key={a.idAutobus} value={a.idAutobus}>
              {a.numeroEconomico} ({legible(a.estadoMantenimiento).toLowerCase()})
            </option>
          ))}
        </select>
      </label>
      <label className="campo">
        <span>Servicio</span>
        <select value={servicio} onChange={(e) => setServicio(e.target.value as TipoServicio)}>
          {(Object.keys(SERVICIO) as TipoServicio[]).map((s) => <option key={s} value={s}>{SERVICIO[s]}</option>)}
        </select>
      </label>
      <label className="campo">
        <span>Salida</span>
        <input required type="datetime-local" value={salida} onChange={(e) => setSalida(e.target.value)} />
      </label>
      {llegada && (
        <p className="nota">Llegada a {ruta?.escalas.at(-1)?.terminal.ciudad}: {fechaCorta(llegada)}, {hora(llegada)}</p>
      )}
      <button className="boton" disabled={enviando || !salida}>{enviando ? "Programando…" : "Programar corrida"}</button>
    </form>
  );
}
