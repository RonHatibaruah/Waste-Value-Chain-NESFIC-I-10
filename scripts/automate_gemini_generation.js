#!/usr/bin/env node

/**
 * Autonomous Gemini Pro 16:9 Widescreen Infographic Generation Bot
 * Uses Chrome DevTools Protocol & Puppeteer on port 9222
 * Google Pro Account: kalyanjit@gmail.com
 */

const fs = require('fs');
const path = require('path');
const puppeteer = require('/Users/kalyan/Downloads/2026/Sep2026/Data Centers and Way Head/node_modules/puppeteer-core');

const BASE_DIR = path.resolve(__dirname, '..');
const PROMPTS_FILE = path.join(BASE_DIR, 'scripts', 'nesfic_image_prompts.json');
const ASSETS_DIR = path.join(BASE_DIR, 'assets');

// CLI args
const args = process.argv.slice(2);
let port = 9222;
let targetId = null;
let startId = null;
let specificIds = null;
let forceOverwrite = false;
let maxCount = null;

args.forEach(arg => {
  if (arg.startsWith('--port=')) {
    port = parseInt(arg.replace('--port=', '').trim(), 10);
  } else if (arg.startsWith('--id=')) {
    targetId = parseInt(arg.replace('--id=', '').trim(), 10);
  } else if (arg.startsWith('--start=')) {
    startId = parseInt(arg.replace('--start=', '').trim(), 10);
  } else if (arg.startsWith('--ids=')) {
    specificIds = arg.replace('--ids=', '').split(',').map(s => parseInt(s.trim(), 10));
  } else if (arg.startsWith('--limit=')) {
    maxCount = parseInt(arg.replace('--limit=', '').trim(), 10);
  } else if (arg === '--force') {
    forceOverwrite = true;
  }
});

if (!fs.existsSync(PROMPTS_FILE)) {
  console.error(`❌ Error: Prompts file not found at ${PROMPTS_FILE}`);
  process.exit(1);
}

const allPrompts = JSON.parse(fs.readFileSync(PROMPTS_FILE, 'utf8'));
let queue = allPrompts.filter(item => {
  if (targetId !== null && item.id !== targetId) return false;
  if (startId !== null && item.id < startId) return false;
  if (specificIds !== null && !specificIds.includes(item.id)) return false;
  return true;
});

if (maxCount) {
  queue = queue.slice(0, maxCount);
}

