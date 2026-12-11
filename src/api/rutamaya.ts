import { request } from "./client";
import type {
  AsignacionAnden, AsignacionConductor, Boleto, Catalogos, Corrida, Equipaje, TerminalDeRuta,
  EstadoEquipaje, RolConductor, TipoDescuento, TipoServicio,
} from "./types";

export const api = {
  // Catálogos y consultas
  catalogos: () => request<Catalogos>("GET", "/catalogos"),
  corridas: () => request<Corrida[]>("GET", "/corridas"),
  corrida: (id: number) => request<Corrida>("GET", `/corridas/${id}`),
  boleto: (folio: number) => request<Boleto>("GET", `/boletos/${folio}`),
  equipaje: (id: number) => request<Equipaje>("GET", `/equipaje/${id}`),
  andenesDisponibles: (idCorrida: number) => request<TerminalDeRuta[]>("GET", `/corridas/${idCorrida}/andenes-disponibles`),

  // 1. Programar corrida (valida autobús y horario, y la guarda)
  crearCorrida: (body: { idRuta: number; idAutobus: number; tipoServicio: TipoServicio; fechaHoraSalidaProg: string }) =>
    request<Corrida>("POST", "/corridas", body),

  // 2. Cancelar corrida
  cancelarCorrida: (id: number) => request<Corrida>("PATCH", `/corridas/${id}/cancelar`),

  // 3. Asignar conductor
  asignarConductor: (id: number, body: { idConductor: number; rol: RolConductor }) =>
    request<AsignacionConductor>("POST", `/corridas/${id}/asignar-conductor`, body),

  // 4. Reservar andén
  asignarAnden: (id: number, body: { idAnden: number; horaInicioProg: string; horaFinProg: string }) =>
    request<AsignacionAnden>("POST", `/corridas/${id}/asignar-anden`, body),

  // Quitar un conductor asignado por error (queda como LIBERADO)
  quitarConductor: (idCorrida: number, idAsignacionConductor: number) =>
    request<AsignacionConductor>("PATCH", `/corridas/${idCorrida}/conductores/${idAsignacionConductor}/quitar`),

  // Cancelar una reserva de andén hecha por error (queda como CANCELADA)
  cancelarAnden: (idCorrida: number, idAsignacionAnden: number) =>
    request<AsignacionAnden>("PATCH", `/corridas/${idCorrida}/andenes/${idAsignacionAnden}/cancelar`),

  // 5. Vender boleto (el precio lo calcula el backend)
  venderBoleto: (body: {
    idCorrida: number; idPasajero: number; idAsiento: number;
    ordenEscalaOrigen: number; ordenEscalaDestino: number; tipoDescuento: TipoDescuento;
  }) => request<Boleto>("POST", "/boletos", body),

  // 6. Cambiar asiento o tramo
  cambiarAsiento: (folio: number, body: { idAsiento?: number; ordenEscalaOrigen?: number; ordenEscalaDestino?: number }) =>
    request<Boleto>("PATCH", `/boletos/${folio}/cambiar-asiento`, body),

  // 7. Documentar equipaje
  documentarEquipaje: (folio: number, body: { descripcion: string; peso: number; talon?: string }) =>
    request<Equipaje>("POST", `/boletos/${folio}/equipaje`, body),

  // 8. Cambiar estado del equipaje
  cambiarEstadoEquipaje: (id: number, body: { estado: EstadoEquipaje; talon?: string; observacion?: string }) =>
    request<Equipaje>("PATCH", `/equipaje/${id}/estado`, body),
};
