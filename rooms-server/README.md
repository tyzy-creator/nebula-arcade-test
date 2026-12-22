# Nebula Arcade rooms

The small server that connects the players of one co-op crew (Dig Through The World, up to 8 players). It holds no accounts, no
passwords and no keys, and it saves nothing except whether a room is locked. Players connect to Cloudflare, not to each other.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/tyzy-creator/nebula-arcade-test/tree/main/rooms-server)

1. Press the button and sign in to the same Cloudflare account as the store.
2. Keep the project name `nebula-rooms`, then press **Create and deploy**.
3. Open `https://nebula-rooms.nebula-b15.workers.dev/health`. It should show `"ok":true`.

Free plan: 100,000 requests a day, where 20 messages from players count as one request.
