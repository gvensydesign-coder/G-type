import { mkdirSync, writeFileSync } from "node:fs";
import { createSuite, openPage, openEditor, exportFormat, diffSfnt, assert, sleep, HOOK_JS } from "./lib.mjs";

mkdirSync("/tmp/gx/out", { recursive: true });

async function shot(page, name) {
  try {
    const m = await page.send("Page.captureScreenshot", { format: "png" });
  const b64 = m.data || m.result?.data;
  if (!b64) return;
  writeFileSync(`/tmp/gx/out/${name}.png`, Buffer.from(b64, "base64"));
  } catch (e) {
    console.warn("screenshot", name, e.message);
  }
}

export default async function run() {
  const t = createSuite("export-ui");
  const page = await openPage();
  try {
    await openEditor(page);

    await t.check("Вольт: нет ложной плашки «Пустые знаки» в предпросмотре", async () => {
      await page.ev(`(()=>{const m=document.querySelector('#ex-list');if(m.hidden)document.querySelector('#ex-menu').click()})()`);
      await sleep(200);
      await page.ev(`document.querySelector('#onb-skip')?.click()`);
      await page.ev(`document.querySelector('#ex-list [data-x="ttf"]').click()`);
      await sleep(500);
      const warn = await page.ev(`!!document.querySelector('#xpv .xpv-warn')`);
      assert(!warn, "xpv-warn visible on full Volt");
      const names = await page.ev(`[...document.querySelectorAll('#xpv .xpv-files .f b')].map(b=>b.textContent)`);
      assert(names.length >= 2, "preview file list");
      const base = await page.ev(`(typeof psSafe==='function'?psSafe(S.family):'Volt')`);
      const wn = await page.ev(`weightOf(S.styles.regular.p).name`);
      assert(names[0] === `${base}-${wn}.ttf`, `preview name ${names[0]}`);
      await shot(page, "exp-volt-xpv");
      await page.ev(`document.querySelector('#xpv [data-xa="close"]')?.click()`);
    });

    await t.check("Имя в «Перед скачиванием» совпадает со скачанным TTF", async () => {
      const shown = await page.ev(
        `(()=>{PORT.xpvOpen('ttf');return [...document.querySelectorAll('#xpv .xpv-files .f b')].map(b=>b.textContent)})()`
      );
      await page.ev(`document.querySelector('#xpv [data-xa="close"]')?.click()`);
      const r = await exportFormat(page, "ttf");
      const expect = shown.length > 1 ? shown[shown.length - 1] : shown[0];
      assert(r.name === expect, `got ${r.name}, preview ${expect}`);
    });

    await t.check("Пропись: лоадер при скачивании; повторный экспорт отличается только head", async () => {
      await page.ev(`switchFont('propis');typeof bump==='function'&&bump();`);
      await sleep(1500);
      const res = await page.ev(`(async()=>{
        ${HOOK_JS}
        window.__cap.length=0;
        let saw=false;
        const vis=()=>{const el=document.getElementById('gt-ex-load');return !!(el&&!el.hidden)||document.documentElement.getAttribute('data-gt-ex-load')==='1'};
        const tick=setInterval(()=>{if(vis())saw=true;},30);
        PORT.xpvOpen('ttf');
        if(vis())saw=true;
        document.querySelector('#xpv [data-xa=go]').click();
        for(let i=0;i<100;i++){await new Promise(r=>setTimeout(r,300));if(window.__cap.filter(c=>c.name).length)break;}
        clearInterval(tick);
        const a=window.__cap.filter(c=>c.name).pop();
        if(!a)return {saw,err:'no cap'};
        const r=await fetch(a.href);const b=new Uint8Array(await r.arrayBuffer());
        let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode.apply(null,b.subarray(i,i+8192));
        return {saw,name:a.name,b64:btoa(s)};
      })()`);
      assert(res && res.name, res && res.err);
      assert(res.saw, "export loader not shown");
      const first = Buffer.from(res.b64, "base64");
      const second = (await exportFormat(page, "ttf")).bytes;
      const bad = diffSfnt(first, second);
      assert(bad.length === 0 || bad.every((tag) => tag === "head"), "tables differ: " + bad.join(", "));
      await shot(page, "exp-propis-dl");
    });

    await t.check("Подсказка: «31 символа», не «31 символов»", async () => {
      await page.goto("home");
      await page.ev(`document.querySelector('#draw-card')?.click()`);
      await sleep(2000);
      await page.ev(`document.querySelector('#dr-fontb')?.click()`);
      await sleep(400);
      const hint = await page.ev(`document.getElementById('dr-nmh')?.textContent||''`);
      assert(!hint.includes("31 символов"), hint);
      assert(hint.includes("31 символ"), hint);
      await shot(page, "exp-draw-hint");
    });

    await t.check("Мастер: «Мой шрифт» и шаг 2 сохраняются", async () => {
      await page.goto("home");
      await page.ev(`document.getElementById('flow-card')?.click()`);
      await sleep(600);
      await page.ev(`localStorage.setItem('gtype-flow-v1',JSON.stringify({step:2,max:2,name:'Мой шрифт',started:true,preset:'min',hints:{}}))`);
      await page.ev(`location.reload()`);
      await sleep(1200);
      await page.ev(`document.getElementById('flow-card')?.click()`);
      await sleep(400);
      const st = await page.ev(`(()=>{const GF=window.GT_FLOW;return GF?{step:GF.FL.step,name:GF.FL.name}:null})()`);
      assert(st && st.step === 2, "step " + JSON.stringify(st));
      assert(st && st.name === "Мой шрифт", "name " + JSON.stringify(st));
      await shot(page, "exp-flow-step");
    });

    await t.check("Мастер шаг 3: образец только из готовых знаков", async () => {
      await page.ev(`(()=>{const GF=window.GT_FLOW;if(GF)GF.show(3);})()`);
      await sleep(1000);
      const txt = await page.ev(`document.querySelector('#fl-sm-b .tx')?.textContent||''`);
      assert(txt.length > 0, "no sample text");
      const drawn = await page.ev(`(()=>{const GF=window.GT_FLOW,k=GF.counts();return k.L.filter(ch=>k.M[ch]==='done'||k.M[ch]==='comp');})()`);
      if (drawn.length && /[А-Яа-яЁё]/.test(txt)) {
        const letters = [...txt].filter((c) => /[А-Яа-яЁёA-Za-z]/.test(c));
        const miss = letters.filter((c) => !drawn.includes(c));
        assert(miss.length === 0, "sample uses missing " + miss.join(""));
      }
      await shot(page, "exp-flow-sample");
    });
  } finally {
    page.close();
  }
  return t.results;
}