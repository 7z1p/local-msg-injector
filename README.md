# Local Message Injector

iOS Discord client-mod plugin (Distra, Vendetta/Bunny/Enmity-family API).

Renders local messages from any user directly into the channel view by dispatching
`MESSAGE_CREATE` through `FluxDispatcher`. Nothing is sent to Discord's REST API or gateway.
Optional PC queue server (`pc-server/server.py`) lets another machine push actions that the
phone polls over LAN.

## Install (Distra on iOS)

1. Install Distra on the iPhone (https://github.com/OMetaVR/Distra/releases/latest or the
   SideStore/AltStore/Feather source `https://mmeta.cloud/repo/source.json`).
2. Open Discord (Distra) -> Settings -> Distra -> Plugins -> **Install from URL**.
3. Paste the plugin folder URL:

   ```
   https://raw.githubusercontent.com/<your-user>/<your-repo>/main/plugin/
   ```

   (or the GitHub Pages URL `https://<your-user>.github.io/<your-repo>/plugin/`).
4. Tap Install. The manifest resolves as Vendetta flavor automatically and the plugin starts enabled.

Opening the plugin's **Settings** in Distra gives the injector panel: target channel ID, target user
ID, message content, embed toggle + image URL, Send, Replay/Clear local cache, and the remote
control section.

## Build

Requires Node 22+ and npm.

```bash
npm install
npm run build
```

`npm run build` bundles `src/index.js` with esbuild into `plugin/index.js`, maps `@vendetta/*`
imports to the loader-provided `vendetta` binding, and writes `plugin/manifest.json` with the
bundle's SHA-256 hash. Push the `plugin/` folder; Distra fetches `plugin/manifest.json` then
`plugin/index.js`.

## Remote control server

```bash
python pc-server/server.py
```

Listens on `0.0.0.0:31337`. Phone and PC must be on the same Wi-Fi. In the plugin settings enable
remote polling, set `Server URL` to `http://<pc-lan-ip>:31337`, keep the generated `Device ID` or
copy it to the server GUI. If iOS blocks cleartext HTTP (ATS), put the server behind an HTTPS
tunnel (e.g. `cloudflared tunnel --url http://localhost:31337`) and use that URL.
