import type { Product, Vendor } from "./types";
import { formatBusinessName, formatListingTitle, formatNaira } from "./format";

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number
): number {
  const words = text.split(/\s+/);
  let line = "";
  let lineCount = 0;
  let currentY = y;

  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      lineCount += 1;
      if (lineCount === maxLines) {
        ctx.fillText(`${line.slice(0, Math.max(0, line.length - 1))}…`, x, currentY);
        return currentY + lineHeight;
      }
      ctx.fillText(line, x, currentY);
      line = words[i];
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currentY);
    currentY += lineHeight;
  }
  return currentY;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export async function captureProductSnapshot(params: {
  product: Product;
  vendor: Vendor;
  productUrl: string;
}): Promise<boolean> {
  if (typeof window === "undefined") return false;

  const { product, vendor, productUrl } = params;
  const displayTitle = formatListingTitle(product);
  const vendorHandle = formatBusinessName(vendor.fullName);
  const priceText = `${formatNaira(product.price)}${
    product.pricePeriod
      ? ` / ${product.pricePeriod.replace(/^Per\s+/i, "")}`
      : ""
  }`;

  const width = 900;
  const height = 1140;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;

  // Clean bright white background
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);

  // Subtle card border
  drawRoundedRect(ctx, 28, 28, width - 56, height - 56, 28);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.strokeStyle = "#e5e7eb";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Header strip: Vendor handle & Kova label
  ctx.fillStyle = "#111827";
  ctx.font = '700 28px "Nunito Sans", system-ui, -apple-system, sans-serif';
  ctx.fillText(vendorHandle, 68, 92);

  ctx.fillStyle = "#6b7280";
  ctx.font = '600 20px "Nunito Sans", system-ui, -apple-system, sans-serif';
  const badgeText = "Kova Showroom";
  const badgeWidth = ctx.measureText(badgeText).width;
  ctx.fillText(badgeText, width - 68 - badgeWidth, 90);

  // Product media area (preserves natural image proportion without distortion)
  const imgX = 68;
  const imgY = 126;
  const imgW = width - 136;
  const imgH = 540;

  ctx.save();
  drawRoundedRect(ctx, imgX, imgY, imgW, imgH, 24);
  ctx.fillStyle = "#f8f9fa";
  ctx.fill();
  ctx.clip();

  const img = await loadImage(product.images[0] || "/listings/flat-exterior.jpg");
  if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
    const scale = Math.min(imgW / img.naturalWidth, imgH / img.naturalHeight);
    const drawW = img.naturalWidth * scale;
    const drawH = img.naturalHeight * scale;
    const dx = imgX + (imgW - drawW) / 2;
    const dy = imgY + (imgH - drawH) / 2;
    ctx.drawImage(img, dx, dy, drawW, drawH);
  }
  ctx.restore();

  // Subtle border on media frame
  drawRoundedRect(ctx, imgX, imgY, imgW, imgH, 24);
  ctx.strokeStyle = "#e5e7eb";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Product Title
  ctx.fillStyle = "#111827";
  ctx.font = '700 36px "Nunito Sans", system-ui, -apple-system, sans-serif';
  let cursorY = drawWrappedText(ctx, displayTitle, 68, 728, imgW, 46, 2);

  // Price
  ctx.fillStyle = "#248740";
  ctx.font = '800 38px "Nunito Sans", system-ui, -apple-system, sans-serif';
  ctx.fillText(priceText, 68, cursorY + 20);
  cursorY += 66;

  // Location & Vendor line
  ctx.fillStyle = "#4b5563";
  ctx.font = '500 22px "Nunito Sans", system-ui, -apple-system, sans-serif';
  ctx.fillText(`${product.location}  ·  Seller: ${vendorHandle}`, 68, cursorY);
  cursorY += 46;

  // Reference & Unique Product Link Box
  drawRoundedRect(ctx, 68, cursorY, imgW, 132, 18);
  ctx.fillStyle = "#f8f9fa";
  ctx.fill();
  ctx.strokeStyle = "#e5e7eb";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = "#6b7280";
  ctx.font = '700 18px "Nunito Sans", system-ui, -apple-system, sans-serif';
  ctx.fillText(`PRODUCT ID: ${product.id.toUpperCase()}`, 94, cursorY + 42);

  ctx.fillStyle = "#111827";
  ctx.font = '600 21px "Nunito Sans", system-ui, -apple-system, sans-serif';
  drawWrappedText(ctx, productUrl, 94, cursorY + 82, imgW - 52, 28, 2);

  // Trigger PNG download
  const dataUrl = canvas.toDataURL("image/png");
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = `kova-${product.id}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return true;
}
