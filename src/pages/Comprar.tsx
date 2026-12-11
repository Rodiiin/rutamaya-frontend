import { useEffect, useMemo, useState } from "react";
import { api } from "../api/rutamaya";
import type { TipoDescuento } from "../api/types";
import { RouteLine } from "../components/RouteLine";
import { SeatMap } from "../components/SeatMap";
import { Cargando, ErrorCarga } from "../components/Mensajes";
import { useCatalogos } from "../state/catalogos";
import { useCarga } from "../state/useCarga";
import { useToast } from "../state/toast";
import { navegar } from "../router";
import {
  DESCUENTO, SERVICIO, asientosOcupados, autobusActivo, dinero, escalaPorOrden, fechaLarga, aFecha,
} from "../utils/format";

// Endpoint 5: POST /api/boletos
export function Comprar({ idCorrida, query }: { idCorrida: number; query: URLSearchParams }) {
  const { catalogos } = useCatalogos();
  const toast = useToast();
  const carga = useCarga(() => api.corrida(idCorrida), [idCorrida]);
  const corrida = carga.datos;

  const [origen, setOrigen] = useState(Number(query.get("o")) || 1);
  const [destino, setDestino] = useState(Number(query.get("d")) || 2);
  const [idPasajero, setIdPasajero] = useState<number | "">("");
  const [descuento, setDescuento] = useState<TipoDescuento>("NINGUNO");
  const [idAsiento, setIdAsiento] = useState<number | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (catalogos && idPasajero === "") setIdPasajero(catalogos.pasajeros[0]?.idPasajero ?? "");
  }, [catalogos, idPasajero]);

  const autobus = corrida ? autobusActivo(corrida) : undefined;
  const asientos = catalogos?.autobuses.find((a) => a.idAutobus === autobus?.idAutobus)?.asientos ?? [];
  const ocupados = useMemo(
    () => asientosOcupados(corrida?.boletos ?? [], origen, destino),
    [corrida, origen, destino],
  );

  if (carga.cargando && !corrida) return <div className="contenedor pagina"><Cargando /></div>;
  if (carga.error || !corrida) return <div className="contenedor pagina"><ErrorCarga mensaje={carga.error ?? "Corrida no encontrada"} /></div>;

  const escalas = [...corrida.ruta.escalas].sort((a, b) => a.orden - b.orden);
  const eo = escalaPorOrden(corrida, origen);
  const ed = escalaPorOrden(corrida, destino);
  const km = eo && ed ? ed.distanciaKm - eo.distanciaKm : 0;
  const precio = catalogos && km > 0
    ? km * catalogos.tarifas.porKm[corrida.tipoServicio] * (1 - catalogos.tarifas.descuentos[descuento])
    : null;
  const asiento = asientos.find((a) => a.idAsiento === idAsiento);

  const comprar = async () => {
    if (!idAsiento || !idPasajero) return;
    setEnviando(true);
    try {
      const r = await api.venderBoleto({
        idCorrida, idPasajero, idAsiento, ordenEscalaOrigen: origen, ordenEscalaDestino: destino, tipoDescuento: descuento,
      });
      toast.exito(r.message);
      navegar(`/boleto/${r.data.idBoleto}`);
    } catch (e) {
      toast.error(e);
      void carga.recargar();
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="contenedor pagina">
      <a className="volver" href="#/">Volver a los resultados</a>
      <h1 className="titulo-pagina">{eo?.terminal.ciudad} a {ed?.terminal.ciudad}</h1>
      <p className="subtitulo">
        {fechaLarga(aFecha(corrida.fechaHoraSalidaProg))}, {SERVICIO[corrida.tipoServicio]}, autobús {autobus?.numeroEconomico ?? "sin asignar"}
      </p>

      <div className="panel panel--ruta">
        <RouteLine escalas={escalas} salida={corrida.fechaHoraSalidaProg} desde={origen} hasta={destino} />
      </div>

      <div className="compra">
        <div className="compra__datos">
          <fieldset className="grupo">
            <legend>Tramo</legend>
            <div className="fila-campos">
              <label className="campo">
                <span>Sube en</span>
                <select value={origen} onChange={(e) => { setOrigen(Number(e.target.value)); setIdAsiento(null); }}>
                  {escalas.slice(0, -1).map((e) => <option key={e.orden} value={e.orden}>{e.terminal.ciudad}</option>)}
                </select>
              </label>
              <label className="campo">
                <span>Baja en</span>
                <select value={destino} onChange={(e) => { setDestino(Number(e.target.value)); setIdAsiento(null); }}>
                  {escalas.filter((e) => e.orden > origen).map((e) => <option key={e.orden} value={e.orden}>{e.terminal.ciudad}</option>)}
                </select>
              </label>
            </div>
          </fieldset>

          <fieldset className="grupo">
            <legend>Pasajero</legend>
            <label className="campo">
              <span>Nombre</span>
              <select value={idPasajero} onChange={(e) => setIdPasajero(Number(e.target.value))}>
                {catalogos?.pasajeros.map((p) => (
                  <option key={p.idPasajero} value={p.idPasajero}>{p.nombre} {p.apellido}</option>
                ))}
              </select>
            </label>
            <div className="opciones" role="radiogroup" aria-label="Tarifa">
              {(Object.keys(DESCUENTO) as TipoDescuento[]).map((d) => (
                <label key={d} className={`opcion ${descuento === d ? "opcion--activa" : ""}`}>
                  <input type="radio" name="descuento" checked={descuento === d} onChange={() => setDescuento(d)} />
                  {DESCUENTO[d]}
                  {catalogos && catalogos.tarifas.descuentos[d] > 0 && (
                    <small>−{Math.round(catalogos.tarifas.descuentos[d] * 100)} %</small>
                  )}
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <fieldset className="grupo compra__asientos">
          <legend>Asiento</legend>
          {asientos.length ? (
            <SeatMap asientos={asientos} ocupados={ocupados} seleccionado={idAsiento} onElegir={setIdAsiento} />
          ) : (
            <p>Esta corrida aún no tiene autobús asignado.</p>
          )}
        </fieldset>

        <aside className="resumen">
          <dl>
            <div><dt>Tramo</dt><dd>{eo?.terminal.ciudad} a {ed?.terminal.ciudad}, {km} km</dd></div>
            <div><dt>Asiento</dt><dd>{asiento ? asiento.numero : "Elige uno en el mapa"}</dd></div>
            <div><dt>Tarifa</dt><dd>{DESCUENTO[descuento]}</dd></div>
          </dl>
          {asiento && ocupados.has(asiento.idAsiento) && (
            <p className="nota nota--alerta">Este asiento ya está vendido en parte de tu tramo. La terminal rechazará la compra.</p>
          )}
          <p className="resumen__total">
            <span>Total</span>
            <span className="precio precio--grande">{precio !== null ? dinero(precio) : "—"}</span>
          </p>
          <button className="boton boton--maiz boton--ancho" disabled={!idAsiento || !idPasajero || enviando} onClick={comprar}>
            {enviando ? "Comprando…" : "Comprar boleto"}
          </button>
          <p className="nota">El precio final lo calcula la terminal con la distancia del tramo y tu tarifa.</p>
        </aside>
      </div>
    </div>
  );
}
