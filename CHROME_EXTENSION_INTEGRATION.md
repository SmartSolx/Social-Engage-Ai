# Chrome Extension Integration

## Architecture
The Chrome Extension (`extension/`) preserves all Manifest V3 content scripts (`linkedin.js`, `facebook.js`, `x.js`, `popover.js`, `main.js`, `tones.js`) and adds a secure cloud sync layer in `background.js` and `popup.js`.

## Pairing & Authentication Flow
1. User clicks **Connect Account** in `popup.html`.
2. `background.js` sends `POST /api/extension/pair` with `deviceIdentifier` and `deviceName`, receiving a short-lived `code`.
3. Extension opens `/extension-connect?code=...&device=...&name=...` in a browser tab.
4. User logs in (if needed) and clicks **Authorize Chrome Extension**, which calls `POST /api/extension/pair/approve`.
5. The backend registers the device in `extension_devices`, mints a 30-day HMAC-signed `extension` token, and attaches it to the pairing session.
6. `background.js` polls `GET /api/extension/pair?code=...`, receives the token once, and immediately calls `GET /api/extension/sync`.

## Manual Token Fallback
Users can also visit `/extension-connect` directly, generate a token, and paste it into **Paste Token** in the extension popup.

## Runtime Behavior
- **Connected Mode:** `GENERATE_COMMENT` calls `POST /api/extension/generate` with `Authorization: Bearer <token>`. Usage is recorded centrally and returned in `usage`.
- **Expired/Revoked Session (`401`):** `background.js` clears `saasToken` and prompts the user to reconnect in the popup.
- **Standalone Fallback:** When disconnected, the extension continues to support local BYOK or Demo Preview mode.
