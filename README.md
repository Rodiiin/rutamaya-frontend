# RutaMaya — Frontend

Interfaz de la terminal de autobuses RutaMaya (React + Vite + TypeScript).
Consume la API del repositorio del backend.

## Requisitos

- Node 20 o superior
- La API levantada (repo `rutamaya-api`: `docker compose up -d --build`)

## Correr en desarrollo

```bash
npm install
npm run dev
```

Abre http://localhost:5173

Si la API no está en `http://localhost:3000/api`, copia `.env.example` como `.env` y cambia `VITE_API_URL`.

## Pantallas y endpoints

| Pantalla | Ruta | Endpoints |
|---|---|---|
| Buscar viaje | `#/` | `GET /catalogos`, `GET /corridas` |
| Comprar boleto (mapa de asientos) | `#/comprar/:idCorrida` | **5** `POST /boletos` |
| Mi boleto (por folio) | `#/boleto/:folio` | `GET /boletos/:id`, **6** `PATCH /boletos/:id/cambiar-asiento`, **7** `POST /boletos/:id/equipaje` |
| Terminal | `#/terminal` | **1** `POST /corridas` |
| Detalle de corrida | `#/terminal/corrida/:id` | **2** `PATCH /corridas/:id/cancelar`, **3** `POST …/asignar-conductor`, **4** `POST …/asignar-anden` |
| Entrega de equipaje | `#/equipaje/:id` | **8** `PATCH /equipaje/:id/estado` |

Cada operación muestra un aviso: verde si la base de datos la aceptó y rojo con el mensaje exacto
del trigger si la rechazó.

## Estructura

```
src/
├── api/          cliente HTTP, tipos y funciones por endpoint
├── components/   Header, RouteLine (línea de escalas), SeatMap, Estado, mensajes
├── pages/        una por pantalla
├── state/        avisos (toasts), catálogos compartidos, hook de carga
├── utils/        formatos (horas, dinero, folio) y reglas de tramos
├── router.ts     router por hash, sin dependencias
└── styles.css    estilos (verde selva)
```

## Con Docker

1. Levanta primero la API (repo `rutamaya-api`): `docker compose up -d --build`
2. Luego, en este repo:

```bash
docker compose up -d --build
```

Abre http://localhost:8090. nginx reenvía las peticiones a `/api` hacia la API en el puerto 3000 de tu PC,
así que no hace falta configurar `VITE_API_URL`.
