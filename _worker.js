/**
 * QULUP Cloudflare Pages Advanced Mode HTML injector.
 * Keeps the large existing QULUP K1 index.html untouched.
 */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const response = await env.ASSETS.fetch(request);
    const originalResponse = response.clone();

    if (
      request.method !== "GET" ||
      !response.headers.get("content-type")?.toLowerCase().includes("text/html") ||
      (url.pathname !== "/" && url.pathname !== "/index.html")
    ) return response;

    try {
      let html = await response.text();

      if (html.includes('id="q-noema-launch"') || html.includes('id="page-noema"')) {
        return originalResponse;
      }

      const adminMarker = '<div class="panel" id="adminTaskPanel" style="display:none">';
      const mainMarker = "</main>";
      if (!html.includes(adminMarker) || !html.includes(mainMarker) ||
          !html.includes("</head>") || !html.includes("</body>")) {
        console.error("[QULUP NOEMA] HTML injection markers were not found; serving original page.");
        return originalResponse;
      }

      const launcher = [
        '<section class="q-noema-launch" id="q-noema-launch" aria-label="NOEMA კვლევითი ბიბლიოთეკა">',
        '  <div class="q-noema-launch-mark" aria-hidden="true">N</div>',
        '  <div class="q-noema-launch-copy">',
        '    <strong>NOEMA — კვლევითი ბიბლიოთეკა</strong>',
        '    <span>იხილე კვლევითი პროექტების მიმდინარე ვერსიები და მართე QULUP-ის ბიბლიოთეკა.</span>',
        '  </div>',
        '  <button type="button" class="q-noema-launch-button" onclick="showPage(\'noema\')">NOEMA-ს გახსნა <span aria-hidden="true">→</span></button>',
        '</section>'
      ].join("\n");

      const page = [
        '<section id="page-noema" class="page-view q-noema-page" aria-labelledby="qNoemaTitle">',
        '  <div class="q-noema-shell">',
        '    <div class="q-noema-heading"><div>',
        '      <div class="q-noema-eyebrow">QULUP · ADMINISTRATOR ONLY</div>',
        '      <h1 id="qNoemaTitle">NOEMA — კვლევითი ბიბლიოთეკა</h1>',
        '      <p>NOEMA-ს კვლევითი პროექტების მიმდინარე ვერსიები. გვერდი მონაცემებს პირდაპირ NOEMA-ს მთავარ კატალოგიდან აახლებს.</p>',
        '    </div><button type="button" class="q-noema-back" onclick="showPage(\'admin\')">← ადმინისტრატორის გვერდი</button></div>',
        '    <div class="q-noema-metrics" aria-live="polite">',
        '      <div><span>ხელმისაწვდომი პროექტები</span><strong id="qNoemaVisibleCount">—</strong></div>',
        '      <div><span>სულ კატალოგში</span><strong id="qNoemaTotalCount">—</strong></div>',
        '      <div><span>QULUP-დან დამალული</span><strong id="qNoemaHiddenCount">—</strong></div>',
        '      <div><span>კატალოგის განახლება</span><strong id="qNoemaCatalogueDate">—</strong></div>',
        '    </div>',
        '    <div class="q-noema-toolbar">',
        '      <label class="q-noema-search"><span>კვლევის ძიება</span><input id="qNoemaSearch" type="search" placeholder="სათაური, ID ან მიმართულება…" autocomplete="off" oninput="qNoemaRender()"></label>',
        '      <label class="q-noema-filter"><span>მიმართულება</span><select id="qNoemaCategory" onchange="qNoemaRender()"><option value="">ყველა მიმართულება</option></select></label>',
        '      <button type="button" class="q-noema-refresh" id="qNoemaRefresh" onclick="qNoemaLoadCatalogue(false)">↻ განახლება</button>',
        '    </div>',
        '    <div class="q-noema-sync" id="qNoemaSync" role="status" aria-live="polite">NOEMA-ს კატალოგი იტვირთება…</div>',
        '    <div class="q-noema-list" id="qNoemaList" aria-live="polite"><div class="q-noema-empty">კვლევები იტვირთება…</div></div>',
        '    <div class="q-noema-footnote">ვერსიის წყარო: <a href="https://github.com/maisuradzee/bibmom" target="_blank" rel="noopener noreferrer">NOEMA / bibmom · Main</a>. QULUP-დან წაშლა მალავს ჩანაწერს ამ ბიბლიოთეკაში და ინახავს ადმინისტრაციულ ჩანაწერს; NOEMA-ს თავდაპირველი კვლევითი ფაილი უცვლელი რჩება.</div>',
        '  </div>',
        '</section>'
      ].join("\n");

      html = html.replace(adminMarker, adminMarker + "\n" + launcher);
      html = html.replace(mainMarker, page + "\n" + mainMarker);
      html = html.replace("</head>", '<link rel="stylesheet" href="/noema-admin.css">\n</head>');
      html = html.replace("</body>", '<script src="/noema-admin.js" defer></script>\n</body>');

      const headers = new Headers(response.headers);
      headers.delete("content-length");
      headers.delete("content-encoding");
      headers.delete("etag");
      headers.delete("content-md5");

      return new Response(html, {
        status: response.status,
        statusText: response.statusText,
        headers
      });
    } catch (error) {
      console.error("[QULUP NOEMA] HTML transformation failed; serving original page.", error);
      return originalResponse;
    }
  }
};
