// imageMerger.js
const { createCanvas, loadImage } = require('canvas');

/**
 * Merge two images: background + circular overlay with golden scattered dots fading outward
 * @param {string} bgUrl - رابط الخلفية
 * @param {string} overlayUrl - رابط الصورة الثانية
 * @param {object} options - خيارات إضافية
 * @param {number} [options.centerX] - موضع الصورة الدائرية X
 * @param {number} [options.centerY] - موضع الصورة الدائرية Y
 * @param {number} [options.radiusScale] - نسبة تصغير الصورة (0.2 - 1)
 * @param {number} [options.dotRadius] - نصف قطر كل نقطة
 * @param {string} [options.dotColor] - لون النقاط
 * @param {number} [options.layers] - عدد الطبقات من النقاط
 * @param {number} [options.density] - كثافة النقاط في الطبقة الأقرب
 * @param {number} [options.layerSpacing] - المسافة بين كل طبقة وأخرى
 * @returns {Promise<Buffer>}
 */
async function mergeImages(bgUrl, overlayUrl, options = {}) {
    const bgImage = await loadImage(bgUrl);
    const overlayImage = await loadImage(overlayUrl);

    const canvas = createCanvas(bgImage.width, bgImage.height);
    const ctx = canvas.getContext('2d');

    // رسم الخلفية
    ctx.drawImage(bgImage, 0, 0, bgImage.width, bgImage.height);

    const radius = (Math.min(overlayImage.width, overlayImage.height) / 2) * (options.radiusScale || 0.5);
    const centerX = options.centerX || canvas.width / 2;
    const centerY = options.centerY || canvas.height / 2;

    // رسم الصورة الدائرية
    ctx.save();
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2, true);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(
        overlayImage,
        centerX - radius,
        centerY - radius,
        radius * 2,
        radius * 2
    );
    ctx.restore();

    // رسم النقاط المبعثرة حول الدائرة
    const dotColor = options.dotColor || 'gold';
    const dotRadius = options.dotRadius || 2;
    const layers = options.layers || 5; // عدد مستويات النقاط
    const baseDensity = options.density || 100; // عدد النقاط في أقرب طبقة
    const layerSpacing = options.layerSpacing || 4; // المسافة بين الطبقات

    for (let layer = 0; layer < layers; layer++) {
        const density = Math.floor(baseDensity / (layer + 1)); // كثافة تتناقص تدريجيًا
        const currentRadius = radius + layerSpacing * layer + Math.random(); // بعد عن الدائرة
        for (let i = 0; i < density; i++) {
            const angle = Math.random() * Math.PI * 2;
            const dist = currentRadius + (Math.random() - 0.5); // بعض التباعد العشوائي
            const x = centerX + dist * Math.cos(angle);
            const y = centerY + dist * Math.sin(angle);

            ctx.beginPath();
            ctx.arc(x, y, dotRadius, 0, Math.PI * 2);
            ctx.fillStyle = dotColor;
            ctx.fill();
        }
    }

    return canvas.toBuffer('image/png');
}

module.exports = { mergeImages };
