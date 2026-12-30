# tvshell weather widget

The current temperature and conditions for one place, for the
[tvshell](https://github.com/richardwooding/tvshell) TV home screen: the place
name, the temperature, and an icon for the weather (clear, partly cloudy,
cloudy, fog, drizzle, rain, snow or thunderstorm, with a moon at night). Data
from [Open-Meteo](https://open-meteo.com/); no API key needed. It refreshes
every 10 minutes while the home screen is showing.

Sizes: 6×3 and 4×3. The widget is transparent and sits on the shell's card,
like the other widgets.

## Install

On the TV's admin page (`http://tvshell.local/admin/`), go to **Widgets** and
install:

```
richardwooding/tvshell-widget-weather
```

Add `@v0.2.0` to pin a version. Then add it to the layout and open its
settings.

## Settings

| Setting | Default | |
| --- | --- | --- |
| Place name | Cape Town | Town or city, looked up by name with Open-Meteo's geocoder. |
| Latitude, Longitude | (empty) | Optional. When **both** are set they are used instead of searching for the place, and the place name is only a label. |
| Units | celsius | `celsius` or `fahrenheit`. |

If the place can't be found the widget says "Couldn't find …"; try a larger
nearby town, or set latitude and longitude.

Upgrading from v0.1: v0.1 needed latitude and longitude, so an existing widget
keeps using the coordinates it has saved. To switch it to searching by name,
clear both fields.

## Privacy

The widget talks only to Open-Meteo, through the TV's proxy:
`geocoding-api.open-meteo.com` (the place name you set, once per name until
the page reloads) and `api.open-meteo.com` (the coordinates). Nothing is
stored, and no account or key is involved.

## Develop

`npm install`, then:

- `npm test` runs the unit and rendering tests (vitest with happy-dom);
- `npm run pack` builds `widget.zip` and its checksum;
- `preview/index.html` shows the built widget at each size with canned data:
  run `npm run build`, serve the repo root (for example
  `python3 -m http.server`) and open `/preview/`.

Releases are published by pushing a tag that matches `version` in
`tvshell-widget.json` (for example `v0.2.0`).

This repo started from
[tvshell-widget-template](https://github.com/richardwooding/tvshell-widget-template);
see [docs/widgets.md](https://github.com/richardwooding/tvshell/blob/main/docs/widgets.md)
for the manifest reference and the sandbox rules.

MIT licence.
