const puppeteer = require('puppeteer');

(async () => {
  console.log('Launching browser...');
  const browser = await puppeteer.launch({
    headless: "new",
    defaultViewport: { width: 1920, height: 1080 } // Use 1080p
  });
  const page = await browser.newPage();
  
  console.log('Navigating to app...');
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle0' });
  
  console.log('Waiting 3s for boot sequence...');
  await new Promise(r => setTimeout(r, 3000));
  
  console.log('Clicking to bypass boot...');
  await page.click('body');
  
  console.log('Waiting for menu buttons...');
  await page.waitForSelector('.menu-btn', { timeout: 10000 });
  await new Promise(r => setTimeout(r, 1000));
  
  console.log('Navigating to Editor...');
  await page.evaluate(() => {
    const btns = document.querySelectorAll('.menu-btn');
    for (let btn of btns) {
      if (btn.innerText.includes('EDITOR')) {
        btn.click();
        return;
      }
    }
  });
  
  console.log('Waiting for Editor UI...');
  await page.waitForSelector('.panel-left', { timeout: 10000 });
  await new Promise(r => setTimeout(r, 1500));
  
  console.log('Taking screenshot of editorscreen...');
  await page.screenshot({ path: 'editorscreen.png' });

  await browser.close();
  console.log('Done.');
})();
