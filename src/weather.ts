// Pure logic for the weather widget: settings, place lookup, forecast URL
// and WMO weather codes. No DOM here, so it is easy to test.

export interface Settings {
  place?: string;
  latitude?: number;
  longitude?: number;
  units?: "celsius" | "fahrenheit";
}

export interface Coords {
  latitude: number;
  longitude: number;
}

export type Fetch = (url: string) => Promise<Response>;

export const DEFAULT_PLACE = "Cape Town";

/** The place name to show and search for. A missing key means the default. */
export function placeName(s: Settings): string {
  if (s.place === undefined || s.place === null) return DEFAULT_PLACE;
  return String(s.place).trim();
}

function isCoord(v: unknown, max: number): v is number {
  return typeof v === "number" && Number.isFinite(v) && Math.abs(v) <= max;
}

/** Latitude and longitude from settings, if both are set: they win over the place search. */
export function overrideCoords(s: Settings): Coords | undefined {
  if (isCoord(s.latitude, 90) && isCoord(s.longitude, 180)) {
    return { latitude: s.latitude, longitude: s.longitude };
  }
  return undefined;
}

export function geocodeURL(place: string): string {
  return `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(place)}&count=1`;
}

export function forecastURL(c: Coords, units: Settings["units"]): string {
  const unit = units === "fahrenheit" ? "fahrenheit" : "celsius";
  return (
    `https://api.open-meteo.com/v1/forecast?latitude=${c.latitude}&longitude=${c.longitude}` +
    `&current=temperature_2m,weather_code,is_day&temperature_unit=${unit}`
  );
}

/** Thrown when the geocoder knows no place by that name. */
export class PlaceNotFound extends Error {
  constructor(readonly place: string) {
    super(`Couldn't find ${place}`);
  }
}

// Results of place searches, kept for the life of the page. Failed
// lookups are not kept, so a network error is retried next time.
const geocodeCache = new Map<string, Promise<Coords>>();

export function clearGeocodeCache(): void {
  geocodeCache.clear();
}

/** Look a place up with Open-Meteo's geocoder, once per place name. */
export function geocode(place: string, fetch: Fetch): Promise<Coords> {
  const key = place.toLowerCase();
  let p = geocodeCache.get(key);
  if (!p) {
    p = (async () => {
      const r = await fetch(geocodeURL(place));
      if (!r.ok) throw new Error(`geocoding: HTTP ${r.status}`);
      const data = (await r.json()) as { results?: Array<Partial<Coords>> };
      const hit = data.results?.[0];
      if (!hit || !isCoord(hit.latitude, 90) || !isCoord(hit.longitude, 180)) {
        throw new PlaceNotFound(place);
      }
      return { latitude: hit.latitude, longitude: hit.longitude };
    })();
    geocodeCache.set(key, p);
    p.catch((err) => {
      if (!(err instanceof PlaceNotFound)) geocodeCache.delete(key);
    });
  }
  return p;
}

export interface Current {
  temperature: number;
  code: number;
  isDay: boolean;
}

export function parseForecast(data: unknown): Current {
  const c = (data as { current?: Record<string, unknown> } | null)?.current;
  const t = c?.temperature_2m;
  if (typeof t !== "number" || !Number.isFinite(t)) throw new Error("forecast: no temperature");
  const code = typeof c?.weather_code === "number" ? c.weather_code : -1;
  return { temperature: t, code, isDay: c?.is_day !== 0 };
}

export function formatTemp(t: number): string {
  const n = Math.round(t);
  return `${Object.is(n, -0) ? 0 : n}°`;
}

export type Condition =
  | "clear"
  | "partly"
  | "cloudy"
  | "fog"
  | "drizzle"
  | "rain"
  | "snow"
  | "thunder";

/** Group a WMO weather code (as Open-Meteo reports it) into an icon. */
export function condition(code: number): Condition | undefined {
  if (code === 0 || code === 1) return "clear";
  if (code === 2) return "partly";
  if (code === 3) return "cloudy";
  if (code === 45 || code === 48) return "fog";
  if (code >= 51 && code <= 57) return "drizzle";
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return "rain";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if (code >= 95 && code <= 99) return "thunder";
  return undefined;
}

const labels: Record<Condition, string> = {
  clear: "Clear",
  partly: "Partly cloudy",
  cloudy: "Cloudy",
  fog: "Fog",
  drizzle: "Drizzle",
  rain: "Rain",
  snow: "Snow",
  thunder: "Thunderstorm",
};

export function conditionLabel(c: Condition): string {
  return labels[c];
}
