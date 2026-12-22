const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');

// Ensure upload directory exists
const uploadsDir = path.join(__dirname, '../../uploads');
const videosDir = path.join(uploadsDir, 'videos');

try {
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  if (!fs.existsSync(videosDir)) {
    fs.mkdirSync(videosDir, { recursive: true });
  }
} catch (e) {
  console.warn('[Upload Directory Warning]:', e.message);
}

// POST /api/v1/upload/video
router.post('/video', async (req, res) => {
  try {
    const { data, filename, url } = req.body;

    // 1. Direct URL provided
    if (url && typeof url === 'string' && url.trim()) {
      return res.json({
        success: true,
        message: 'Video URL registered',
        url: url.trim(),
        filename: path.basename(url.trim().split('?')[0]) || 'video.mp4'
      });
    }

    // 2. Base64 Upload provided
    if (!data || typeof data !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Video payload required (base64 data or video URL)'
      });
    }

    // Parse base64 header
    const matches = data.match(/^data:video\/([a-zA-Z0-9.+_-]+);base64,(.+)$/);
    let extension = 'mp4';
    let base64Content = data;

    if (matches && matches.length === 3) {
      extension = matches[1].replace('x-matroska', 'mkv').replace('quicktime', 'mov');
      base64Content = matches[2];
    } else {
      // In case no header, check if it has comma
      const commaIdx = data.indexOf(',');
      if (commaIdx !== -1) {
        base64Content = data.slice(commaIdx + 1);
      }
    }

    const buffer = Buffer.from(base64Content, 'base64');

    // Limit check (50 MB)
    if (buffer.length > 50 * 1024 * 1024) {
      return res.status(400).json({
        success: false,
        error: 'Video file size exceeds maximum limit of 50 MB'
      });
    }

    const safeBaseName = (filename || 'product_video')
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 30);
    const uniqueFileName = `vid_${Date.now()}_${safeBaseName}.${extension}`;
    const targetPath = path.join(videosDir, uniqueFileName);

    await fs.promises.writeFile(targetPath, buffer);

    const relativeUrl = `/uploads/videos/${uniqueFileName}`;

    res.json({
      success: true,
      message: 'Video uploaded successfully',
      url: relativeUrl,
      filename: uniqueFileName,
      sizeBytes: buffer.length
    });
  } catch (error) {
    console.error('[Video Upload Error]:', error);
    res.status(500).json({ success: false, error: error.message || 'Failed to upload video' });
  }
});

module.exports = router;
