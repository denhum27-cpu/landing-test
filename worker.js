// Точка входу Cloudflare Worker: /api/lead обробляє заявки, решту віддає dist/.
import { onRequestPost } from "./functions/api/lead.js";

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname === "/api/lead") {
      if (request.method !== "POST") return new Response("Method Not Allowed", { status: 405, headers: { Allow: "POST" } });
      return onRequestPost({ request, env });
    }
    return env.ASSETS.fetch(request);
  },
};
