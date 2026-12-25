import {strict as assert} from "node:assert";
import {chromium} from "playwright";
import {preview} from "vite";

const server=await preview({preview:{host:"127.0.0.1",port:4273}});
const browser=await chromium.launch();
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[];
page.setDefaultTimeout(30000);
page.on("pageerror",e=>{errors.push(e.message);console.log("page error",e.message)});
const b=name=>page.getByRole("button",{name,exact:true});
const click=name=>b(name).click();
const settled=()=>page.waitForFunction(()=>!document.querySelector(".viewport canvas").dataset.moving);
const snap=async name=>{
  await page.waitForTimeout(380);
  await page.screenshot({path:"/tmp/bench-"+name+".png"});
};
async function verifyWidth(width,height){
 await page.setViewportSize({width,height});
 await page.waitForTimeout(340);
 const issue=await page.evaluate(()=>{
    const rect=s=>document.querySelector(s).getBoundingClientRect();
    return [document.documentElement.scrollWidth>innerWidth,rect(".scene-switch").right>rect(".signal-control").left,rect(".camtools").right>innerWidth+1,
      ...Array.from(document.querySelectorAll(".gpio-part")).map(x=>x.clientWidth+1<x.scrollWidth)];
 });
 assert.ok(!issue.includes(true),width+" overflow "+issue);
}
try{
 await page.goto(server.resolvedUrls.local[0]);
 await page.locator(".viewport canvas").waitFor();
 await settled();
 await snap("ready");
 await click("Run simulation");
 await page.locator(".state.Running").waitFor();
 await page.locator(".gpio-part.lit").first().waitFor();
 assert.equal(await page.locator(".level-trace").count(),3);
 await page.waitForFunction(()=>Array.from(document.querySelectorAll(".level-trace path:last-of-type")).some(el=>el.getAttribute("d")?.includes("V")));
 await snap("running");
 await click("Signal flow");
 assert.equal(await page.locator(".level-trace").count(),0);
 await click("Signal flow");
 await click("Stop simulation");
 console.log("GPIO activity and signal switch passed");
 await page.evaluate(()=>{
   const c=document.querySelector(".viewport canvas");
   window.views=[];
   const obs=new MutationObserver(()=>{if(c.dataset.moving) window.views.push(performance.now())});
   obs.observe(c,{attributes:true,attributeFilter:["data-moving"]});
 });
 await click("Desk view");
 await settled();
 await snap("desk");
 await click("Focus Pi screen");
 await settled();
 await click("Focus circuit");
 await settled();
 await click("Top view");
 await settled();
 await click("Angled view");
 await settled();
 assert.ok(await page.evaluate(()=>window.views.length>=5));
 await page.evaluate(()=>{
   const go=name=>document.querySelector('[aria-label="'+name+'"]').click();
   go("Desk view");go("Focus circuit");go("Desk view");go("Reset view");
 });
 await settled();
 assert.equal(await b("Focus circuit").getAttribute("aria-pressed"),"true");
 console.log("3D camera moves, top projection and rapid reversal passed");
 await click("Pinout");
 await snap("pins");
 await click("3D View");
 await click("Build circuit");
 await click("Filter SPI");
 await click("ILI9341 TFT LCD");
 await snap("builder");
 await click("Cancel");
 await page.emulateMedia({reducedMotion:"reduce"});
 await click("Desk view");
 await click("Focus circuit");
 await click("Zoom in");
 await b("120%").waitFor();
 await click("Reset view");
 await settled();
 await click("Devices");
 assert.equal(await page.evaluate(()=>document.querySelector(".workbench").getAnimations({subtree:true}).length),0);
 await click("3D View");
 assert.equal(await page.evaluate(()=>window.views.length),await page.evaluate(()=>window.views.filter(t=>t<performance.now()).length));
 await page.evaluate(()=>window.views=[]);
 await click("Top view");
 await click("Reset view");
 assert.equal(await page.evaluate(()=>window.views.length),0);
 console.log("Reduced motion, zoom and tab switching passed");
 for(const width of [1366,1024,860,630,390,360,320]){
    await verifyWidth(width,width>860?768:800);
    if([1024,390,320].includes(width))await snap(width);
 }
 assert.deepEqual(errors,[]);
 console.log("Desktop and mobile controls passed");
} catch(e) {
 await snap("failure");
 throw e;
} finally{await browser.close();await server.close()}
