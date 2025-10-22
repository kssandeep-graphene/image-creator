const { chromium } = require('playwright');
const fs = require('fs');

(async () => {
  const browser = await chromium.launch({ 
    headless: true,
    args: ['--disable-blink-features=AutomationControlled']
  });
  
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    // Clear any cached data
    ignoreHTTPSErrors: true,
  });
  
  const page = await context.newPage();

  // Capture all console messages
  const consoleLogs = [];
  page.on('console', msg => {
    const log = `[${msg.type().toUpperCase()}] ${msg.text()}`;
    consoleLogs.push(log);
    console.log(log);
  });

  page.on('pageerror', err => {
    const log = `[PAGE ERROR] ${err.message}`;
    consoleLogs.push(log);
    console.log(log);
  });

  // Track network requests
  const imageRequests = [];
  page.on('request', request => {
    if (request.url().includes('blob.core.windows.net') || request.resourceType() === 'image') {
      imageRequests.push({
        url: request.url(),
        method: request.method(),
        resourceType: request.resourceType()
      });
    }
  });

  page.on('response', async response => {
    if (response.url().includes('blob.core.windows.net')) {
      const headers = response.headers();
      console.log(`\n[AZURE RESPONSE] ${response.status()} ${response.url()}`);
      console.log('CORS Headers:', {
        'access-control-allow-origin': headers['access-control-allow-origin'] || 'NOT SET',
        'content-type': headers['content-type']
      });
    }
  });

  try {
    console.log('=== Testing Project Detail Page Image Loading ===\n');

    // First, get a valid project ID
    console.log('Step 1: Fetching project list...');
    const projectsResponse = await page.request.get('http://localhost:3000/api/projects');
    const projectsData = await projectsResponse.json();
    
    if (!projectsData.projects || projectsData.projects.length === 0) {
      console.log('❌ No projects found in database');
      await browser.close();
      return;
    }

    const firstProject = projectsData.projects[0];
    console.log(`Found project: ${firstProject.name} (ID: ${firstProject.id})`);
    console.log(`Images count: ${firstProject.images.length}`);

    if (firstProject.images.length === 0) {
      console.log('⚠️  Project has no images. Skipping test.');
      await browser.close();
      return;
    }

    const imageUrl = firstProject.images[0].thumbnailUrl || firstProject.images[0].url;
    console.log(`First image URL: ${imageUrl}\n`);

    // Navigate to project detail page
    console.log(`Step 2: Navigating to project detail page...`);
    const projectUrl = `http://localhost:3000/projects/${firstProject.id}`;
    console.log(`URL: ${projectUrl}\n`);
    
    await page.goto(projectUrl, { waitUntil: 'networkidle', timeout: 30000 });
    
    // Wait for images to load
    console.log('Step 3: Waiting for page to fully load...');
    await page.waitForTimeout(5000);

    // Take screenshot
    console.log('Step 4: Taking screenshots...');
    await page.screenshot({ path: 'project-page-full.png', fullPage: true });
    console.log('✓ Full page screenshot saved');

    // Screenshot just the image area
    const imageArea = await page.$('div.grid.grid-cols-2');
    if (imageArea) {
      await imageArea.screenshot({ path: 'project-page-images.png' });
      console.log('✓ Image area screenshot saved');
    }

    // Analyze image elements
    console.log('\nStep 5: Analyzing image elements...');
    const imageAnalysis = await page.evaluate(() => {
      const images = document.querySelectorAll('img[alt="Generated"]');
      
      return Array.from(images).map((img, index) => {
        const rect = img.getBoundingClientRect();
        const computedStyle = window.getComputedStyle(img);
        const parent = img.parentElement;
        const parentStyle = parent ? window.getComputedStyle(parent) : null;
        
        return {
          index,
          src: img.src,
          alt: img.alt,
          complete: img.complete,
          naturalWidth: img.naturalWidth,
          naturalHeight: img.naturalHeight,
          displayWidth: rect.width,
          displayHeight: rect.height,
          visibility: {
            display: computedStyle.display,
            visibility: computedStyle.visibility,
            opacity: computedStyle.opacity,
            zIndex: computedStyle.zIndex,
          },
          position: {
            top: rect.top,
            left: rect.left,
          },
          parent: parentStyle ? {
            backgroundColor: parentStyle.backgroundColor,
            overflow: parentStyle.overflow,
          } : null,
        };
      });
    });

    console.log('\n=== Image Analysis ===');
    console.log(JSON.stringify(imageAnalysis, null, 2));

    // Check for errors
    const hasImages = imageAnalysis.length > 0;
    const imageLoaded = imageAnalysis.some(img => img.complete && img.naturalWidth > 0);
    const imageVisible = imageAnalysis.some(img => 
      img.visibility.opacity === '1' && 
      img.visibility.display !== 'none' &&
      img.visibility.visibility !== 'hidden'
    );

    console.log('\n=== Test Results ===');
    console.log('Image elements found:', imageAnalysis.length);
    console.log('Image loaded successfully:', imageLoaded ? '✅' : '❌');
    console.log('Image visible:', imageVisible ? '✅' : '❌');

    if (imageAnalysis.length > 0) {
      const img = imageAnalysis[0];
      console.log('\nFirst Image Details:');
      console.log('  URL:', img.src);
      console.log('  Complete:', img.complete);
      console.log('  Natural size:', `${img.naturalWidth}x${img.naturalHeight}`);
      console.log('  Display size:', `${img.displayWidth}x${img.displayHeight}`);
      console.log('  Opacity:', img.visibility.opacity);
      console.log('  Display:', img.visibility.display);
    }

    // Check for CORS errors
    const corsErrors = consoleLogs.filter(log => 
      log.toLowerCase().includes('cors') || 
      log.toLowerCase().includes('access-control')
    );

    if (corsErrors.length > 0) {
      console.log('\n⚠️  CORS Errors Found:');
      corsErrors.forEach(err => console.log('  ', err));
    }

    // Save logs
    fs.writeFileSync('project-page-logs.txt', consoleLogs.join('\n'));
    console.log('\n✓ Logs saved to project-page-logs.txt');

    // Direct image test
    console.log('\nStep 6: Testing direct image access...');
    if (imageUrl) {
      const directPage = await context.newPage();
      try {
        const response = await directPage.goto(imageUrl, { timeout: 10000 });
        console.log('Direct image access:');
        console.log('  Status:', response?.status());
        console.log('  Content-Type:', response?.headers()['content-type']);
        console.log('  CORS:', response?.headers()['access-control-allow-origin'] || 'NOT SET');
      } catch (err) {
        console.log('❌ Failed to access image directly:', err.message);
      }
      await directPage.close();
    }

  } catch (error) {
    console.error('\n❌ Test Error:', error.message);
    console.error(error.stack);
    await page.screenshot({ path: 'project-page-error.png', fullPage: true });
  }

  await browser.close();
  console.log('\n=== Test Complete ===');
})();


