import type { Asiento } from "../api/types";

interface Props {
  asientos: Asiento[];
  ocupados: Set<number>;     // ocupados en el tramo elegido
  seleccionado: number | null;
  actual?: number;           // asiento que ya tiene el boleto (al cambiar)
  onElegir: (idAsiento: number) => void;
}

// Autobús 2 + 2 con pasillo. Los asientos ocupados se pueden elegir a propósito
// para ver cómo la base de datos rechaza la venta (trigger de traslape).
export function SeatMap({ asientos, ocupados, seleccionado, actual, onElegir }: Props) {
  const ordenados = [...asientos].sort((a, b) => a.numero - b.numero);
  const filas: Asiento[][] = [];
  for (let i = 0; i < ordenados.length; i += 4) filas.push(ordenados.slice(i, i + 4));

  const boton = (a: Asiento | undefined) => {
    if (!a) return <span className="asiento asiento--vacio" />;
    const ocupado = ocupados.has(a.idAsiento);
    const clases = [
      "asiento",
      ocupado ? "asiento--ocupado" : "",
      a.idAsiento === actual ? "asiento--actual" : "",
      a.idAsiento === seleccionado && a.idAsiento !== actual ? "asiento--elegido" : "",
    ].join(" ");
    return (
      <button
        type="button"
        className={clases}
        onClick={() => onElegir(a.idAsiento)}
        aria-pressed={a.idAsiento === seleccionado}
        aria-label={`Asiento ${a.numero}${a.idAsiento === actual ? ", tu asiento actual" : ""}${ocupado ? ", ocupado en este tramo" : ""}`}
      >
        {a.numero}
      </button>
    );
  };

  return (
    <div className="autobus">
      <div className="autobus__cuerpo">
      <div className="autobus__frente">Frente</div>
      <div className="autobus__asientos">
        {filas.map((f, i) => (
          <div className="autobus__fila" key={i}>
            {boton(f[0])}{boton(f[1])}
            <span className="autobus__pasillo" />
            {boton(f[2])}{boton(f[3])}
          </div>
        ))}
      </div>
      </div>
      <ul className="leyenda">
        <li><span className="asiento asiento--muestra" /> Libre</li>
        <li><span className="asiento asiento--muestra asiento--ocupado" /> Ocupado en tu tramo</li>
        {actual !== undefined && <li><span className="asiento asiento--muestra asiento--actual" /> Tu asiento actual</li>}
        <li><span className="asiento asiento--muestra asiento--elegido" /> Tu elección</li>
      </ul>
    </div>
  );
}
