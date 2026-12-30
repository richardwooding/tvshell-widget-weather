import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { WidgetContext } from "@richardwooding/tvshell-widget-sdk";
import widget from "../src/index";
import { clearGeocodeCache } from "../src/weather";

const fixture = (name: string) => readFileSync(join(import.meta.dirname, "fixtures", name), "utf8");

type Handler = (url: string) => Response | Promise<Response>;

function fakeCtx(settings: Record<string, unknown>, handler: Handler) {
  const listeners = { settings: [] as Array<(s: Record<string, unknown>) => void>, visibility: [] as Array<(v: boolean) => void> };
  const fetch = vi.fn(async (url: string) => handler(url));
  const ctx = {
    id: "io.github.richardwooding.weather",
    instanceId: "test",
    settings,
    theme: {},
    size: { w: 6, h: 3 },
    interactive: false,
    onSettings: (cb: (s: Record<string, unknown>) => void) => (listeners.settings.push(cb), () => {}),
    onSize: () => () => {},
    onFocus: () => () => {},
    onEnter: () => () => {},
    onExit: () => () => {},
    onKey: () => () => {},
    onVisibility: (cb: (v: boolean) => void) => (listeners.visibility.push(cb), () => {}),
    exit: () => {},
    fetch,
    asset: (p: string) => p,
  } as unknown as WidgetContext & { settings: Record<string, unknown> };
  return { ctx, fetch, listeners };
}

const ok = (body: string) => new Response(body, { status: 200 });

const api: Handler = (url) => {
  if (url.startsWith("https://geocoding-api.open-meteo.com/")) {
    return ok(fixture(url.includes("Cape%20Town") ? "geocode-cape-town.json" : "geocode-none.json"));
  }
  if (url.startsWith("https://api.open-meteo.com/")) return ok(fixture("forecast.json"));
  throw new Error(`unexpected ${url}`);
};

let root: HTMLElement;
let cleanup: (() => void) | void;

beforeEach(() => {
  clearGeocodeCache();
  root = document.createElement("div");
  document.body.append(root);
});
afterEach(() => {
  if (typeof cleanup === "function") cleanup();
  root.remove();
});

const text = (sel: string) => root.querySelector(sel)?.textContent ?? "";
const settle = () => vi.waitFor(() => expect(root.querySelector(".wx-temp")?.textContent || root.querySelector(".wx-msg:not([hidden])")).toBeTruthy());

async function mount(settings: Record<string, unknown>, handler: Handler = api) {
  const f = fakeCtx(settings, handler);
  cleanup = (await widget.mount(root, f.ctx)) as (() => void) | void;
  await settle();
  return f;
}

describe("weather widget", () => {
  it("keeps working with the settings saved by v0.1 (coordinates win, no geocoding)", async () => {
    const { fetch } = await mount({ place: "Cape Town", latitude: -33.92, longitude: 18.42, units: "celsius" });
    expect(text(".wx-place")).toBe("Cape Town");
    expect(text(".wx-temp")).toBe("16°");
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch.mock.calls[0][0]).toContain("latitude=-33.92&longitude=18.42");
    // Clear night: a moon icon, labelled for screen readers.
    const icon = root.querySelector("svg.icon")!;
    expect(icon.getAttribute("data-condition")).toBe("clear");
    expect(icon.getAttribute("aria-label")).toBe("Clear");
  });

  it("geocodes the place when no coordinates are set", async () => {
    const { fetch } = await mount({ place: "Cape Town" });
    expect(text(".wx-temp")).toBe("16°");
    expect(fetch.mock.calls.map((c) => c[0])).toEqual([
      "https://geocoding-api.open-meteo.com/v1/search?name=Cape%20Town&count=1",
      expect.stringContaining("latitude=-33.92584&longitude=18.42322"),
    ]);
  });

  it("uses the default place when settings are empty", async () => {
    await mount({});
    expect(text(".wx-place")).toBe("Cape Town");
    expect(text(".wx-temp")).toBe("16°");
  });

  it("says when the place can't be found", async () => {
    await mount({ place: "Xyzzyqq" });
    const msg = root.querySelector<HTMLElement>(".wx-msg")!;
    expect(msg.hidden).toBe(false);
    expect(msg.textContent).toBe("Couldn't find Xyzzyqq");
    expect(root.querySelector<HTMLElement>(".wx-now")!.hidden).toBe(true);
  });

  it("asks for a place when it is empty and there are no coordinates", async () => {
    const { fetch } = await mount({ place: "" });
    expect(text(".wx-msg")).toBe("Set a place in the editor");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("shows a message when the forecast fails", async () => {
    await mount({ latitude: 1, longitude: 2 }, () => new Response("nope", { status: 500 }));
    expect(text(".wx-msg")).toBe("Couldn't load weather");
  });

  it("does not render fetched or user text as HTML", async () => {
    await mount({ place: "<img src=x onerror=alert(1)>" });
    expect(root.querySelector("img")).toBeNull();
    expect(text(".wx-msg")).toBe("Couldn't find <img src=x onerror=alert(1)>");
  });

  it("refreshes when settings change", async () => {
    const { ctx, listeners } = await mount({ place: "Xyzzyqq" });
    expect(text(".wx-msg")).toContain("Couldn't find");
    ctx.settings.place = "Cape Town";
    listeners.settings.forEach((cb) => cb(ctx.settings));
    await vi.waitFor(() => expect(root.querySelector<HTMLElement>(".wx-now")!.hidden).toBe(false));
    expect(text(".wx-temp")).toBe("16°");
    expect(root.querySelector<HTMLElement>(".wx-msg")!.hidden).toBe(true);
  });

  it("uses a transparent background and container units only", async () => {
    await mount({ latitude: 1, longitude: 2 });
    const css = root.querySelector("style")!.textContent!;
    expect(css).toContain("background:transparent");
    expect(css).not.toMatch(/\d(px|vh|vw)\b/);
  });
});
