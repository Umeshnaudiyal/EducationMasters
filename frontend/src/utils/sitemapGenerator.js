import { headers } from 'next/headers';
import { getApiBaseUrl } from './api';

const SITE_URL = 'https://educationmasters.in';

const BOT_USER_AGENT_REGEX =
  /bot|crawler|spider|slurp|google|bing|yahoo|duckduck|baidu|yandex|applebot|ahrefs|semrush|mj12bot|dotbot|petalbot|bytespider|screaming|curl|wget|python|postman|insomnia|axios|node-fetch|undici|validator|sitemap|feed|rss|headless|lighthouse/i;

function escapeXml(value = '') {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeHtml(value = '') {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatNowDate() {
  const d = new Date();
  const datePart = d.toLocaleDateString('en-US', {
    month: 'long',
    day: '2-digit',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });
  const timePart = d
    .toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Asia/Kolkata',
    })
    .toUpperCase();
  return `${datePart} at ${timePart} IST`;
}

function formatDateTimeParts(isoStr) {
  if (!isoStr) return { date: '-', time: '' };
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return { date: String(isoStr), time: '' };
  return {
    date: d.toLocaleDateString('en-US', {
      month: 'long',
      day: '2-digit',
      year: 'numeric',
      timeZone: 'Asia/Kolkata',
    }),
    time: `${d
      .toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
        timeZone: 'Asia/Kolkata',
      })
      .toUpperCase()} IST`,
  };
}

function normalizeSitemapLoc(loc) {
  const full = loc.startsWith('http') ? loc : `${SITE_URL}/${loc.replace(/^\/+/, '')}`;
  return full.replace(/\.xml\/+$/i, '.xml');
}

