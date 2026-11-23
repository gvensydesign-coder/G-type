import { mkdirSync, writeFileSync } from "node:fs";
import { diffSfnt, createSuite, openPage, openEditor, openDistortGroup, setSlider, exportFormat, fontInfo, assert, eq, sleep } from "./lib.mjs";

const variantInk = () => `(()=>{const cv=[...document.querySelectorAll('#dst-vars canvas')];return cv.map((c,i)=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let ink=0,h=0;for(let j=0;j<d.length;j+=4){if(d[j+3]>0)ink++;h=(h*31+d[j]+d[j+1]*3+d[j+2]*7+d[j+3]*11)|0}const r=c.getBoundingClientRect();return {i,ink,h,w:c.width,hh:c.height,bw:Math.round(r.width),bh:Math.round(r.height)}})})()`;

export default async function run() {
  const t = createSuite("distort");
  const page = await openPage();
  try {
    await openEditor(page);
    const baseline = await exportFormat(page, "ttf");
    await openDistortGroup(page);

    await t.check("«Искажение» group is inside the «Настройки» drawer, right after «Наклон и ритм»", async () => {
      const r = await page.ev(`(()=>{const h=[...document.querySelectorAll('#pcard #params > .grp > h5, #pcard #params h5')].map(e=>e.textContent.trim());
        const g=document.querySelector('#gt-dst-grp');return {h,inDrawer:!!g.closest('#pcard'),vis:g.offsetWidth>0,
        prev:g.previousElementSibling&&g.previousElementSibling.querySelector('h5')?.textContent.trim()}})()`);
      assert(r.inDrawer && r.vis, "group missing or invisible: " + JSON.stringify(r));
      assert(r.h.indexOf("Искажение") === r.h.indexOf("Наклон и ритм") + 1, "order: " + r.h.join(" | "));
      eq(r.prev, "Наклон и ритм", "previous sibling group");
    });

    const px = () => page.ev(`(()=>{const c=document.querySelector('#dst-cv');const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let h=0,ink=0;for(let i=0;i<d.length;i+=4){h=(h*31+d[i]+d[i+1]*3+d[i+2]*7+d[i+3]*11)|0;if(d[i+3]>0)ink++}return {h,ink,w:c.width,hh:c.height}})()`);
    await t.check("changing a slider changes the sample canvas pixels", async () => {
      await setSlider(page, "dst-r-twist", 0);
      const a = await px();
      assert(a.ink > 100, "sample canvas is empty: " + JSON.stringify(a));
      await setSlider(page, "dst-r-twist", 70);
      const b = await px();
      assert(a.h !== b.h, "canvas pixels did not change for twist=70");
      await setSlider(page, "dst-r-slant", 20);
      const c = await px();
      assert(c.h !== b.h, "canvas pixels did not change for slant=20");
    });

    await t.check("all-zero sliders export a TTF byte-identical to the baseline", async () => {
      await page.ev(`window.__GT_DISTORT_API.set({slant:0,sx:100,sy:100,jit:0,twist:0,lens:0,wave:0,noise:0,spikes:0,slice:0,pix:0})`);
      await sleep(600);
      assert(!(await page.ev(`window.__GT_DISTORT_API.active()`)), "distortion still active at zero");
      const z = await exportFormat(page, "ttf");
      assert(z.bytes.length === baseline.bytes.length, `size ${z.bytes.length} vs baseline ${baseline.bytes.length}`);
      const bad = diffSfnt(z.bytes, baseline.bytes);
      assert(!bad.length, "tables differ from baseline: " + bad.join(","));
    });

    await t.check("a non-zero effect exports a different, valid TTF", async () => {
      await setSlider(page, "dst-r-twist", 70);
      assert(await page.ev(`window.__GT_DISTORT_API.active()`), "distortion not active");
      const d = await exportFormat(page, "ttf");
      assert(diffSfnt(d.bytes, baseline.bytes).includes("glyf"), "distorted TTF has the same glyf table as baseline");
      const info = fontInfo(d.bytes);
      assert(info.glyphs > 100 && info.cmap > 100, "font looks empty: " + JSON.stringify(info));
    });

    await t.check("«Варианты»: five separate previews with ink", async () => {
      await setSlider(page, "dst-r-twist", 55);
      await page.ev(`(()=>{document.querySelector('#dst-var').checked=true;document.querySelector('#dst-var').dispatchEvent(new Event('change',{bubbles:true}))})()`);
      await sleep(900);
      const rows = await page.ev(variantInk());
      assert(rows.length === 5, "want 5 variant canvases, got " + rows.length);
      rows.forEach((r) => assert(r.ink > 40, "variant " + r.i + " empty: " + JSON.stringify(r)));
      const hashes = new Set(rows.map((r) => r.h));
      assert(hashes.size >= 3, "variants look identical: " + JSON.stringify(rows.map((r) => r.h)));
      const overlap = await page.ev(`(()=>{const cv=[...document.querySelectorAll('#dst-vars canvas')].filter(c=>c.getBoundingClientRect().width>0);if(cv.length<2)return false;for(let i=0;i<cv.length;i++)for(let j=i+1;j<cv.length;j++){const a=cv[i].getBoundingClientRect(),b=cv[j].getBoundingClientRect();const ox=Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left));const oy=Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));if(ox*oy>0.45*a.width*a.height)return true}return false})()`);
      assert(!overlap, "variant canvases overlap");
      mkdirSync("/tmp/gx/out", { recursive: true });
      for (let i = 0; i < 5; i++) {
        const b64 = await page.ev(`document.querySelectorAll('#dst-vars canvas')[${i}].toDataURL('image/png').split(',')[1]`);
        writeFileSync(`/tmp/gx/out/dst-variants-${i}.png`, Buffer.from(b64, "base64"));
      }
    });

    const stagePx = () =>
      page.ev(
        `(()=>{const c=document.querySelector('#stage');const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let h=0,ink=0;for(let i=0;i<d.length;i+=4){h=(h*31+d[i]+d[i+1]*3+d[i+2]*7+d[i+3]*11)|0;if(d[i+3]>0)ink++}return {h,ink}})()`
      );
    await t.check("«Применить к образцу» refreshes the main sample", async () => {
      await setSlider(page, "dst-r-twist", 0);
      await page.ev(`document.querySelector('#dst-apply').click()`);
      await sleep(700);
      const before = await stagePx();
      await setSlider(page, "dst-r-twist", 62);
      await page.ev(`document.querySelector('#dst-apply').click()`);
      await sleep(900);
      const after = await stagePx();
      assert(after.ink > 100, "stage sample empty after apply");
      assert(after.h !== before.h, "apply did not refresh distorted sample on stage");
      assert(await page.ev(`window.__GT_DISTORT_API.active()`), "distortion inactive after apply");
    });

    await t.check("effect chips toggle the matching slider", async () => {
      await page.ev(`window.__GT_DISTORT_API.set({twist:0,lens:0,wave:0,noise:0,spikes:0,slice:0,pix:0})`);
      await sleep(400);
      const off = await page.ev(`[...document.querySelectorAll('#dst-fxnames .chip')].map(b=>({id:b.dataset.fx,on:b.classList.contains('on'),pressed:b.getAttribute('aria-pressed')}))`);
      off.forEach((c) => assert(!c.on && c.pressed === "false", JSON.stringify(c)));
      await page.ev(`(()=>{document.querySelector('#dst-fxnames [data-fx=noise]').click()})()`);
      await sleep(500);
      const v = await page.ev(`+document.querySelector('#dst-r-noise').value`);
      const on = await page.ev(`document.querySelector('#dst-fxnames [data-fx=noise]').getAttribute('aria-pressed')`);
      assert(v > 0, "noise chip did not enable effect");
      assert(on === "true", "noise chip not pressed");
      await page.ev(`(()=>{document.querySelector('#dst-fxnames [data-fx=noise]').click()})()`);
      await sleep(400);
      assert((await page.ev(`+document.querySelector('#dst-r-noise').value`)) === 0, "noise chip did not turn effect off");
    });

    await t.check("«Разброс поворота» disabled until «Свои на букву»", async () => {
      await page.ev(`window.__GT_DISTORT_API.set({jit:0},{perLetter:false})`);
      await sleep(600);
      const off = await page.ev(`(()=>{const e=document.querySelector('#dst-r-jit');const h=document.querySelector('.dst-letter-hint');return {dis:!!e&&e.disabled,hint:!!h&&!h.hidden,title:h&&h.textContent}})()`);
      assert(off.dis && off.hint, "jit not disabled with hint: " + JSON.stringify(off));
      await page.ev(`(()=>{const p=document.querySelector('#dst-per');p.checked=true;p.dispatchEvent(new Event('change',{bubbles:true}))})()`);
      await sleep(500);
      const on = await page.ev(`(()=>({dis:document.querySelector('#dst-r-jit').disabled,hint:document.querySelector('.dst-letter-hint').hidden}))()`);
      assert(!on.dis && on.hint, "jit not enabled with per-letter: " + JSON.stringify(on));
    });

    await t.check("jit hint does not cover the «Настройки» drawer title", async () => {
      const lay = await page.ev(`(()=>{const title=[...document.querySelectorAll('#pcard h2,#pcard .pc-h,h2')].find(e=>/настройки/i.test(e.textContent||''));const hint=document.querySelector('.dst-letter-hint');if(!title||!hint||hint.hidden)return {ok:true};const a=title.getBoundingClientRect(),b=hint.getBoundingClientRect();const ox=Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left));const oy=Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));return {ok:!(ox>0&&oy>0),ox,oy}})()`);
      assert(lay.ok, "hint overlaps settings title: " + JSON.stringify(lay));
    });
  } finally { page.close(); }
  return t.results;
}
