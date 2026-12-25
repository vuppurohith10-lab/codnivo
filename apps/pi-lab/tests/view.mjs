import { chromium } from "playwright";
const browser = await chromium.launch();
const [width = 1440, height = 900, cmd = ""] = process.argv.slice(2);
const page = await browser.newPage({
  viewport: { width: +width, height: +height },
});
page.on("console", (e) => console.log(e.text().slice(0, 400)));
page.on("pageerror", console.log);
await page.goto(process.env.SIM_URL || "http://127.0.0.1:5173/");
await page.waitForTimeout(2200);
if(cmd==="builder")await page.getByRole("button",{name:"Build circuit"}).click()
if(cmd==="add")await page.getByRole("button",{name:"Add component"}).click()
if(process.argv[5]){await page.getByRole("button",{name:"Examples"}).click();await page.locator(".menu button").filter({hasText:process.argv[5]}).click();await page.waitForTimeout(500)}
if (cmd === "run") {
  await page.getByText("Run simulation", { exact: true }).click();
  await page
    .locator(".Running,.Error,.Finished")
    .waitFor({ timeout: 16000 })
    .catch(() => {});
  await page.waitForTimeout(580);
  console.log(await page.locator(".logs").innerText());
}
await page.screenshot({ path: "/tmp/pi.png", fullPage: true });
await browser.close();
