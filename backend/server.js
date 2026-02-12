// Major section: dependency imports and app bootstrap.
const express = require('express');
const cors = require('cors');
const puppeteer = require('puppeteer');
const axios = require('axios');
const sharp = require('sharp');

const app = express();
const PORT = 3001;

// Major section: middleware configuration.
app.use(cors());
app.use(express.json({ limit: '2mb' }));

/**
 * Parse a srcset string into URL candidates.
 * Returns an array with URL and a numeric score used to pick the highest-resolution source.
 */
function parseSrcset(srcset = '') {
  return srcset
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
    .map((entry) => {
      const [url, descriptor] = entry.split(/\s+/);
      let score = 0;
      if (descriptor && descriptor.endsWith('w')) {
        score = Number.parseInt(descriptor, 10) || 0;
      } else if (descriptor && descriptor.endsWith('x')) {
        score = (Number.parseFloat(descriptor) || 0) * 1000;
      }
      return { url, score };
    })
    .filter((candidate) => Boolean(candidate.url));
}

/**
 * Heuristic to score a URL candidate when srcset descriptors are absent.
 * Uses common width/height query params when available.
 */
function scoreUrlFromParams(url) {
  try {
    const parsed = new URL(url);
    const width = Number.parseInt(parsed.searchParams.get('w') || parsed.searchParams.get('width') || '0', 10) || 0;
    const height = Number.parseInt(parsed.searchParams.get('h') || parsed.searchParams.get('height') || '0', 10) || 0;
    return width * Math.max(height, 1);
  } catch {
    return 0;
  }
}

/**
 * Select the best image URL from discovered candidates.
 */
function pickHighestResolutionUrl(candidate) {
  if (!candidate || typeof candidate !== 'object') {
    return null;
  }

  const parsedSrcset = parseSrcset(candidate.srcset);
  const srcsetBest = parsedSrcset.sort((a, b) => b.score - a.score)[0];
  const fallbackUrls = [candidate.currentSrc, candidate.src, srcsetBest && srcsetBest.url]
    .filter(Boolean)
    .map((value) => String(value).trim());

  const uniqueUrls = [...new Set(fallbackUrls)];
  const bestFallback = uniqueUrls
    .map((value) => ({
      url: value,
      score:
        (srcsetBest && srcsetBest.url === value ? srcsetBest.score : 0) +
        (candidate.naturalWidth || 0) * Math.max(candidate.naturalHeight || 1, 1) +
        scoreUrlFromParams(value)
    }))
    .sort((a, b) => b.score - a.score)[0];

  return bestFallback ? bestFallback.url : null;
}

/**
 * Download binary image content from a URL.
 */
async function downloadImage(imageUrl) {
  const response = await axios.get(imageUrl, {
    responseType: 'arraybuffer',
    timeout: 30000,
    maxContentLength: 20 * 1024 * 1024,
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; ImageExtractorBot/1.0)'
    }
  });
  return Buffer.from(response.data);
}

// Major section: health/test route.
app.get('/api/test', (_req, res) => {
  res.json({ message: 'Backend working' });
});

// Major section: extraction route with full scraping + conversion pipeline.
app.post('/api/extract', async (req, res) => {
  const { url } = req.body || {};

  if (!url || typeof url !== 'string') {
    return res.status(400).json({
      success: false,
      error: 'Request body must include a valid "url" string.'
    });
  }

  let browser;

  try {
    // Open the category page in a headless browser and collect image metadata.
    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const page = await browser.newPage();
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 });

    const imageCandidates = await page.evaluate(() => {
      const elements = Array.from(document.querySelectorAll('img'));
      return elements.map((img) => ({
        src: img.getAttribute('src') || '',
        srcset: img.getAttribute('srcset') || '',
        currentSrc: img.currentSrc || '',
        naturalWidth: Number(img.naturalWidth || 0),
        naturalHeight: Number(img.naturalHeight || 0)
      }));
    });

    const bestUrls = [...new Set(imageCandidates.map(pickHighestResolutionUrl).filter(Boolean))];

    if (!bestUrls.length) {
      return res.status(200).json({
        success: true,
        count: 0,
        images: []
      });
    }

    // Download and convert each discovered image to high-quality PNG while preserving dimensions.
    const convertedResults = [];

    for (let index = 0; index < bestUrls.length; index += 1) {
      const sourceUrl = bestUrls[index];

      try {
        const originalBuffer = await downloadImage(sourceUrl);
        const image = sharp(originalBuffer, { failOn: 'none' });
        const metadata = await image.metadata();
        const pngBuffer = await image
          .png({ compressionLevel: 0, adaptiveFiltering: false, force: true })
          .toBuffer();

        convertedResults.push({
          sourceUrl,
          filename: `image-${index + 1}.png`,
          width: metadata.width || null,
          height: metadata.height || null,
          pngBase64: `data:image/png;base64,${pngBuffer.toString('base64')}`
        });
      } catch (itemError) {
        convertedResults.push({
          sourceUrl,
          error: `Failed to process image: ${itemError.message}`
        });
      }
    }

    return res.status(200).json({
      success: true,
      count: convertedResults.length,
      images: convertedResults
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: `Extraction failed: ${error.message}`
    });
  } finally {
    if (browser) {
      await browser.close();
    }
  }
});

// Major section: fallback 404 and global error handling to ensure valid JSON responses.
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    error: 'Route not found.'
  });
});

app.use((error, _req, res, _next) => {
  res.status(500).json({
    success: false,
    error: `Unexpected server error: ${error.message}`
  });
});

app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});
