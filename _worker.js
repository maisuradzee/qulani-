/**
 * QULUP Cloudflare Pages middleware.
 * Canonicalizes the production hostname and normalizes legacy auth redirects.
 */
const CANONICAL_HOST = "qulups.ge";
const CANONICAL_URL = "https://qulups.ge/";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Keep all public traffic on the canonical production domain.
    if (
      (request.method === "GET" || request.method === "HEAD") &&
      url.hostname.toLowerCase() !== CANONICAL_HOST
    ) {
      url.protocol = "https:";
      url.hostname = CANONICAL_HOST;
      url.port = "";
      return Response.redirect(url.toString(), 301);
    }

    const response = await env.ASSETS.fetch(request);
    const contentType = response.headers.get("content-type") || "";
    if (
      request.method !== "GET" ||
      !contentType.toLowerCase().includes("text/html") ||
      (url.pathname !== "/" && url.pathname !== "/index.html")
    ) {
      return response;
    }

    try {
      let html = await response.text();

      // Remove stale hosting-specific fallback URLs at response time so even an
      // old cached HTML snapshot cannot send users to the retired hosting domain.
      html = html.replace(
        /new URL\('https:\/\/[^']+\.netlify\.app\/'\)/g,
        "new URL('" + CANONICAL_URL + "')"
      );
      html = html.replace(
        /https:\/\/[^'"\\s)]+\.netlify\.app/g,
        "https://qulups.ge"
      );

      // Force OAuth, email-confirmation and password-reset callbacks to QULUP.
      html = html.replace(
        /const redirectTo=window\.location\.origin\+window\.location\.pathname;/g,
        "const redirectTo='" + CANONICAL_URL + "';"
      );
      html = html.replace(
        /signupOptions\.emailRedirectTo=window\.location\.href;/g,
        "signupOptions.emailRedirectTo='" + CANONICAL_URL + "';"
      );
      html = html.replace(
        /redirectTo:window\.location\.origin\+window\.location\.pathname/g,
        "redirectTo:'" + CANONICAL_URL + "'"
      );

      const responseHeaders = new Headers(response.headers);
      responseHeaders.delete("content-length");
      responseHeaders.delete("content-encoding");
      responseHeaders.delete("etag");
      responseHeaders.delete("content-md5");

      return new Response(html, {
        status: response.status,
        statusText: response.statusText,
        headers: responseHeaders
      });
    } catch (error) {
      console.error("[QULUP] HTML normalization failed; serving original page.", error);
      return response;
    }
  }
};
