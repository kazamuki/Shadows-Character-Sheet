// The Chromium that phone-check and browser-check drive, through playwright-core (a devDependency that brings no browser of its own):
// $PHONE_CHECK_BROWSER (a path) if set, Playwright's own if installed (the cloud image has it), otherwise installed Chrome (GitHub's
// runners have it) or Edge. With none of them it throws: neither check may pass by not looking.
import { chromium } from "playwright-core";

export async function launch(type = chromium, env = process.env) {
  const tries = env.PHONE_CHECK_BROWSER
    ? [{ executablePath: env.PHONE_CHECK_BROWSER }]
    : [{}, { channel: "chrome" }, { channel: "msedge" }];
  const failures = [];
  for (const opts of tries) {
    try { return await type.launch(opts); }
    catch (e) { failures.push(`${JSON.stringify(opts)}: ${e.message.split("\n")[0]}`); }
  }
  throw new Error(`no Chromium to drive. Set PHONE_CHECK_BROWSER to one, or run \`npx playwright-core install chromium\`.\n  ${failures.join("\n  ")}`);
}
