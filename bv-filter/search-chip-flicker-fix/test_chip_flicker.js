/* 검색 화면 성별 칩 깜빡임 회귀 테스트 — 라이브 검색 화면을 Chromium 으로 열고 bv_gender.js 만 바꿔 끼운다.
   사용: node test_chip_flicker.js <bv_gender.js | --live> [--g=w] [--pc]
     --live  : 파일을 바꿔 끼우지 않고 사이트가 지금 내려주는 bv_gender.js 그대로 잰다(배포 확인용)
     --g=w|m : 진입 주소에 g= 를 달고 연다(스킨 v1 은 이 값을 기억해 되칠했다)
     --pc    : www 데스크톱 화면(PC 검색 스킨에는 v1 블록이 없어 원래 깜빡임이 없다 — 대조용)
   매 프레임(rAF) 켜진 칩을 기록해, 누른 칩에 도달한 뒤 다른 칩이 켜지면 깜빡임으로 센다.
   '보이는 상품' 해시가 수정 전후 같으면 거르기 결과는 그대로다.
   기대: 기존 라이브 파일 = 깜빡임 있음(종료 1), apply_fix.py 적용본 = 깜빡임 없음(종료 0). */
const { chromium, devices } = require("playwright");
const fs = require("fs");

const file = process.argv[2];
if (!file) { console.error("사용: node test_chip_flicker.js <bv_gender.js | --live> [--g=w] [--pc]"); process.exit(2); }
const LIVE = file === "--live";
const js = LIVE ? null : fs.readFileSync(file, "utf8");
const entryG = ((process.argv.find((a) => a.startsWith("--g=")) || "").split("=")[1]) || "";
const PC = process.argv.includes("--pc");
const HOST = PC ? "https://www.bonovista.com" : "https://m.bonovista.com";

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext(PC ? { viewport: { width: 1440, height: 900 } } : { ...devices["iPhone 13"] });
  const page = await ctx.newPage();
  if (!LIVE) await page.route(/\/bono_main\/bv_gender\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: js }));
  const served = [];                                                 /* 실제로 실행된 번들 판(첫 줄 at·수정 표식) */
  page.on("response", async (r) => { if (/\/bono_main\/bv_gender\.js/.test(r.url())) { try { const t = await r.text(); served.push((t.match(/at:"([^"]+)"/) || [])[1] + (t.includes("var __srch") ? " (검색 칩 수정 포함)" : " (수정 없음)")); } catch (e) {} } });
  await page.addInitScript(() => {
    window.__log = [];
    let last = null;
    (function tick() {
      const box = document.querySelector(".bv-gt");
      const on = box ? [...box.querySelectorAll("a[data-g]")].filter((a) => /(^| )on( |$)/.test(a.className)).map((a) => a.getAttribute("data-g")).join("+") || "-" : null;
      if (on !== last) { window.__log.push([Math.round(performance.now()), on]); last = on; }
      requestAnimationFrame(tick);
    })();
  });

  await page.goto(HOST + "/product/search.html?keyword=leather" + (entryG ? "&g=" + entryG : ""), { waitUntil: "load", timeout: 60000 });
  await page.waitForTimeout(4000);                                   /* 검색 화면 늦은 재거르기(400·1500·3000ms) 이후부터 잰다 */

  const SEQ = ["w", "w", "m", "all", "m"];                         /* 두 번째 w = 이미 켜진 칩 다시 누르기 */
  const marks = [], vis = [];
  for (const g of SEQ) {
    marks.push([await page.evaluate(() => Math.round(performance.now())), g]);
    if (PC) await page.click(`.bv-gt a[data-g="${g}"]`); else await page.tap(`.bv-gt a[data-g="${g}"]`);
    await page.waitForTimeout(2500);
    vis.push(await page.evaluate(() => {
      const ids = [...document.querySelectorAll("ul.prdList > li")].filter((li) => getComputedStyle(li).display !== "none").map((li) => {
        const a = li.querySelector("strong.name a") || li.querySelector("a"), h = (a && a.getAttribute("href")) || "";
        const x = h.match(/\/(\d{3,7})\/category/) || h.match(/product_no=(\d+)/); return x ? x[1] : "?";
      });
      let h = 0; for (const c of ids.join(",")) h = (h * 31 + c.charCodeAt(0)) | 0;
      return ids.length + " #" + (h >>> 0).toString(16);
    }));
  }

  const log = await page.evaluate(() => window.__log);
  let bad = 0;
  marks.forEach(([t, g], i) => {
    const end = marks[i + 1] ? marks[i + 1][0] : Infinity;
    const states = log.filter(([ts]) => ts >= t && ts < end);
    const prev = log.filter(([ts]) => ts < t).pop();
    const already = !!prev && prev[1] === g;
    const hit = already ? -1 : states.findIndex(([, s]) => s === g);
    const reached = already || hit >= 0;
    const flick = (hit < 0 && !already ? states : states.slice(hit + 1)).filter(([, s]) => s !== g);
    let dur = 0;
    for (let k = hit + 1; k < states.length; k++) if (states[k][1] !== g) dur += (states[k + 1] ? states[k + 1][0] : states[k][0]) - states[k][0];
    if (flick.length || !reached) bad++;
    console.log(`누름 ${g.padEnd(3)} 변화: ${states.map(([ts, s]) => `${s}@+${ts - t}ms`).join(" → ") || "(없음)"}  `
      + `${flick.length ? `✗ 깜빡임 ${flick.length}회·약 ${dur}ms` : reached ? "✓" : "✗ 목표 미도달"}  보이는 상품 ${vis[i]}`);
  });
  if (served.length) console.log(`\n실행된 bv_gender.js: ${served.join(", ")}`);
  console.log(bad ? `\n깜빡임 있음 (${bad}/${marks.length})` : "\n깜빡임 없음");
  await browser.close();
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