console.log('\n=============================================================');
console.log('🚀 NESFIC-I-10 AUTONOMOUS INFOGRAPHIC GENERATION PIPELINE');
console.log('🎨 Style: High-Impact 16:9 Widescreen Technological Blueprint');
console.log('👤 Account: Google Pro (kalyanjit@gmail.com)');
console.log('=============================================================');
console.log(`🔌 Target Chrome Port      : ${port}`);
console.log(`📁 Target Assets Directory : ${ASSETS_DIR}`);
console.log(`📋 Total Prompts in Queue  : ${queue.length} of ${allPrompts.length}`);
if (targetId !== null) console.log(`🔍 Target Specific ID      : ${targetId}`);
console.log('=============================================================\n');

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function run() {
  let browser;
  try {
    console.log(`⏳ Connecting to Chrome on http://127.0.0.1:${port}...`);
    browser = await puppeteer.connect({
      browserURL: `http://127.0.0.1:${port}`,
      defaultViewport: null
    });
    console.log(`✅ Connected successfully to Google Chrome!`);
  } catch (err) {
    console.error(`❌ Could not connect to Google Chrome on port ${port}:`, err.message);
    process.exit(1);
  }

  const pages = await browser.pages();
  let geminiPage = pages.find(p => p.url().includes('gemini.google.com'));

  if (!geminiPage) {
    console.log(`🌐 Opening a new tab navigating to https://gemini.google.com/app...`);
    geminiPage = await browser.newPage();
    await geminiPage.goto('https://gemini.google.com/app', { waitUntil: 'networkidle2' });
  } else {
    console.log(`🌐 Found active Gemini tab: ${geminiPage.url()}`);
    await geminiPage.bringToFront();
  }

  // Verify account
  const accountEmail = await geminiPage.evaluate(() => {
    const el = document.querySelector('a[aria-label*="Google Account"], button[aria-label*="Google Account"]');
    return el ? el.getAttribute('aria-label') : 'Unknown';
  });
  console.log(`👤 Verified Google Account: ${accountEmail}\n`);

  let successCount = 0;
  let failureCount = 0;

  for (let i = 0; i < queue.length; i++) {
    const item = queue[i];
    const targetFile = path.join(ASSETS_DIR, item.filename);

    console.log(`-------------------------------------------------------------`);
    console.log(`[${i + 1}/${queue.length}] 🎨 Generating Exhibit #${item.id}: ${item.title}`);
    console.log(`   📄 Output File : assets/${item.filename}`);
    console.log(`-------------------------------------------------------------`);

    let attempts = 0;
    let generatedBuffer = null;

    while (attempts < 2 && !generatedBuffer) {
      attempts++;
      try {
        // Open a fresh chat session for clean generation
        console.log(`   ⏳ Opening fresh Gemini chat session...`);
        await geminiPage.goto('https://gemini.google.com/app', { waitUntil: 'networkidle2' });
        await sleep(2500);

        // Wait for editor
        await geminiPage.waitForSelector('.ql-editor, rich-textarea div[contenteditable="true"]', { timeout: 20000 });

        // Record initial images in page
        const existingImageUrls = await geminiPage.evaluate(() => {
          return Array.from(document.querySelectorAll('img')).map(img => img.src).filter(Boolean);
        });

        const promptText = `Generate a high-quality 16:9 widescreen infographic image: ${item.prompt}`;

        // Insert prompt via trusted command
        await geminiPage.evaluate((text) => {
          const editor = document.querySelector('.ql-editor, rich-textarea div[contenteditable="true"]');
          if (editor) {
            editor.focus();
            document.execCommand('selectAll', false, null);
            document.execCommand('delete', false, null);
            document.execCommand('insertText', false, text);
          }
        }, promptText);

        await sleep(1000);

        // Submit prompt
        const clicked = await geminiPage.evaluate(() => {
          const sendBtn = document.querySelector('button[aria-label="Send message"], button.send-button, [aria-label*="Send message"]');
          if (sendBtn && !sendBtn.disabled) {
            sendBtn.click();
            return true;
          }
          return false;
        });

        if (!clicked) {
          await geminiPage.keyboard.press('Enter');
        }

        console.log(`   📤 Prompt submitted. Waiting for Imagen 3 generation...`);

        // Wait for generated image to appear
        let waitAttempts = 0;
        while (!generatedBuffer && waitAttempts < 40) {
          await sleep(3000);
          waitAttempts++;

          const newImg = await geminiPage.evaluate((existingUrls) => {
            const allImages = Array.from(document.querySelectorAll('img'));
            const candidates = allImages.filter(img => 
              img.src && 
              !existingUrls.includes(img.src) &&
              (img.src.includes('googleusercontent.com') || img.src.startsWith('blob:') || img.src.startsWith('data:image')) &&
              img.naturalWidth > 400
            );

            if (candidates.length > 0) {
              const latest = candidates[candidates.length - 1];
              return { src: latest.src, width: latest.naturalWidth, height: latest.naturalHeight };
            }
            return null;
          }, existingImageUrls);

          if (newImg) {
            console.log(`   🖼️ Image rendered (${newImg.width}x${newImg.height})! Extracting full-resolution bytes...`);
            
            const base64Data = await geminiPage.evaluate((imgSrc) => {
              const img = Array.from(document.querySelectorAll('img')).find(i => i.src === imgSrc);
              if (!img || !img.complete || img.naturalWidth === 0) return null;
              try {
                const canvas = document.createElement('canvas');
                canvas.width = img.naturalWidth;
                canvas.height = img.naturalHeight;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0);
                return canvas.toDataURL('image/png').split(',')[1];
              } catch (e) {
                return null;
              }
            }, newImg.src);

            if (base64Data) {
              generatedBuffer = Buffer.from(base64Data, 'base64');
            }
          }
        }

        if (generatedBuffer) {
          // Backup existing if any
          if (fs.existsSync(targetFile)) {
            const backupFile = targetFile.replace('.png', '_legacy.png');
            fs.copyFileSync(targetFile, backupFile);
          }

          fs.writeFileSync(targetFile, generatedBuffer);
          const stats = fs.statSync(targetFile);
          console.log(`   ✅ Successfully saved: assets/${item.filename} (${(stats.size / 1024 / 1024).toFixed(2)} MB)`);
          successCount++;
        } else {
          console.error(`   ⚠️ Timed out waiting for image (120s). Retrying or skipping...`);
          if (attempts >= 2) failureCount++;
        }

      } catch (err) {
        console.error(`   ⚠️ Error during processing attempt ${attempts}: ${err.message}`);
        if (attempts >= 2) failureCount++;
      }
    }

    // Polite cooldown between generations
    if (i < queue.length - 1) {
      console.log(`   ⏳ Cooldown for 6 seconds before next exhibit...`);
      await sleep(6000);
    }
  }

  console.log('\n=============================================================');
  console.log(`🎉 GENERATION COMPLETE: ${successCount} Generated, ${failureCount} Failed`);
  console.log('=============================================================\n');

  browser.disconnect();
}

run().catch(err => {
  console.error('Fatal execution error:', err);
  process.exit(1);
});
