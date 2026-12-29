# tvshell widget template

A starting point for a [tvshell](https://github.com/richardwooding/tvshell)
widget that lives in its own repository. This one shows the current
temperature from Open-Meteo.

1. Use this repo as a template. Change `id`, `name`, `author` and `homepage`
   in `tvshell-widget.json`.
2. Edit `src/index.ts`. Add every host you fetch from to `permissions.hosts`.
3. Run `npm run pack` to build `widget.zip` and `widget.zip.sha256` locally.
4. Bump `version` in `tvshell-widget.json`, then tag and push it (`v0.1.0`).
   The release workflow publishes both files.
5. On the TV's admin page (`http://tvshell.local/admin/`), go to
   **Widgets** and install `your-name/your-repo@v0.1.0`.

See [docs/widgets.md](https://github.com/richardwooding/tvshell/blob/main/docs/widgets.md)
for the manifest reference and the sandbox rules.
