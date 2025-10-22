const { chromium } = require('playwright');
const fs = require('fs');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 }
  });
  const page = await context.newPage();

  // Capture all logs
  const logs = [];
  page.on('console', msg => {
    const log = `[${msg.type().toUpperCase()}] ${msg.text()}`;
    logs.push(log);
    console.log(log);
  });

  page.on('pageerror', err => {
    const log = `[PAGE ERROR] ${err.message}`;
    logs.push(log);
    console.log(log);
  });

  try {
    console.log('\n=== TEST: Generate Image with Imagen and Check Thumbnail ===\n');
    
    await page.goto('http://localhost:3000/projects/create', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);

    console.log('Step 1: Fill in form details');
    await page.fill('input[placeholder="PROJ_2024_001"]', `IMG_TEST_${Date.now()}`);
    await page.fill('input[placeholder="Fantasy Landscape Series"]', 'Imagen Test');
    await page.fill('textarea[placeholder="A breathtaking fantasy landscape..."]', 'A serene mountain lake at sunset');
    
    // Generate output prompt
    const generatePromptBtn = await page.$('button:has-text("Generate")');
    if (generatePromptBtn) {
      await generatePromptBtn.click();
      await page.waitForTimeout(500);
    }

    console.log('\nStep 2: Using default Seedream V4 model (faster)');
    // Seedream V4 is already selected by default
    await page.waitForTimeout(500);

    console.log('\nStep 3: Click Generate Images');
    await page.screenshot({ path: 'before-generation.png', fullPage: true });
    
    const generateButton = await page.$('button:has-text("Generate Images")');
    await generateButton.click();
    
    console.log('\nStep 4: Wait for generation (max 60 seconds)...');
    let imageGenerated = false;
    for (let i = 0; i < 60; i++) {
      await page.waitForTimeout(1000);
      
      const count = await page.evaluate(() => {
        const match = document.body.textContent.match(/Generated Images \((\d+)\)/);
        return match ? match[1] : '0';
      });
      
      if (count !== '0') {
        console.log(`\n✅ Image generated! Count: ${count}`);
        imageGenerated = true;
        break;
      }
      
      if (i % 10 === 0 && i > 0) {
        console.log(`  ... still waiting (${i}s elapsed)`);
      }
    }

    if (!imageGenerated) {
      console.log('\n❌ No image generated after 60 seconds');
      await page.screenshot({ path: 'generation-timeout.png', fullPage: true });
      await browser.close();
      process.exit(1);
    }

    // Wait a bit more for thumbnail to load
    await page.waitForTimeout(3000);

    console.log('\nStep 5: Inspect thumbnail element');
    
    const thumbnailInfo = await page.evaluate(() => {
      // Find all thumbnail-related elements
      const thumbnailDivs = document.querySelectorAll('[class*="thumbnail"]');
      const generatedImages = document.querySelectorAll('img[alt="Generated"]');
      const allImages = document.querySelectorAll('img');
      
      // Get detailed info about the first thumbnail
      const firstThumbnail = generatedImages[0];
      if (!firstThumbnail) {
        return {
          found: false,
          message: 'No img[alt="Generated"] found'
        };
      }

      const styles = window.getComputedStyle(firstThumbnail);
      const parent = firstThumbnail.parentElement;
      const parentStyles = parent ? window.getComputedStyle(parent) : null;
      
      return {
        found: true,
        img: {
          src: firstThumbnail.src,
          alt: firstThumbnail.alt,
          width: firstThumbnail.width,
          height: firstThumbnail.height,
          naturalWidth: firstThumbnail.naturalWidth,
          naturalHeight: firstThumbnail.naturalHeight,
          complete: firstThumbnail.complete,
          currentSrc: firstThumbnail.currentSrc,
          display: styles.display,
          visibility: styles.visibility,
          opacity: styles.opacity,
          position: styles.position,
        },
        parent: parent ? {
          tagName: parent.tagName,
          className: parent.className,
          width: parent.offsetWidth,
          height: parent.offsetHeight,
          backgroundColor: parentStyles.backgroundColor,
          overflow: parentStyles.overflow,
        } : null,
        totalThumbnailDivs: thumbnailDivs.length,
        totalGeneratedImages: generatedImages.length,
        totalImages: allImages.length,
      };
    });

    console.log('\n=== Thumbnail Analysis ===');
    console.log(JSON.stringify(thumbnailInfo, null, 2));

    // Take screenshots
    await page.screenshot({ path: 'after-generation-full.png', fullPage: true });
    
    // Screenshot just the generation area
    const generationArea = await page.$('div:has-text("Generated Images")');
    if (generationArea) {
      await generationArea.screenshot({ path: 'generation-area.png' });
    }

    // Check if image actually loaded
    const imageLoaded = await page.evaluate(() => {
      const img = document.querySelector('img[alt="Generated"]');
      if (!img) return false;
      return img.complete && img.naturalHeight !== 0;
    });

    console.log('\n=== Result ===');
    console.log('Image element exists:', thumbnailInfo.found);
    console.log('Image loaded successfully:', imageLoaded);
    
    if (thumbnailInfo.found && thumbnailInfo.img) {
      console.log('Image src:', thumbnailInfo.img.src);
      console.log('Image complete:', thumbnailInfo.img.complete);
      console.log('Natural dimensions:', `${thumbnailInfo.img.naturalWidth}x${thumbnailInfo.img.naturalHeight}`);
      console.log('Display:', thumbnailInfo.img.display);
      console.log('Opacity:', thumbnailInfo.img.opacity);
    }

    // Save logs
    fs.writeFileSync('imagen-test-logs.txt', logs.join('\n'));
    console.log('\nLogs saved to imagen-test-logs.txt');

  } catch (error) {
    console.error('\n❌ Test error:', error.message);
    console.error(error.stack);
    await page.screenshot({ path: 'test-error.png', fullPage: true });
  }

  await browser.close();
  console.log('\n=== Test Complete ===');
})();

