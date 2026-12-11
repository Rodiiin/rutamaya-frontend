// Tipos de las respuestas de la API (mismos nombres que las entidades del backend)

export type TipoServicio = "ECONOMICO" | "PRIMERA_CLASE" | "EJECUTIVO";
export type EstadoCorrida = "PROGRAMADA" | "EN_CURSO" | "FINALIZADA" | "CANCELADA";
export type EstadoBoleto = "EMITIDO" | "CONFIRMADO" | "CANCELADO";
export type TipoDescuento = "NINGUNO" | "ESTUDIANTE" | "INAPAM" | "MENOR" | "VIAJE_REDONDO";
export type EstadoMantenimiento = "EXCELENTE" | "BUENO" | "DETERIORADO" | "MALO" | "FUERA_DE_SERVICIO";
export type RolConductor = "TITULAR" | "RELEVO";
export type EstadoAsignacion = "ASIGNADA" | "LIBERADO";
export type TipoOperacion = "ABORDAJE" | "DESCENSO" | "ESCALA";
export type EstadoOcupacion = "PROGRAMADA" | "OCUPADA" | "LIBERADA" | "CANCELADA";
export type EstadoEquipaje = "DOCUMENTADO" | "EN_TRANSITO" | "DESCARGADO" | "ENTREGADO" | "DEVOLUCION_PENDIENTE";

export interface Terminal { idTerminal: number; nombre: string; ciudad: string }

export interface Escala {
  idEscala: number; idRuta: number; idTerminal: number; orden: number;
  distanciaKm: number; minutosDesdeOrigen: number; terminal: Terminal;
}

export interface Ruta { idRuta: number; nombre: string; escalas: Escala[] }

export interface Asiento { idAsiento: number; idAutobus: number; numero: number }

export interface Autobus {
  idAutobus: number; numeroEconomico: string; tipoUnidad: string;
  estadoMantenimiento: EstadoMantenimiento; asientos?: Asiento[];
}

export interface Conductor {
  idConductor: number; nombre: string; apellido: string; telefono: string;
  numeroLicencia: string; tipoLicencia: string; fechaVencimientoLicencia: string;
}

export interface Anden {
  idAnden: number; idTerminal: number; numero: number; tipoOperacion: TipoOperacion;
  cupoMaximo: number; terminal: Terminal;
}

export interface Pasajero { idPasajero: number; nombre: string; apellido: string; telefono: string | null; correo: string | null }

export interface AsignacionConductor {
  idAsignacionConductor: number; idCorrida: number; idConductor: number; rol: RolConductor;
  estadoAsignacion: EstadoAsignacion; fechaAsignacion: string; fechaLiberacion: string | null; conductor: Conductor;
}

export interface AsignacionUnidad {
  idAsignacionUnidad: number; idCorrida: number; idAutobus: number;
  estadoAsignacion: EstadoAsignacion; fechaAsignacion: string; autobus: Autobus;
}

export interface AsignacionAnden {
  idAsignacionAnden: number; idCorrida: number; idAnden: number;
  horaInicioProg: string; horaFinProg: string; horaInicioReal: string | null; horaFinReal: string | null;
  estadoOcupacion: EstadoOcupacion; anden: Anden;
}

export interface Equipaje {
  idEquipaje: number; idBoleto: number; idCorrida: number; talon: string; descripcion: string; peso: number;
  estado: EstadoEquipaje; validadoPorTalon: boolean; fechaEntrega: string | null; observacionEstado: string | null;
  historial?: HistorialEquipaje[]; boleto?: Boleto;
}

export interface HistorialEquipaje {
  idHistorial: number; idEquipaje: number; estadoAnterior: EstadoEquipaje | null;
  estadoNuevo: EstadoEquipaje; fechaCambio: string; observacion: string | null;
}

export interface Boleto {
  idBoleto: number; idCorrida: number; idPasajero: number; idAsiento: number;
  ordenEscalaOrigen: number; ordenEscalaDestino: number; tipoDescuento: TipoDescuento;
  precio: number; estado: EstadoBoleto; fechaCompra: string; fechaCancelacion: string | null;
  montoReembolso: number | null; pasajero?: Pasajero; asiento?: Asiento; corrida?: Corrida; equipajes?: Equipaje[];
}

export interface Corrida {
  idCorrida: number; idRuta: number; tipoServicio: TipoServicio;
  fechaHoraSalidaProg: string; fechaHoraLlegadaProg: string; estado: EstadoCorrida;
  ruta: Ruta;
  asignacionesUnidad?: AsignacionUnidad[];
  asignacionesConductor?: AsignacionConductor[];
  asignacionesAnden?: AsignacionAnden[];
  boletos?: Boleto[];
}

// GET /corridas/:id/andenes-disponibles
export interface ReservaAnden { idAsignacionAnden: number; idCorrida: number; horaInicioProg: string; horaFinProg: string }
export interface AndenDisponible { idAnden: number; numero: number; tipoOperacion: TipoOperacion; cupoMaximo: number; reservas: ReservaAnden[] }
export interface TerminalDeRuta {
  orden: number; terminal: Terminal; operacion: TipoOperacion; paso: string;
  ventanaSugerida: { inicio: string; fin: string };
  reservaActual: { idAsignacionAnden: number; idAnden: number; anden: { numero: number } } | null;
  andenes: AndenDisponible[];
}

export interface Catalogos {
  rutas: Ruta[]; autobuses: Autobus[]; conductores: Conductor[]; andenes: Anden[]; pasajeros: Pasajero[];
  tarifas: { porKm: Record<TipoServicio, number>; descuentos: Record<TipoDescuento, number> };
}
