# P2P Chat (WebRTC)

A minimal two-person chat app. Messages are sent **directly between browsers**
via `RTCDataChannel` — the server only helps the two peers find each other at
the start (this is called "signaling") and is not involved once connected.

## Files
- `server.js` — the signaling server (Node.js + `ws`). Relays offer/answer/ICE
  candidates only. Never sees chat messages.
- `index.html` — the client. Open this in a browser on both ends.

## Setup

1. Install dependencies:
   ```
   npm install ws
   ```

2. Start the signaling server:
   ```
   node server.js
   ```
   You should see: `Signaling server running on ws://localhost:8080`

3. Open `index.html` in two different browser tabs/windows (or send it to a
   friend on a different machine — see "Testing across two machines" below).

4. In both tabs, type the **same room name** and click "Join Room".

5. Once both peers join, WebRTC negotiates automatically and you'll see
   "Connected directly (P2P)". Start chatting.

## Testing across two machines (not just two tabs)

- `SIGNALING_URL` in `index.html` is currently `ws://localhost:8080`. If
  testing on two different machines, change this to
  `ws://<your-server-ip-or-domain>:8080` and make sure the signaling server
  is reachable from both machines (e.g. deploy it to a small VPS, or use a
  tunneling tool like `ngrok` for quick testing: `ngrok tcp 8080` won't work
  directly for WS, use `ngrok http 8080` and adjust the URL scheme to `wss://`).
- Serve `index.html` over HTTP(S) rather than opening it as a `file://` — some
  browsers restrict WebRTC/WebSocket behavior on `file://` pages. A quick way:
  `npx serve .` in this folder.

## Why it might not connect (NAT traversal)

WebRTC uses a public STUN server (Google's, already configured) to discover
each peer's public IP/port and attempt a direct connection. This works for
most home/office networks. It can fail on:
- Symmetric NATs (common on some mobile carriers, some corporate networks)
- Firewalls that block all UDP

If direct P2P fails, the standard fix is adding a TURN server to the
`ICE_SERVERS` list in `index.html`, which relays traffic when a direct path
isn't possible. Free TURN servers exist for testing (Twilio, Metered.ca);
for production you'd typically run your own via `coturn`.

## Next steps to make this production-ready

- Add a TURN server fallback (see above)
- Add reconnect logic if the data channel drops
- Add typing indicators / read receipts (just more messages over the same
  data channel — no new infrastructure needed)
- Encrypt room names / add auth so random people can't guess a room and join
- For >2 people, you'd need a mesh of connections (each peer connects to
  every other peer) or an SFU media server — WebRTC data channels don't
  natively support group broadcast beyond a handful of peers
