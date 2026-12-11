// Cliente HTTP: todas las respuestas de la API tienen la forma { message, status, data }

export const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000/api";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export interface Respuesta<T> {
  message: string;
  status: number;
  data: T;
}

export async function request<T>(method: string, path: string, body?: unknown): Promise<Respuesta<T>> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, `No hay conexión con la API en ${API_URL}. Revisa que el backend esté levantado.`);
  }

  const json = (await res.json().catch(() => null)) as Respuesta<T> | null;
  if (!res.ok || !json) {
    throw new ApiError(res.status, json?.message ?? `Error ${res.status}`);
  }
  return json;
}
