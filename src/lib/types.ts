export type PartyResult = {
  code: string;
  siglas: string;
  nombre: string;
  color: string;
  votos: number;
  pct: number;
  escanos: number;
  /** Resultado de las anteriores generales (07-2023), si está disponible */
  pctAnt?: number;
  escanosAnt?: number;
};

export type ScopeResult = {
  /** "ES" para España, código INE de 2 dígitos para provincias */
  code: string;
  name: string;
  /** % de mesas escrutadas */
  escrutado: number;
  participacion: number;
  participacionAnt?: number;
  votosTotales: number;
  votosBlancos: number;
  votosNulos: number;
  escanosTotales: number;
  parties: PartyResult[];
};

export type TurnoutAdvance = {
  hora: string;
  participacion: number;
  participacionAnt?: number;
};

export type Snapshot = {
  envio: number;
  fecha: string;
  escrutado: number;
  seats: Record<string, number>;
  pct: Record<string, number>;
};

export type ResultsPayload = {
  mode: "live" | "demo";
  source: string;
  /** Hora oficial del último envío de datos */
  updatedAt: string | null;
  fetchedAt: string;
  envio: number;
  national: ScopeResult;
  provinces: ScopeResult[];
  avances: TurnoutAdvance[];
  history: Snapshot[];
  colors: Record<string, string>;
  error?: string;
};
