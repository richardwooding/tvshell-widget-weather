import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearGeocodeCache,
  condition,
  forecastURL,
  formatTemp,
  geocode,
  geocodeURL,
  overrideCoords,
  parseForecast,
  placeName,
  PlaceNotFound,
} from "../src/weather";

const fixture = (name: string) =>
  JSON.parse(readFileSync(join(import.meta.dirname, "fixtures", name), "utf8"));

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

beforeEach(() => clearGeocodeCache());

describe("settings", () => {
  it("defaults the place when the key is missing, keeps an empty one", () => {
    expect(placeName({})).toBe("Cape Town");
    expect(placeName({ place: "  Paris " })).toBe("Paris");
    expect(placeName({ place: "" })).toBe("");
  });

  it("uses coordinates only when both are set and valid", () => {
    // What the v0.1 instance on the TV has saved.
    expect(overrideCoords({ place: "Cape Town", latitude: -33.92, longitude: 18.42 })).toEqual({
      latitude: -33.92,
      longitude: 18.42,
    });
    expect(overrideCoords({ latitude: 0, longitude: 0 })).toEqual({ latitude: 0, longitude: 0 });
    expect(overrideCoords({ latitude: -33.92 })).toBeUndefined();
    expect(overrideCoords({ longitude: 18.42 })).toBeUndefined();
    expect(overrideCoords({ latitude: 91, longitude: 0 })).toBeUndefined();
    expect(overrideCoords({ latitude: "1" as unknown as number, longitude: 2 })).toBeUndefined();
  });

  it("builds the URLs", () => {
    expect(geocodeURL("São Paulo & co")).toBe(
      "https://geocoding-api.open-meteo.com/v1/search?name=S%C3%A3o%20Paulo%20%26%20co&count=1",
    );
    expect(forecastURL({ latitude: -33.92, longitude: 18.42 }, "fahrenheit")).toBe(
      "https://api.open-meteo.com/v1/forecast?latitude=-33.92&longitude=18.42" +
        "&current=temperature_2m,weather_code,is_day&temperature_unit=fahrenheit",
    );
    expect(forecastURL({ latitude: 1, longitude: 2 }, undefined)).toContain("temperature_unit=celsius");
  });
});

describe("geocode", () => {
  it("returns the first result and caches it per place", async () => {
    const fetch = vi.fn(async () => json(fixture("geocode-cape-town.json")));
    const a = await geocode("Cape Town", fetch);
    expect(a).toEqual({ latitude: -33.92584, longitude: 18.42322 });
    await geocode("cape town", fetch);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith(geocodeURL("Cape Town"));
  });

  it("throws PlaceNotFound when there are no results", async () => {
    const fetch = vi.fn(async () => json(fixture("geocode-none.json")));
    await expect(geocode("Xyzzyqq", fetch)).rejects.toBeInstanceOf(PlaceNotFound);
  });

  it("does not cache network failures", async () => {
    const fetch = vi
      .fn<(u: string) => Promise<Response>>()
      .mockResolvedValueOnce(json({}, 502))
      .mockResolvedValueOnce(json(fixture("geocode-cape-town.json")));
    await expect(geocode("Cape Town", fetch)).rejects.toThrow(/HTTP 502/);
    await expect(geocode("Cape Town", fetch)).resolves.toMatchObject({ latitude: -33.92584 });
  });
});

describe("forecast", () => {
  it("parses the current block", () => {
    expect(parseForecast(fixture("forecast.json"))).toEqual({ temperature: 16.2, code: 0, isDay: false });
  });

  it("rejects a response without a temperature", () => {
    expect(() => parseForecast({ current: {} })).toThrow();
    expect(() => parseForecast(null)).toThrow();
  });

  it("rounds temperatures without a negative zero", () => {
    expect(formatTemp(16.2)).toBe("16°");
    expect(formatTemp(-0.3)).toBe("0°");
    expect(formatTemp(-4.6)).toBe("-5°");
  });

  it("maps WMO codes to conditions", () => {
    const cases: Array<[number, string | undefined]> = [
      [0, "clear"], [1, "clear"], [2, "partly"], [3, "cloudy"], [45, "fog"], [48, "fog"],
      [51, "drizzle"], [57, "drizzle"], [61, "rain"], [67, "rain"], [80, "rain"], [82, "rain"],
      [71, "snow"], [77, "snow"], [85, "snow"], [86, "snow"], [95, "thunder"], [99, "thunder"],
      [4, undefined], [-1, undefined],
    ];
    for (const [code, want] of cases) expect(condition(code), `code ${code}`).toBe(want);
  });
});
