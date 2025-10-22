const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 }
  });
  const page = await context.newPage();

  // Capture console
  page.on('console', msg => console.log(`[${msg.type().toUpperCase()}]`, msg.text()));

  try {
    console.log('=== Reproducing User Screenshot ===\n');
    
    await page.goto('http://localhost:3000/projects/create', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);

    // Fill in EXACTLY as user's screenshot shows
    await page.fill('input[placeholder="PROJ_2024_001"]', 'PROJ_2024_001');
    await page.fill('input[placeholder="Fantasy Landscape Series"]', 'Fantasy Landscape Series');
    await page.fill('textarea[placeholder="A collection of mystical fantasy landscapes..."]', 'A collection of mystical fantasy landscapes');
    await page.fill('textarea[placeholder="A breathtaking fantasy landscape..."]', 'A breathtaking fantasy landscape');
    
    // Click generate prompt
    const generatePromptBtn = await page.$('button:has-text("Generate")');
    if (generatePromptBtn) {
      await generatePromptBtn.click();
      await page.waitForTimeout(1000);
    }

    // Take screenshot before generation
    await page.screenshot({ path: 'exact-before-gen.png', fullPage: true });

    // Select Imagen 4 Ultra (as shown in screenshot)
    const selects = await page.$$('select');
    if (selects.length >= 2) {
      await selects[1].selectOption('imagen-4-ultra');
      console.log('\nSelected Imagen 4 Ultra');
      await page.waitForTimeout(1000);
    }

    console.log('\nGenerating with Imagen 4 Ultra...');
    const generateButton = await page.$('button:has-text("Generate Images")');
    await generateButton.click();
    
    // Wait for generation (Imagen can take longer)
    console.log('Waiting for generation (max 90 seconds)...');
    let generated = false;
    for (let i = 0; i < 90; i++) {
      await page.waitForTimeout(1000);
      
      const count = await page.evaluate(() => {
        const match = document.body.textContent.match(/Generated Images \((\d+)\)/);
        return match ? match[1] : '0';
      });
      
      if (count !== '0') {
        console.log(`\n✅ Generated! Count: ${count}`);
        generated = true;
        break;
      }
      
      if (i % 15 === 0 && i > 0) {
        console.log(`  ... ${i}s elapsed`);
      }
    }

    if (!generated) {
      console.log('\n⚠️  Generation timed out');
      await page.screenshot({ path: 'exact-timeout.png', fullPage: true });
      await browser.close();
      return;
    }

    // Wait for thumbnail to load
    await page.waitForTimeout(4000);

    // Take screenshot matching user's view
    await page.screenshot({ path: 'exact-after-gen.png', fullPage: true });

    // Check thumbnail state
    const thumbInfo = await page.evaluate(() => {
      const img = document.querySelector('img[alt="Generated"]');
      if (!img) return { found: false };
      
      const parent = img.parentElement;
      const computedImg = window.getComputedStyle(img);
      const computedParent = parent ? window.getComputedStyle(parent) : null;
      
      return {
        found: true,
        img: {
          src: img.src,
          complete: img.complete,
          naturalWidth: img.naturalWidth,
          naturalHeight: img.naturalHeight,
          width: img.width,
          height: img.height,
          opacity: computedImg.opacity,
          display: computedImg.display,
          visibility: computedImg.visibility,
        },
        parent: computedParent ? {
          backgroundColor: computedParent.backgroundColor,
          width: parent.offsetWidth,
          height: parent.offsetHeight,
        } : null,
      };
    });

    console.log('\n=== Thumbnail State ===');
    console.log(JSON.stringify(thumbInfo, null, 2));

    // Zoom in on the thumbnail
    const genArea = await page.$('div:has-text("Generated Images")');
    if (genArea) {
      await genArea.screenshot({ path: 'exact-thumbnail-closeup.png' });
      console.log('\nThumbnail closeup saved');
    }

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    await page.screenshot({ path: 'exact-error.png', fullPage: true });
  }

  await browser.close();
  console.log('\n=== Test Complete ===');
})();


