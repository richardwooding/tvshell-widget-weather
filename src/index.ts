import { defineWidget } from "@richardwooding/tvshell-widget-sdk";

interface Settings {
  place?: string;
  latitude?: number;
  longitude?: number;
  units?: "celsius" | "fahrenheit";
}

export default defineWidget({
  mount(root, ctx) {
    root.innerHTML = `
      <div style="box-sizing:border-box;height:100%;display:flex;flex-direction:column;justify-content:center;padding:6vh 6vw">
        <div class="place" style="font-size:min(16vh,12vw);opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"></div>
        <div class="temp" style="font-size:min(48vh,36vw);font-weight:300;line-height:1"></div>
      </div>`;
    // vw and vh are the widget's own frame here, not the screen: text
    // scales with the widget's size on the layout.
    const place = root.querySelector<HTMLElement>(".place")!;
    const temp = root.querySelector<HTMLElement>(".temp")!;
    let timer = 0;
    let visible = true;

    async function refresh() {
      const s = ctx.settings as Settings;
      place.textContent = s.place ?? "";
      const unit = s.units === "fahrenheit" ? "fahrenheit" : "celsius";
      const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${s.latitude}&longitude=${s.longitude}` +
        `&current=temperature_2m&temperature_unit=${unit}`;
      try {
        const r = await ctx.fetch(url);
        const data = await r.json();
        temp.textContent = `${Math.round(data.current.temperature_2m)}°`;
      } catch {
        temp.textContent = "–";
      }
    }

    function schedule() {
      clearInterval(timer);
      if (visible) timer = window.setInterval(refresh, 10 * 60 * 1000);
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
