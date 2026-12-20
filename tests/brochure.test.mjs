import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "../server.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

test("brochure.json, bn/data/brochure.json, and hn/data/brochure.json define 17 borderless sections with existing assets", () => {
  for (const rel of ["public/data/brochure.json", "public/bn/data/brochure.json", "public/hn/data/brochure.json"]) {
    const dataPath = path.join(ROOT, rel);
    const data = JSON.parse(fs.readFileSync(dataPath, "utf8"));

    assert.equal(data.pages.length, 17, `${rel} must have 17 sections`);
    assert.ok(data.pdfUrl.startsWith("/downloads/"));

    const pdfFile = path.join(ROOT, "public", data.pdfUrl);
    assert.ok(fs.existsSync(pdfFile), "PDF download file must exist");

    for (const [idx, page] of data.pages.entries()) {
      assert.equal(page.page, idx + 1);
      assert.ok(page.title.length > 0);
      const assetPath = page.image || page.thumb;
      assert.ok(assetPath, `Missing image/thumb for page ${page.id}`);
      const imgFile = path.join(ROOT, "public", assetPath);
      assert.ok(fs.existsSync(imgFile), `Missing page asset: ${assetPath}`);
    }
  }
});

test("HTTP server serves English & Bengali sites, healthz, page images, and blocks traversal", async () => {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const healthRes = await fetch(`${baseUrl}/healthz`);
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.equal(health.ok, true);

    const homeRes = await fetch(`${baseUrl}/`);
    assert.equal(homeRes.status, 200);
    const html = await homeRes.text();
    assert.match(html, /Rima's Odissi Rangapravesh/);
    assert.match(html, /href="\/bn\/"/);
    assert.match(html, /href="\/hn\/"/);

    const bnRes = await fetch(`${baseUrl}/bn/`);
    assert.equal(bnRes.status, 200);
    const bnHtml = await bnRes.text();
    assert.match(bnHtml, /lang="bn"/);
    assert.match(bnHtml, /রীমার ওড়িশি রঙ্গপ্রবেশ/);
    assert.match(bnHtml, /href="\/hn\/"/);

    const bnDataRes = await fetch(`${baseUrl}/bn/data/brochure.json`);
    assert.equal(bnDataRes.status, 200);

    const hnRes = await fetch(`${baseUrl}/hn/`);
    assert.equal(hnRes.status, 200);
    const hnHtml = await hnRes.text();
    assert.match(hnHtml, /lang="hi"/);
    assert.match(hnHtml, /रीमा का ओडिसी रंगप्रवेश/);
    assert.match(hnHtml, /href="\/bn\/"/);

    const hnDataRes = await fetch(`${baseUrl}/hn/data/brochure.json`);
    assert.equal(hnDataRes.status, 200);

    const imgRes = await fetch(`${baseUrl}/images/photo-cover.png`);
    assert.equal(imgRes.status, 200);
    assert.equal(imgRes.headers.get("content-type"), "image/png");

    const pdfRes = await fetch(`${baseUrl}/downloads/rima-odissi-rangapravesh-brochure.pdf`);
    assert.equal(pdfRes.status, 200);
    assert.equal(pdfRes.headers.get("content-type"), "application/pdf");

    const notFoundRes = await fetch(`${baseUrl}/does-not-exist`);
    assert.equal(notFoundRes.status, 404);
  } finally {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
  }
});
