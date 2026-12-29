# tvshell weather widget

Current temperature for one place, for the [tvshell](https://github.com/richardwooding/tvshell)
TV home screen. Data from [Open-Meteo](https://open-meteo.com/); no API key needed.

## Install

On the TV's admin page (`http://tvshell.local/admin/`), go to **Widgets** and
install:

```
richardwooding/tvshell-widget-weather
```

Add `@v0.1.0` to pin a version. Then add it to the layout and set the place in
its settings: name, latitude and longitude (default: Cape Town), and Celsius
or Fahrenheit.

## Develop

`npm install`, then `npm run pack` builds `widget.zip` and its checksum.
Releases are published by pushing a tag that matches `version` in
`tvshell-widget.json` (for example `v0.1.1`).

This repo started from
[tvshell-widget-template](https://github.com/richardwooding/tvshell-widget-template);
see [docs/widgets.md](https://github.com/richardwooding/tvshell/blob/main/docs/widgets.md)
for the manifest reference and the sandbox rules.

MIT licence.
