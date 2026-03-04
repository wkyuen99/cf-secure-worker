export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    const email =
      request.headers.get("Cf-Access-Authenticated-User-Email") ||
      request.headers.get("cf-access-authenticated-user-email") ||
      "unknown";

    const country =
      (request.cf && request.cf.country) ||
      request.headers.get("cf-ipcountry") ||
      "XX";

    const timestamp = new Date().toISOString();

    // /secure/{COUNTRY} -> return flag image from private R2
    if (url.pathname.startsWith("/secure/")) {
      const code = url.pathname.slice("/secure/".length).toUpperCase();

      if (!/^[A-Z]{2,3}$/.test(code)) {
        return new Response("Invalid country code", { status: 400 });
      }

      const key = `${code}.png`;
      const obj = await env.FLAGS.get(key);

      if (!obj) {
        return new Response(`Flag not found: ${key}`, { status: 404 });
      }

      return new Response(obj.body, {
        status: 200,
        headers: {
          "content-type": "image/png",
          "cache-control": "public, max-age=3600",
        },
      });
    }

    // /secure -> return HTML
    if (url.pathname === "/secure" || url.pathname === "/secure/") {
      const html = `${escapeHtml(email)} authenticated at ${escapeHtml(
        timestamp
      )} from <a href="/secure/${escapeHtml(country)}">${escapeHtml(
        country
      )}</a>`;

      return new Response(html, {
        status: 200,
        headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "no-store",
        },
      });
    }

    return new Response("Not Found", { status: 404 });
  },
};

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (m) => {
    switch (m) {
      case "&": return "&amp;";
      case "<": return "&lt;";
      case ">": return "&gt;";
      case '"': return "&quot;";
      case "'": return "&#39;";
      default: return m;
    }
  });
}