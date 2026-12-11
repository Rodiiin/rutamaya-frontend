import { Header } from "./components/Header";
import { ErrorCarga } from "./components/Mensajes";
import { useCatalogos } from "./state/catalogos";
import { useUbicacion } from "./router";
import { Inicio } from "./pages/Inicio";
import { Comprar } from "./pages/Comprar";
import { Boleto, BuscarBoleto } from "./pages/Boleto";
import { Terminal } from "./pages/Terminal";
import { CorridaDetalle } from "./pages/CorridaDetalle";
import { BuscarEquipaje, Equipaje } from "./pages/Equipaje";

function Pagina() {
  const { partes, query } = useUbicacion();
  const [seccion = "", a, b] = partes;
  const n = (v?: string) => Number(v);

  switch (seccion) {
    case "":
      return <Inicio />;
    case "comprar":
      return <Comprar key={a} idCorrida={n(a)} query={query} />;
    case "boleto":
      // ?corrida=N solo viene cuando se abrió desde la tabla de una corrida en Terminal
      return a ? <Boleto key={a} idBoleto={n(a)} desdeCorrida={Number(query.get("corrida")) || undefined} /> : <BuscarBoleto />;
    case "terminal":
      return a === "corrida" && b ? <CorridaDetalle key={b} idCorrida={n(b)} /> : <Terminal />;
    case "equipaje":
      return a ? <Equipaje key={a} idEquipaje={n(a)} /> : <BuscarEquipaje key={query.toString()} query={query} />;
    default:
      return (
        <div className="contenedor pagina">
          <h1 className="titulo-pagina">Esta página no existe</h1>
          <a href="#/">Ir a buscar viajes</a>
        </div>
      );
  }
}

export function App() {
  const { partes } = useUbicacion();
  const { error, recargar } = useCatalogos();
  const seccion = partes[0] === "comprar" ? "" : (partes[0] ?? "");

  return (
    <>
      <a className="saltar" href="#contenido" onClick={(e) => { e.preventDefault(); document.getElementById("contenido")?.focus(); }}>
        Ir al contenido
      </a>
      <Header seccion={seccion} />
      <main id="contenido" tabIndex={-1}>
        {error && (
          <div className="contenedor">
            <ErrorCarga mensaje={error} onReintentar={recargar} />
          </div>
        )}
        <Pagina />
      </main>
      <footer className="pie">
        <div className="contenedor">RutaMaya, terminal de autobuses del sureste. Proyecto de Administración de Bases de Datos.</div>
      </footer>
    </>
  );
}
