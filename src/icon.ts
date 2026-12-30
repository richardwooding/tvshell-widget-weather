// Condition icons, drawn as inline SVG with DOM calls (no innerHTML).
// Strokes use currentColor, so the icon takes the text colour.

import { conditionLabel, type Condition } from "./weather";

const NS = "http://www.w3.org/2000/svg";

function el(name: string, attrs: Record<string, string | number>): SVGElement {
  const e = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
}

// A cloud 18 wide and 11 high, from (3,6) to (21,17).
const CLOUD = "M7 17h10.5a3.5 3.5 0 0 0 .6-6.95A5.5 5.5 0 0 0 7.5 9.2 4 4 0 0 0 7 17z";

function cloud(dy = 0): SVGElement {
  return el("path", { d: CLOUD, transform: `translate(0 ${dy})` });
}

function sun(cx: number, cy: number, r: number, rays: number): SVGElement {
  const g = el("g", {});
  g.append(el("circle", { cx, cy, r }));
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const x1 = cx + Math.cos(a) * (r + 2);
    const y1 = cy + Math.sin(a) * (r + 2);
    const x2 = cx + Math.cos(a) * (r + 2 + rays);
    const y2 = cy + Math.sin(a) * (r + 2 + rays);
    g.append(el("line", { x1: x1.toFixed(2), y1: y1.toFixed(2), x2: x2.toFixed(2), y2: y2.toFixed(2) }));
  }
  return g;
}

const MOON = "M19.5 14.5A7.5 7.5 0 1 1 9.5 4.5a6 6 0 0 0 10 10z";

let maskSeq = 0;

/** An SVG icon for the condition; day or night matters for clear and partly cloudy. */
export function conditionIcon(c: Condition, isDay: boolean): SVGSVGElement {
  const svg = el("svg", {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": 1.6,
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    role: "img",
    "aria-label": conditionLabel(c),
  }) as SVGSVGElement;
  svg.classList.add("icon");
  svg.dataset.condition = c;

  switch (c) {
    case "clear":
      svg.append(isDay ? sun(12, 12, 4, 2.5) : el("path", { d: MOON }));
      break;
    case "partly": {
      // Sun or moon behind a cloud: a mask hides the part the cloud covers.
      const id = `cloud-mask-${++maskSeq}`;
      const defs = el("defs", {});
      const mask = el("mask", { id, maskUnits: "userSpaceOnUse", x: 0, y: 0, width: 24, height: 24 });
      mask.append(
        el("rect", { x: 0, y: 0, width: 24, height: 24, fill: "white", stroke: "none" }),
        el("path", { d: CLOUD, transform: "translate(1 3)", fill: "black", stroke: "black", "stroke-width": 3 }),
      );
      defs.append(mask);
      const behind = isDay
        ? sun(8.5, 8.5, 3, 1.8)
        : el("path", { d: MOON, transform: "translate(-1.5 -1) scale(.62)" });
      const back = el("g", { mask: `url(#${id})` });
      back.append(behind);
      svg.append(defs, back, el("path", { d: CLOUD, transform: "translate(1 3)" }));
      break;
    }
    case "cloudy":
      svg.append(cloud(1));
      break;
    case "fog":
      svg.append(
        el("line", { x1: 4, y1: 8, x2: 20, y2: 8 }),
        el("line", { x1: 2.5, y1: 12, x2: 18.5, y2: 12 }),
        el("line", { x1: 5.5, y1: 16, x2: 21.5, y2: 16 }),
      );
      break;
    case "drizzle":
      svg.append(cloud(-3));
      for (const x of [8, 12, 16]) svg.append(el("line", { x1: x, y1: 17.5, x2: x - 0.5, y2: 19 }));
      break;
    case "rain":
      svg.append(cloud(-3));
      for (const x of [8.5, 12.5, 16.5]) svg.append(el("line", { x1: x, y1: 17, x2: x - 1.5, y2: 21 }));
      break;
    case "snow":
      svg.append(cloud(-3));
      for (const [x, y] of [[8, 18], [12, 20.5], [16, 18]]) {
        svg.append(el("circle", { cx: x, cy: y, r: 0.9, fill: "currentColor" }));
      }
      break;
    case "thunder":
      svg.append(cloud(-3), el("path", { d: "M12.5 14.5 10 18.5h3.5L11 22.5" }));
      break;
  }
  return svg;
}
