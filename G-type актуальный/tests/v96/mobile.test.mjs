import { mkdirSync, writeFileSync } from "node:fs";
import { createSuite, openPage, openEditor, sleep, assert, URL_ } from "./lib.mjs";

const OUT = "/tmp/gx/out";

async function enableTouch(page) {
  await page.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await page.send("Emulation.setEmitTouchEventsForMouse", { enabled: true, configuration: "mobile" });
}

async function shot(page, file) {
  mkdirSync(OUT, { recursive: true });
  const r = await page.send("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: false });
  const data = r && (r.data || (r.result && r.result.data));
  assert(data, "captureScreenshot returned no data");
  writeFileSync(`${OUT}/${file}`, Buffer.from(data, "base64"));
}

async function gotoQ(page, hash, w, h, q) {
  await page.viewport(w, h);
  await enableTouch(page);
  await page.send("Storage.clearDataForOrigin", { origin: "http://127.0.0.1:4177", storageTypes: "all" });
  await page.send("Page.navigate", { url: `${URL_}?${q}&t=${Date.now()}#${hash}` });
  await sleep(500);
  for (let i = 0; i < 80; i++) {
    if (await page.ev(`document.readyState==="complete"&&!!document.querySelector(".rail")&&location.hash==="#${hash}"`).catch(() => false)) break;
    await sleep(250);
  }
  for (let i = 0; i < 40; i++) {
    if (await page.ev(`!!document.getElementById("gtype-mobile-sheets")`).catch(() => false)) break;
    await sleep(200);
  }
  await sleep(700);
}

async function openMobileEditor(page) {
  await gotoQ(page, "edit", 390, 844, "onb=0");
  await page.ev(`document.querySelector('#onb-skip')?.click()`);
  await sleep(400);
  const id = await page.ev(`(0,eval)("S").fontId`);
  assert(id === "volt", `editor font ${id}, want volt`);
}

async function openSettings(page) {
  await page.ev(`(()=>{const pc=document.querySelector('#pcard');if(pc.dataset.open!=='1')document.querySelector('#rb-edit').click()})()`);
  await sleep(700);
}

export default async function run() {
  const t = createSuite("mobile");
  const page = await openPage();
  try {
    await t.check("mobile patch #gtype-mobile-sheets is present", async () => {
      await gotoQ(page, "home", 390, 844, "onb=0");
      assert(await page.ev(`!!document.getElementById("gtype-mobile-sheets")`), "style#gtype-mobile-sheets missing");
    });

    await openMobileEditor(page);
    await openSettings(page);

    await t.check("390: specimen stays under settings scrim while a slider moves", async () => {
      const before = await page.ev(`(()=>{
        const spec=document.querySelector('#specbox');const card=document.querySelector('#pcard.dw[data-open="1"]');
        if(!spec||!card)return null;
        const r=spec.getBoundingClientRect(),edit=document.querySelector('#view-edit');
        const scrim=edit&&getComputedStyle(edit,'::before').content!=='none';
        return {specY:r.top,cardTop:card.getBoundingClientRect().top,hasScrim:!!edit&&edit.matches(':has(#pcard.dw[data-open="1"])')};
      })()`);
      assert(before && before.hasScrim, "settings sheet or scrim not active");
      await page.ev(`(()=>{const e=document.querySelector('#p_wt');if(!e)return;e.value=String(Math.min(+e.max,+e.value+12));e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))})()`);
      await sleep(600);
      const after = await page.ev(`(()=>{
        const edit=document.querySelector('#view-edit');const card=document.querySelector('#pcard.dw[data-open="1"]');
        if(!edit||!card)return {ok:false,why:'no edit/card'};
        const before=getComputedStyle(edit,'::before');
        const scrim=before.content&&before.content!=='none'&&parseFloat(before.opacity)>.5;
        const z=parseInt(getComputedStyle(card).zIndex,10);
        return {ok:scrim&&z>=45,z,scrim,opacity:before.opacity};
      })()`);
      assert(after.ok, "settings stack broken after slider: " + JSON.stringify(after));
    });

    await t.check("390: light/dark settings screenshots", async () => {
      await openMobileEditor(page);
      await page.ev(`document.documentElement.setAttribute("data-theme","dark")`);
      await sleep(300);
      await openSettings(page);
      await shot(page, "mob-settings-dark.png");
      await page.ev(`document.documentElement.setAttribute("data-theme","light")`);
      await sleep(300);
      await openSettings(page);
      await shot(page, "mob-settings-light.png");
    });

    await t.check("1440: editor keeps side drawer geometry (unchanged)", async () => {
      await page.goto("edit", 1440, 900);
      await page.ev(`document.querySelector('#onb-skip')?.click()`);
      await sleep(300);
      await page.ev(`(()=>{const pc=document.querySelector('#pcard');if(pc.dataset.open!=='1')document.querySelector('#rb-edit').click()})()`);
      await sleep(700);
      const geom = await page.ev(`(()=>{
        const st=document.querySelector('#stagebox');const pc=document.querySelector('#pcard.dw[data-open="1"]');
        if(!st||!pc)return null;
        const ml=parseFloat(getComputedStyle(st).marginLeft)||0;
        return {marginLeft:ml,pcFixed:getComputedStyle(pc).position==='fixed',w:innerWidth};
      })()`);
      assert(geom && geom.w >= 1061, "viewport");
      assert(geom.marginLeft >= 300, `stage margin-left ${geom.marginLeft}, want >=300 at 1440`);
    });

    await t.check("1000: settings sheet does not use mobile scrim", async () => {
      await page.viewport(1000, 900);
      await page.ev(`location.reload()`);
      await sleep(2000);
      await page.ev(`document.querySelector('#onb-skip')?.click()`);
      await sleep(400);
      await page.ev(`(()=>{const pc=document.querySelector('#pcard');if(pc.dataset.open!=='1')document.querySelector('#rb-edit').click()})()`);
      await sleep(700);
      const mob = await page.ev(`(()=>{
        const edit=document.querySelector('#view-edit');
        if(!edit||!edit.matches(':has(#pcard.dw[data-open="1"])'))return {open:false};
        const st=getComputedStyle(edit,'::before');
        return {open:true,beforeContent:st.content,beforeOpacity:st.opacity};
      })()`).catch(() => ({ open: false }));
      assert(mob.open, "settings not open");
      assert(mob.beforeContent === "none" || mob.beforeOpacity === "0", "mobile scrim leaked to 1000px");
    });

    await gotoQ(page, "edit", 390, 844, "onb=0");
    await page.ev(`(0,eval)("libOpen")('pixel')`);
    await sleep(1600);
    await page.ev(`document.querySelector('#onb-skip')?.click()`);
    await sleep(400);
    await page.ev(`(()=>{const b=document.querySelector('[data-mode=pxb]');if(b)b.click()})()`);
    await sleep(700);

    await t.check("390 pixel: brush hint uses «касание», not «клик»", async () => {
      const ni = await page.ev(`(()=>{const e=document.querySelector('#ninfo');return e&&e.textContent?e.textContent.trim():''})()`);
      assert(ni.length > 0, "ninfo empty");
      assert(!/клик/i.test(ni), `ninfo still says клик: ${ni}`);
      assert(/касание/i.test(ni), `ninfo should mention касание: ${ni}`);
    });

    await t.check("390 pixel: ninfo does not overlap the canvas tool panel", async () => {
      const o = await page.ev(`(()=>{
        const ni=document.querySelector('#ninfo');const tools=document.querySelector('#view-edit .tools');
        if(!ni||!tools||!ni.textContent.trim())return {ok:false,why:'missing'};
        const a=ni.getBoundingClientRect(),b=tools.getBoundingClientRect();
        const overlap=!(a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom);
        return {ok:!overlap,nTop:a.top,tTop:b.top};
      })()`);
      assert(o.ok, "ninfo overlaps .tools: " + JSON.stringify(o));
      await shot(page, "mob-pixel-hint.png");
    });

    await t.check("after first onboarding, welcome coach tour does not auto-start", async () => {
      await gotoQ(page, "home", 390, 844, "onb=1&tour=1");
      await sleep(900);
      const onbOpen = await page.ev(`(()=>{const o=document.getElementById('onb');return !!(o&&!o.hidden)})()`);
      assert(onbOpen, "ONB did not open with ?onb=1");
      await page.ev(`document.querySelector('#onb-skip')?.click()`);
      await sleep(1200);
      const st = await page.ev(`(()=>{
        const el=document.querySelector('#tour');
        const active=!!(el&&!el.hidden&&el.classList.contains('blk')&&el.classList.contains('on'));
        const seen=window.TOUR&&TOUR.seen('welcome');
        return {active,seen};
      })()`);
      assert(!st.active, "welcome coach tour started after ONB");
      assert(st.seen, "welcome not marked seen");
    });
  } finally {
    page.close();
  }
  return t.results;
}