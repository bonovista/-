/* 칩 B3 확인 — 실사이트를 열고, 스킨 사용자 CSS(optimizer_user.php) 응답에서 "바꾸기 전" 11줄을 chip_b3.css 로 바꿔 끼운 뒤 계산된 스타일을 본다.
   사용: node test_chip_b3.js [저장 폴더] [--live]      (playwright 필요)
   --live 를 붙이면 바꿔 끼우지 않고 지금 사이트를 그대로 확인한다(카페24 반영 뒤).
   - 카페24 에 올리기 전에 "스킨에서 그 줄을 이 블록으로 바꾸면 이렇게 된다"를 그대로 재현한다. 순서·선택자 강도까지 실제와 같다.
   - 필터 패널은 색인 서버(bv-data…workers.dev)를 받아야 열린다. 못 받는 환경이면 같은 마크업의 패널을 붙여서 칩 모양만 본다.
   - 저장 폴더에 before-/after- 모바일·PC 스크린샷을 남긴다. */
const fs = require("fs");
const path = require("path");
const { chromium, devices } = require("playwright");

/* --live: 바꿔 끼우지 않고 지금 사이트를 그대로 본다 — 카페24 에 붙여 넣은 뒤 반영됐는지 확인할 때 */
const LIVE = process.argv.includes("--live");
const OUT = process.argv.slice(2).find((a) => !a.startsWith("--")) || path.join(__dirname, "shots");
const URL = "https://bonovista.com/product/list.html?cate_no=24";
const ORANGE = "rgb(194, 85, 26)", INK = "rgb(28, 27, 24)", HAIR = "rgb(230, 230, 227)", WHITE = "rgb(255, 255, 255)", GRAY = "rgb(111, 103, 92)";

