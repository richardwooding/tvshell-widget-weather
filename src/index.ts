import { defineWidget } from "@richardwooding/tvshell-widget-sdk";
import { conditionIcon } from "./icon";
import {
  condition,
  forecastURL,
  formatTemp,
  geocode,
  overrideCoords,
  parseForecast,
  placeName,
  PlaceNotFound,
  type Coords,
  type Settings,
} from "./weather";

// The shell draws the card, so the background stays transparent. The
// frame's body is a size container: every size here is in container units.
const CSS = `
.wx{box-sizing:border-box;height:100%;display:flex;flex-direction:column;justify-content:center;
  padding:var(--tv-gap,4cqmin);background:transparent;color:var(--tv-text,#fff);overflow:hidden}
.wx-place{font-size:min(16cqh,12cqw);color:var(--tv-muted,rgb(255 255 255 / 68%));
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.2}
.wx-now{display:flex;align-items:center;gap:.12em;font-size:min(48cqh,30cqw);line-height:1;min-width:0}
.wx-temp{font-weight:300;white-space:nowrap}
.wx-now .icon{flex:none;width:.85em;height:.85em}
.wx-msg{font-size:min(14cqh,10cqw);line-height:1.2;overflow:hidden;display:-webkit-box;
  -webkit-box-orient:vertical;-webkit-line-clamp:2;overflow-wrap:anywhere}
.wx-msg[hidden],.wx-now[hidden]{display:none}
`;

const REFRESH_MS = 10 * 60 * 1000;

export default defineWidget({
  mount(root, ctx) {
    const style = document.createElement("style");
    style.textContent = CSS;
    const box = document.createElement("div");
    box.className = "wx";
    const place = document.createElement("div");
    place.className = "wx-place";
    const now = document.createElement("div");
    now.className = "wx-now";
    const temp = document.createElement("span");
    temp.className = "wx-temp";
    now.append(temp);
    const msg = document.createElement("div");
    msg.className = "wx-msg";
    msg.hidden = true;
    box.append(place, now, msg);
    root.replaceChildren(style, box);

    let timer = 0;
    let visible = true;
    let seq = 0; // drops answers from a refresh that a newer one replaced

    function showMessage(text: string) {
      now.hidden = true;
      msg.hidden = false;
      msg.textContent = text;
    }

    async function refresh() {
      const mine = ++seq;
      const s = ctx.settings as Settings;
      const name = placeName(s);
      place.textContent = name;

      let coords: Coords | undefined = overrideCoords(s);
      try {
        if (!coords) {
          if (!name) {
            showMessage("Set a place in the editor");
            return;
          }
          coords = await geocode(name, (u) => ctx.fetch(u));
        }
        const r = await ctx.fetch(forecastURL(coords, s.units));
        if (!r.ok) throw new Error(`forecast: HTTP ${r.status}`);
        const cur = parseForecast(await r.json());
        if (mine !== seq) return;
        temp.textContent = formatTemp(cur.temperature);
        const c = condition(cur.code);
        now.replaceChildren(temp, ...(c ? [conditionIcon(c, cur.isDay)] : []));
        msg.hidden = true;
        now.hidden = false;
      } catch (err) {
        if (mine !== seq) return;
        showMessage(err instanceof PlaceNotFound ? `Couldn't find ${err.place}` : "Couldn't load weather");
      }
    }

    function schedule() {
      clearInterval(timer);
      if (visible) timer = window.setInterval(() => void refresh(), REFRESH_MS);
    }

    void refresh();
    schedule();
    const offs = [
      ctx.onSettings(() => void refresh()),
      ctx.onVisibility((v) => {
        visible = v;
        if (v) void refresh();
        schedule();
      }),
    ];
    return () => {
      clearInterval(timer);
      offs.forEach((off) => off());
    };
  },
});
