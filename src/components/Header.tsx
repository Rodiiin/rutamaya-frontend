const ENLACES = [
  { ruta: "", texto: "Viajar" },
  { ruta: "boleto", texto: "Mi boleto" },
  { ruta: "terminal", texto: "Terminal" },
  { ruta: "equipaje", texto: "Equipaje" },
];

export function Logo() {
  // Marca: pirámide escalonada, en referencia a la arquitectura maya
  return (
    <a href="#/" className="logo" aria-label="RutaMaya, inicio">
      <svg viewBox="0 0 32 28" width="30" height="26" aria-hidden="true">
        <rect x="11" y="0" width="10" height="6" />
        <rect x="7" y="7" width="18" height="6" />
        <rect x="3" y="14" width="26" height="6" />
        <rect x="0" y="21" width="32" height="7" />
      </svg>
      <span>RutaMaya</span>
    </a>
  );
}

export function Header({ seccion }: { seccion: string }) {
  return (
    <header className="header">
      <div className="contenedor header__fila">
        <Logo />
        <nav className="nav" aria-label="Principal">
          {ENLACES.map((e) => (
            <a
              key={e.ruta}
              href={`#/${e.ruta}`}
              className="nav__enlace"
              aria-current={seccion === e.ruta ? "page" : undefined}
            >
              {e.texto}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}