const OLD = [
  "html .bv-ft{border-bottom-color:#E6E6E3}",
  "html .bv-sqt{border-right-color:#E6E6E3;border-bottom-color:#E6E6E3;border-left-color:#E6E6E3}",
  "html .bv-sqt-go{border-color:#E6E6E3}",
  "html .bv-ft-chip{border-color:#E6E6E3}",
  "html .bv-ft-chip.sel{background-color:#F0F0EE;border-color:#F0F0EE}",
  "html.bv-gt-page body .bv-gt a{border-top-color:#E6E6E3;border-right-color:#E6E6E3;border-left-color:#E6E6E3}",
  "html.bv-gt-page body .bv-gt a.on{border-color:transparent}",
  "html.bv-gt-page body .bv-gt-ind{background-color:#F0F0EE}",
  "html.bv-gt-page body .bv-gt a[data-ft]{background-color:#191510;border-color:#191510}",
  "html.bv-gt-page body .bv-gt a[data-ft]:hover{background-color:#3A342C;border-color:#3A342C}",
  "html.bv-gt-page body .bv-gt a[data-ft].act{background-color:#F0F0EE;border-color:#F0F0EE}",
].join("");
/* 카페24 최적화기처럼 주석·줄바꿈을 걷어 낸다 */
const NEW = fs.readFileSync(path.join(__dirname, "chip_b3.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").split("\n").map((l) => l.trim()).filter(Boolean).join("");

/* 색인을 못 받을 때 붙이는 패널 — filter_ui 의 panel()/chipHTML() 과 같은 마크업 */
const MOCK = () => {
  const chip = (f, v, label, cnt, sel) => `<button type="button" class="bv-ft-chip${cnt === null ? " solo" : ""}${sel ? " sel" : ""}${cnt === 0 && !sel ? " zero" : ""}" data-f="${f}" data-v="${v}">${label}${cnt === null ? "" : "<i>" + cnt.toLocaleString("en-US") + "</i>"}</button>`;
  const row = (f, lab, inner) => `<div class="bv-ft-row" data-f="${f}"><span class="bv-ft-lab">${lab}</span><div class="bv-ft-chips">${inner}</div></div>`;
  const p = document.createElement("div"); p.className = "bv-ft"; p.setAttribute("data-mock", "1");
  p.innerHTML = row("o", "Sort", chip("o", 1, "낮은 가격순", null) + chip("o", 2, "높은 가격순", null))
    + row("a", "Stock", '<span class="bv-ft-tot">19,622</span>' + chip("a", 1, "재고만", null))
    + row("s", "Size", [["XS", 61], ["S", 1284], ["M", 2906], ["L", 2113], ["XL", 940]].map((x, i) => chip("s", i, x[0], x[1], i === 2)).join(""))
    + row("m", "Material", [["울", 1904], ["캐시미어", 214], ["리넨", 486], ["실크", 302], ["가죽", 732], ["스웨이드", 0]].map((x, i) => chip("m", i, x[0], x[1], i === 0)).join(""))
    + '<div class="bv-ft-foot"><span class="bv-ft-note">사이즈는 실측 기준 — 상의 어깨(어깨 없으면 가슴) · 하의 인치. 여성/남성 범위가 다릅니다.</span><a class="bv-ft-reset" href="#">Reset</a></div>';
  const gt = document.querySelector(".bv-gt"); gt.parentNode.insertBefore(p, gt.nextSibling);
  document.documentElement.classList.add("bv-ft-open");
  const t = document.querySelector(".bv-gt a[data-ft] span"); if (t && !t.querySelector("b")) t.insertAdjacentHTML("beforeend", " · <b>2</b>");
};

async function open(browser, opt, rewrite) {
  const ctx = await browser.newContext(opt);
  let swapped = 0, seen = 0;
  if (rewrite) {
    await ctx.route(/optimizer_user\.php.*type=css/, async (route) => {
      const res = await route.fetch(); let body = await res.text(); seen++;
      if (body.includes(OLD)) { body = body.replace(OLD, NEW); swapped++; }
      await route.fulfill({ response: res, body, headers: { ...res.headers(), "content-type": "text/css" } });
    });
  }
  const page = await ctx.newPage();
  await page.goto(URL, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector(".bv-gt a[data-ft]", { timeout: 30000 });
  await page.waitForTimeout(2500);
  await page.click(".bv-gt a[data-ft]");
  const real = await page.waitForFunction(() => document.documentElement.classList.contains("bv-ft-open"), null, { timeout: 6000 }).then(() => true, () => false);
  if (real) { /* 진짜 패널: Size 세 번째(M)·Material 첫 번째(울)를 눌러 둔다 — 칩 글자에 건수가 붙어 있어 data-v 로 고른다 */
    for (const sel of ['.bv-ft-row[data-f="s"] .bv-ft-chip[data-v="2"]', '.bv-ft-row[data-f="m"] .bv-ft-chip[data-v="0"]']) { const b = page.locator(".bv-ft " + sel).first(); if (await b.count()) await b.click(); await page.waitForTimeout(500); }
  } else await page.evaluate(MOCK);
  await page.mouse.move(2, 2);                                              /* 누른 뒤 남은 hover 를 걷는다 */
  await page.waitForTimeout(600);
  return { ctx, page, real, swapped, seen };
}

async function shot(page, file, W) {
  const box = await page.evaluate(() => { const a = document.querySelector(".bv-gt").getBoundingClientRect(), p = document.querySelector(".bv-ft"), b = p ? p.getBoundingClientRect() : a; return { top: a.top + scrollY, bottom: Math.max(a.bottom, b.bottom) + scrollY }; });
  await page.screenshot({ path: file, clip: { x: 0, y: Math.max(0, box.top - 50), width: W, height: box.bottom - box.top + 80 } });
}

let fail = 0;
const check = (label, got, want) => { const ok = got === want; if (!ok) fail++; console.log(`${ok ? "PASS" : "FAIL"}  ${label}: ${got}${ok ? "" : "  (기대 " + want + ")"}`); };

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  for (const [name, opt, W] of [["mo", { ...devices["iPhone 13"] }, 390], ["pc", { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 }, 1440]]) {
    const before = await open(browser, opt, false);
    await shot(before.page, path.join(OUT, `before-${name}.png`), W); await before.ctx.close();

    const r = await open(browser, opt, !LIVE);
    console.log(`\n# ${name} — 사용자 CSS ${r.seen}개 중 ${r.swapped}개 교체 · 패널 ${r.real ? "실제" : "모의(색인 서버 못 받음)"}`);
    if (!LIVE) check("바꾸기 전 블록을 찾아 교체", r.swapped >= 1, true);
    const c = await r.page.evaluate(() => {
      /* 탭에 color·border-color 전환(0.2초)이 걸려 있어, 클래스를 바꾸고 바로 읽으면 중간값이 나온다 — 재는 동안만 끈다 */
      const nt = document.createElement("style"); nt.textContent = "*,*::before,*::after{transition:none!important}"; document.head.appendChild(nt);
      const cs = (el) => getComputedStyle(el), gt = document.querySelector(".bv-gt");
      const on = gt.querySelector("a.on"), off = gt.querySelector("a:not(.on):not([data-ft])"), ft = gt.querySelector("a[data-ft]"), ind = document.querySelector(".bv-gt-ind");
      const chip = document.querySelector(".bv-ft-chip:not(.sel):not(.zero)"), sel = document.querySelector(".bv-ft-chip.sel");
      /* .act 는 스킨 v1 칩 스크립트가 className 을 덮어써 사라질 수 있어, 붙이자마자 같은 틱에서 읽는다 */
      const hadAct = ft.classList.contains("act"); ft.classList.remove("act"); const ftOff = { bg: cs(ft).backgroundColor, bd: cs(ft).borderTopColor, color: cs(ft).color };
      ft.classList.add("act"); const ftAct = cs(ft).borderTopColor; if (!hadAct) ft.classList.remove("act");
      const ob = on.getBoundingClientRect(), gb = gt.getBoundingClientRect();
      const hit = document.elementFromPoint(ob.left + ob.width / 2, gb.bottom - 0.5);
      let bgEl = gt, bg = "rgba(0, 0, 0, 0)"; while (bgEl && (bg = cs(bgEl).backgroundColor) === "rgba(0, 0, 0, 0)") bgEl = bgEl.parentElement;
      const res = {
        line: cs(gt).borderBottomColor, onBd: cs(on).borderTopColor, onColor: cs(on).color, onBg: cs(on).backgroundColor, onMb: cs(on).marginBottom,
        covers: !!hit && (hit === on || on.contains(hit)), offColor: cs(off).color, offBd: cs(off).borderTopColor, ind: ind ? cs(ind).backgroundColor : "없음",
        ftOff, ftAct, ftB: ft.querySelector("b") ? cs(ft.querySelector("b")).color : "없음",
        chipBd: chip ? cs(chip).borderTopColor : "없음", chipR: chip ? cs(chip).borderTopLeftRadius : "없음",
        selBd: sel ? cs(sel).borderTopColor : "없음", selColor: sel ? cs(sel).color : "없음", selBg: sel ? cs(sel).backgroundColor : "없음", selI: sel && sel.querySelector("i") ? cs(sel.querySelector("i")).color : "없음",
        pageBg: bg,
      };
      nt.remove();
      return res;
    });
    check("탭 기준선 = 오렌지", c.line, ORANGE);
    check("켜진 탭 테두리 = 오렌지", c.onBd, ORANGE);
    check("켜진 탭 글자 = 오렌지", c.onColor, ORANGE);
    check("켜진 탭이 기준선을 덮음(서류철 탭)", c.covers, true);
    check("켜진 탭 바탕 = 목록 바탕", c.onBg, c.pageBg);
    check("꺼진 탭 글자 #6F675C", c.offColor, GRAY);
    check("꺼진 탭 테두리 #E6E6E3", c.offBd, HAIR);
    check("회색 미끄럼 면 없음", c.ind, "rgba(0, 0, 0, 0)");
    check("Filter 바탕 흰색(검정 아님)", c.ftOff.bg, WHITE);
    check("Filter 테두리 #E6E6E3", c.ftOff.bd, HAIR);
    check("Filter 글자 먹색", c.ftOff.color, INK);
    check("Filter 열림(.act) 테두리 = 오렌지", c.ftAct, ORANGE);
    check("Filter 건수 = 오렌지", c.ftB, ORANGE);
    check("칩 테두리 #E6E6E3", c.chipBd, HAIR);
    check("칩 모서리 각짐", c.chipR, "0px");
    check("켜진 칩 테두리 = 오렌지", c.selBd, ORANGE);
    check("켜진 칩 글자 = 오렌지", c.selColor, ORANGE);
    check("켜진 칩 바탕 흰색", c.selBg, WHITE);
    check("켜진 칩 건수 = 오렌지", c.selI, ORANGE);
    await shot(r.page, path.join(OUT, `after-${name}.png`), W);
    await r.ctx.close();
  }
  await browser.close();
  console.log(fail ? `\n실패 ${fail}` : "\n모두 통과");
  process.exit(fail ? 1 : 0);
})();