async function shouldRenderHtmlSitemap(request) {
  try {
    if (request?.url) {
      const parsed = new URL(request.url);
      const format = parsed.searchParams.get('format') || parsed.searchParams.get('raw') || '';
      if (format.toLowerCase() === 'xml' || format === '1' || parsed.searchParams.has('xml')) {
        return false;
      }
    }

    let hdrs = request?.headers;
    if (!hdrs) {
      hdrs = await headers();
    }

    const accept = String(hdrs.get('accept') || '').toLowerCase();
    const secFetchDest = String(hdrs.get('sec-fetch-dest') || '').toLowerCase();
    const userAgent = String(hdrs.get('user-agent') || '');

    if (BOT_USER_AGENT_REGEX.test(userAgent)) {
      return false;
    }
    if (secFetchDest === 'document' && accept.includes('text/html')) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function buildHtmlDocument({ title, subtitle, breadcrumbHtml, tableHtml, rawXmlHref, totalRows = 0 }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color: #1e293b; background: #f8fafc; font-size: 14px; line-height: 1.5; }
    #content-head { padding: 26px 32px; background: linear-gradient(135deg, #141b38 0%, #0b63b6 100%); color: #fff; border-bottom: 1px solid rgba(255,255,255,0.12); }
    .head-inner { width: 100%; max-width: 1520px; margin: 0 auto; display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 16px; }
    #content-head h1 { font-size: 26px; margin: 0 0 8px; font-weight: 800; letter-spacing: -0.02em; }
    #content-head p { margin: 4px 0; color: rgba(255,255,255,0.92); font-size: 13.5px; }
    #content-head a { color: #fff; text-decoration: underline; text-underline-offset: 2px; }
    .head-actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .xml-btn { display: inline-flex; align-items: center; gap: 6px; padding: 9px 16px; background: rgba(255,255,255,0.15); border: 1px solid rgba(255,255,255,0.35); color: #fff !important; border-radius: 8px; text-decoration: none !important; font-weight: 700; font-size: 12.5px; white-space: nowrap; transition: background 0.15s ease; }
    .xml-btn:hover { background: rgba(255,255,255,0.26); }
    .main-wrap { width: 100%; max-width: 1520px; margin: 20px auto 48px; padding: 0 32px; }
    .top-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
    .breadcrumb { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 13px; font-weight: 600; color: #475569; }
    .breadcrumb a { color: #0b63b6; text-decoration: none; }
    .breadcrumb a:hover { text-decoration: underline; }
    .search-wrap { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .search-input { width: 290px; max-width: 100%; padding: 8px 12px; font-size: 13px; border: 1px solid #cbd5e1; border-radius: 8px; background: #fff; color: #0f172a; outline: none; transition: border-color 0.15s ease, box-shadow 0.15s ease; }
    .search-input:focus { border-color: #0b63b6; box-shadow: 0 0 0 3px rgba(11,99,182,0.12); }
    .row-counter { font-size: 12px; font-weight: 600; color: #64748b; white-space: nowrap; }
    .card { background: #fff; border: 1px solid #cbd5e1; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 6px rgba(15,23,42,0.05); }
    .table-scroll { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; min-width: 640px; }
    th { padding: 13px 18px; font-size: 11.5px; text-transform: uppercase; letter-spacing: 0.05em; text-align: left; background: #f1f5f9; border-bottom: 1px solid #cbd5e1; border-right: 1px solid #e2e8f0; color: #0f172a; font-weight: 800; }
    th:last-child, td:last-child { border-right: none; }
    td { padding: 12px 18px; font-size: 13.5px; border-bottom: 1px solid #e2e8f0; border-right: 1px solid #f1f5f9; vertical-align: middle; }
    tbody tr:last-child td { border-bottom: none; }
    tbody tr:nth-child(even) { background: #f8fafc; }
    tbody tr:hover { background: #eff6ff; }
    td a { color: #0b63b6; text-decoration: none; word-break: break-all; font-weight: 500; }
    td a:hover { text-decoration: underline; }
    .col-center { text-align: center; }
    .serial-col { font-variant-numeric: tabular-nums; font-weight: 700; color: #64748b; white-space: nowrap; }
    .count-pill { display: inline-flex; align-items: center; justify-content: center; min-width: 44px; padding: 3px 10px; border-radius: 999px; background: #eff6ff; border: 1px solid #bfdbfe; font-weight: 700; font-size: 12px; color: #1d4ed8; font-variant-numeric: tabular-nums; }
    .freq-pill { display: inline-block; padding: 3px 9px; border-radius: 6px; background: #f1f5f9; color: #334155; font-weight: 600; font-size: 12px; }
    .datetime { white-space: nowrap; }
    .datetime .date { font-weight: 600; color: #0f172a; font-size: 13px; }
    .datetime .time { color: #64748b; font-size: 11.5px; margin-top: 2px; font-variant-numeric: tabular-nums; }
    .priority { display: inline-flex; align-items: center; gap: 4px; padding: 3px 10px; border-radius: 999px; font-weight: 700; font-size: 11.5px; white-space: nowrap; }
    .priority--high { background: #dcfce7; color: #166534; }
    .priority--medium { background: #fef9c3; color: #854d0e; }
    .priority--low { background: #f1f5f9; color: #475569; }
    .empty { padding: 48px 20px; text-align: center; color: #64748b; font-size: 14px; }
    .sitemap-footer { margin-top: 16px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; font-size: 12px; color: #64748b; }
    @media (max-width: 768px) {
      #content-head { padding: 18px 16px; }
      #content-head h1 { font-size: 20px; }
      .main-wrap { padding: 0 14px; margin: 14px auto 32px; }
      .search-input { width: 100%; }
      .search-wrap { width: 100%; justify-content: space-between; }
      th, td { padding: 10px 12px; }
    }
  </style>
</head>
<body>
  <header id="content-head">
    <div class="head-inner">
      <div>
        <h1>${escapeHtml(title)}</h1>
        <p>${escapeHtml(subtitle)}</p>
        <p>You can find more information about XML Sitemaps at <a href="https://www.sitemaps.org/" target="_blank" rel="noreferrer noopener">sitemaps.org</a>.</p>
      </div>
      <div class="head-actions">
        <a class="xml-btn" href="${escapeHtml(rawXmlHref)}">View Raw XML</a>
      </div>
    </div>
  </header>
  <main class="main-wrap">
    <div class="top-bar">
      <nav class="breadcrumb" aria-label="Breadcrumb">${breadcrumbHtml}</nav>
      ${
        totalRows > 0
          ? `<div class="search-wrap">
              <input id="sitemap-filter" class="search-input" type="search" placeholder="Filter URLs..." aria-label="Filter sitemap URLs" />
              <span id="sitemap-count" class="row-counter">Showing ${escapeHtml(Number(totalRows).toLocaleString('en-US'))} of ${escapeHtml(Number(totalRows).toLocaleString('en-US'))}</span>
            </div>`
          : ''
      }
    </div>
    <div class="card">
      ${tableHtml}
    </div>
    <footer class="sitemap-footer">
      <span>Education Masters XML Sitemap Directory</span>
      <span>Standard Sitemaps.org 0.9 Protocol</span>
    </footer>
  </main>
  ${
    totalRows > 0
      ? `<script>
    (function () {
      var input = document.getElementById('sitemap-filter');
      var counter = document.getElementById('sitemap-count');
      if (!input || !counter) return;
      var rows = Array.prototype.slice.call(document.querySelectorAll('tbody tr'));
      var total = rows.length;
      input.addEventListener('input', function () {
        var q = (input.value || '').trim().toLowerCase();
        var visible = 0;
        for (var i = 0; i < rows.length; i++) {
          var linkEl = rows[i].querySelector('td a');
          var text = (linkEl ? linkEl.textContent : rows[i].textContent || '').toLowerCase();
          var match = !q || text.indexOf(q) !== -1;
          rows[i].style.display = match ? '' : 'none';
          if (match) visible++;
        }
        counter.textContent = 'Showing ' + visible.toLocaleString() + ' of ' + total.toLocaleString();
      });
    })();
  </script>`
      : ''
  }
</body>
</html>`;
}

/**
 * Generate XML Sitemap Index
 */
export async function generateSitemapIndex(request) {
  let sitemaps = [];

  try {
    const apiBase = getApiBaseUrl();
    const res = await fetch(`${apiBase}/sitemap/index`, {
      cache: 'no-store',
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.sitemaps && Array.isArray(data.sitemaps)) {
        sitemaps = data.sitemaps;
      }
    }
  } catch (err) {
    if (err?.digest === 'DYNAMIC_SERVER_USAGE') throw err;
    console.error('Failed to fetch sitemap index from backend:', err?.message);
  }

  // High-fidelity fallback matching live educationmasters.in structure
  if (!sitemaps || sitemaps.length === 0) {
    sitemaps = [
      { name: 'jobs-sitemap.xml', loc: `${SITE_URL}/jobs-sitemap.xml`, count: 1000, lastmod: '2026-09-24T07:58:18+00:00' },
      { name: 'jobs-sitemap2.xml', loc: `${SITE_URL}/jobs-sitemap2.xml`, count: 37, lastmod: '2026-10-07T07:36:00+00:00' },
      { name: 'blogs-sitemap.xml', loc: `${SITE_URL}/blogs-sitemap.xml`, count: 1000, lastmod: '2022-09-13T06:26:13+00:00' },
      { name: 'blogs-sitemap2.xml', loc: `${SITE_URL}/blogs-sitemap2.xml`, count: 1000, lastmod: '2022-09-13T06:26:16+00:00' },
      { name: 'blogs-sitemap3.xml', loc: `${SITE_URL}/blogs-sitemap3.xml`, count: 668, lastmod: '2026-08-05T09:53:36+00:00' },
      { name: 'pages-sitemap.xml', loc: `${SITE_URL}/pages-sitemap.xml`, count: 38, lastmod: '2026-10-13T10:39:00+00:00' },
      { name: 'categories-sitemap.xml', loc: `${SITE_URL}/categories-sitemap.xml`, count: 155, lastmod: '2022-10-11T10:14:00+00:00' },
      { name: 'institutes-sitemap.xml', loc: `${SITE_URL}/institutes-sitemap.xml`, count: 625, lastmod: '2022-10-21T12:00:02+00:00' },
      { name: 'departments-sitemap.xml', loc: `${SITE_URL}/departments-sitemap.xml`, count: 62, lastmod: '2025-10-08T18:34:06+00:00' },
      { name: 'results-sitemap.xml', loc: `${SITE_URL}/results-sitemap.xml`, count: 102, lastmod: '2026-09-21T08:26:21+00:00' },
      { name: 'admit-cards-sitemap.xml', loc: `${SITE_URL}/admit-cards-sitemap.xml`, count: 119, lastmod: '2026-10-01T06:31:55+00:00' },
    ];
  }

  const normalizedSitemaps = sitemaps.map((sm) => {
    const loc = normalizeSitemapLoc(sm.loc || sm.name || '');
    let pathName = sm.name ? `/${sm.name.replace(/^\/+|\/+$/g, '')}` : loc;
    if (!sm.name) {
      try {
        pathName = new URL(loc).pathname;
      } catch {
        pathName = loc;
      }
    }
    return {
      ...sm,
      loc,
      pathName,
      lastmod: sm.lastmod || new Date().toISOString(),
    };
  });

  const generatedDate = formatNowDate();

  if (await shouldRenderHtmlSitemap(request)) {
    const totalIndexedUrls = normalizedSitemaps.reduce(
      (sum, sm) => sum + (Number(sm.count) || 0),
      0
    );
    const rowsHtml = normalizedSitemaps
      .map((sm, idx) => {
        const dt = formatDateTimeParts(sm.lastmod);
        const countDisplay =
          sm.count !== undefined && sm.count !== null
            ? Number(sm.count).toLocaleString('en-US')
            : '-';
        return `<tr>
          <td class="col-center serial-col">${idx + 1}</td>
          <td><a href="${escapeHtml(sm.pathName)}">${escapeHtml(sm.loc)}</a></td>
          <td class="col-center"><span class="count-pill">${escapeHtml(countDisplay)}</span></td>
          <td class="datetime"><div class="date">${escapeHtml(dt.date)}</div>${dt.time ? `<div class="time">${escapeHtml(dt.time)}</div>` : ''}</td>
        </tr>`;
      })
      .join('');

    const tableHtml =
      normalizedSitemaps.length === 0
        ? '<div class="empty">No sitemaps found.</div>'
        : `<div class="table-scroll"><table><thead><tr><th class="col-center" style="width:68px">S.No.</th><th style="width:55%">Sitemaps URL</th><th class="col-center" style="width:15%">URL Count</th><th style="width:24%">Last Updated</th></tr></thead><tbody>${rowsHtml}</tbody></table></div>`;

    const html = buildHtmlDocument({
      title: 'XML Sitemap Index',
      subtitle: `This XML Sitemap Index contains ${normalizedSitemaps.length} sitemap${normalizedSitemaps.length === 1 ? '' : 's'} covering ${totalIndexedUrls.toLocaleString('en-US')} URLs, generated on ${generatedDate}.`,
      breadcrumbHtml: `<a href="/">Home</a> <span>&rsaquo;</span> <span>Sitemap Index</span>`,
      tableHtml,
      rawXmlHref: '/sitemap.xml?format=xml',
      totalRows: normalizedSitemaps.length,
    });

    return new Response(html, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'private, no-store, no-cache, must-revalidate',
        Vary: 'Sec-Fetch-Dest, Accept, User-Agent',
      },
    });
  }

  const xmlEntries = normalizedSitemaps
    .map(
      (sm) => `    <sitemap>
        <loc>${escapeXml(sm.loc)}</loc>
        <lastmod>${escapeXml(sm.lastmod)}</lastmod>
    </sitemap>`
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<!-- This sitemap index was generated on ${generatedDate} by Education Masters -->
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${xmlEntries}
</sitemapindex>
`;

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=0, must-revalidate',
      Vary: 'Sec-Fetch-Dest, Accept, User-Agent',
    },
  });
}

const FALLBACK_PAGES = [
  { loc: `${SITE_URL}/departments/`, priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { loc: `${SITE_URL}/expiring-jobs/`, priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { loc: `${SITE_URL}/privacy-policy/`, priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { loc: `${SITE_URL}/terms-of-service/`, priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { loc: `${SITE_URL}/editorial-policy/`, priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { loc: `${SITE_URL}/admit-cards/`, priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { loc: `${SITE_URL}/results/`, priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { loc: `${SITE_URL}/categories/`, priority: '0.5', changefreq: 'monthly', lastmod: '2022-08-10T10:55:00+00:00' },
  { loc: `${SITE_URL}/subjects/`, priority: '0.5', changefreq: 'monthly', lastmod: '2022-08-10T10:55:00+00:00' },
  { loc: `${SITE_URL}/blogs/`, priority: '0.5', changefreq: 'monthly', lastmod: '2022-08-10T10:55:00+00:00' },
  { loc: `${SITE_URL}/institutes/`, priority: '0.5', changefreq: 'monthly', lastmod: '2022-08-10T10:55:00+00:00' },
  { loc: `${SITE_URL}/author/`, priority: '0.5', changefreq: 'monthly', lastmod: '2022-08-10T10:55:00+00:00' },
  { loc: `${SITE_URL}/contact-us/`, priority: '0.5', changefreq: 'monthly', lastmod: '2022-08-10T10:55:00+00:00' },
  { loc: `${SITE_URL}/disclaimer/`, priority: '0.5', changefreq: 'monthly', lastmod: '2022-08-10T10:55:00+00:00' },
  { loc: `${SITE_URL}/refer-and-earn/`, priority: '0.5', changefreq: 'monthly', lastmod: '2022-08-10T10:55:00+00:00' },
  { loc: `${SITE_URL}/about-us/`, priority: '0.5', changefreq: 'monthly', lastmod: '2022-08-17T08:03:00+00:00' },
  { loc: `${SITE_URL}/jobs/`, priority: '0.5', changefreq: 'monthly', lastmod: '2022-08-17T12:18:00+00:00' },
  { loc: `${SITE_URL}/home/`, priority: '0.5', changefreq: 'monthly', lastmod: '2022-09-14T18:30:00+00:00' },
  { loc: `${SITE_URL}/`, priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { loc: `${SITE_URL}/jobs-expiring-in-30-days/`, priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { loc: `${SITE_URL}/syllabus/`, priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { loc: `${SITE_URL}/mock-tests/`, priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { loc: `${SITE_URL}/mock-test/`, priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { loc: `${SITE_URL}/mcq-questions/`, priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { loc: `${SITE_URL}/typing-test/`, priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { loc: `${SITE_URL}/leaderboard/`, priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { loc: `${SITE_URL}/authors/`, priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { loc: `${SITE_URL}/articles/`, priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { loc: `${SITE_URL}/article/`, priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { loc: `${SITE_URL}/terms-and-conditions/`, priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { loc: `${SITE_URL}/dmca/`, priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { loc: `${SITE_URL}/education/`, priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { loc: `${SITE_URL}/state/`, priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { loc: `${SITE_URL}/admit-card/`, priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { loc: `${SITE_URL}/result/`, priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { loc: `${SITE_URL}/category/`, priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { loc: `${SITE_URL}/department/`, priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { loc: `${SITE_URL}/search/`, priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
];

const SITEMAP_TYPE_LABELS = {
  jobs: 'Jobs XML Sitemap',
  blogs: 'Blogs XML Sitemap',
  pages: 'Pages XML Sitemap',
  categories: 'Categories XML Sitemap',
  institutes: 'Institutes XML Sitemap',
  departments: 'Departments XML Sitemap',
  results: 'Results XML Sitemap',
  'admit-cards': 'Admit Cards XML Sitemap',
  admitcards: 'Admit Cards XML Sitemap',
};

/**
 * Generate XML Sub-Sitemap (urlset)
 */
export async function generateSubSitemap(type, page = 1, request) {
  let urls = [];

  try {
    const apiBase = getApiBaseUrl();
    const res = await fetch(`${apiBase}/sitemap/urls/${type}?page=${page}&limit=1000`, {
      cache: 'no-store',
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.urls && Array.isArray(data.urls)) {
        urls = data.urls;
      }
    }
  } catch (err) {
    if (err?.digest === 'DYNAMIC_SERVER_USAGE') throw err;
    console.error(`Failed to fetch ${type} sitemap urls:`, err?.message);
  }

  if ((!urls || urls.length === 0) && type === 'pages') {
    urls = FALLBACK_PAGES;
  }

  const generatedDate = formatNowDate();

  if (await shouldRenderHtmlSitemap(request)) {
    const label = SITEMAP_TYPE_LABELS[type] || 'XML Sitemap';
    const subName = page > 1 ? `${type}-sitemap${page}.xml` : `${type}-sitemap.xml`;
    const rowsHtml = urls
      .map((item, idx) => {
        const dt = formatDateTimeParts(item.lastmod);
        const pVal = parseFloat(item.priority || '0.5');
        const pClass =
          pVal >= 0.8 ? 'priority--high' : pVal >= 0.6 ? 'priority--medium' : 'priority--low';
        const pLabel = pVal >= 0.8 ? 'High' : pVal >= 0.6 ? 'Medium' : 'Low';
        const freq = String(item.changefreq || 'daily');
        const freqLabel = freq.charAt(0).toUpperCase() + freq.slice(1);
        const imgCount = Array.isArray(item.images) ? item.images.length : 0;

        return `<tr>
          <td class="col-center serial-col">${idx + 1}</td>
          <td><a href="${escapeHtml(item.loc)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.loc)}</a></td>
          <td class="col-center"><span class="count-pill">${imgCount}</span></td>
          <td class="col-center"><span class="freq-pill">${escapeHtml(freqLabel)}</span></td>
          <td class="col-center"><span class="priority ${pClass}">${pLabel} (${escapeHtml(Math.round(pVal * 100))}%)</span></td>
          <td class="datetime"><div class="date">${escapeHtml(dt.date)}</div>${dt.time ? `<div class="time">${escapeHtml(dt.time)}</div>` : ''}</td>
        </tr>`;
      })
      .join('');

    const tableHtml =
      urls.length === 0
        ? '<div class="empty">This sitemap does not contain any URLs yet.</div>'
        : `<div class="table-scroll"><table><thead><tr><th class="col-center" style="width:68px">S.No.</th><th style="width:44%">URL</th><th class="col-center" style="width:10%">Images</th><th class="col-center" style="width:12%">Frequency</th><th class="col-center" style="width:13%">Priority</th><th style="width:16%">Last Updated</th></tr></thead><tbody>${rowsHtml}</tbody></table></div>`;

    const html = buildHtmlDocument({
      title: `${label}${page > 1 ? ` (Part ${page})` : ''}`,
      subtitle: `This XML Sitemap contains ${Number(urls.length).toLocaleString('en-US')} URL${urls.length === 1 ? '' : 's'} and was generated on ${generatedDate}.`,
      breadcrumbHtml: `<a href="/">Home</a> <span>&rsaquo;</span> <a href="/sitemap.xml">Sitemap Index</a> <span>&rsaquo;</span> <span>${escapeHtml(label)}</span>`,
      tableHtml,
      rawXmlHref: `/${subName}?format=xml`,
      totalRows: urls.length,
    });

    return new Response(html, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'private, no-store, no-cache, must-revalidate',
        Vary: 'Sec-Fetch-Dest, Accept, User-Agent',
      },
    });
  }

  const xmlUrls = urls
    .map((item) => {
      let imageXml = '';
      if (item.images && Array.isArray(item.images) && item.images.length > 0) {
        imageXml = item.images
          .map(
            (img) => `\n        <image:image>\n            <image:loc>${escapeXml(img)}</image:loc>\n        </image:image>`
          )
          .join('');
      }

      return `    <url>
        <loc>${escapeXml(item.loc)}</loc>
        <lastmod>${escapeXml(item.lastmod || new Date().toISOString())}</lastmod>
        <changefreq>${escapeXml(item.changefreq || 'daily')}</changefreq>
        <priority>${escapeXml(item.priority || '0.8')}</priority>${imageXml}
    </url>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<!-- This sitemap was generated on ${generatedDate} by Education Masters -->
<urlset
    xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
    xmlns:xhtml="http://www.w3.org/1999/xhtml"
    xmlns:image="https://www.google.com/schemas/sitemap-image/1.1"
>
${xmlUrls}
</urlset>
`;

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=0, must-revalidate',
      Vary: 'Sec-Fetch-Dest, Accept, User-Agent',
    },
  });
}
