import type { Product, Vendor } from "./types";
import { formatBusinessName, formatListingTitle, formatNaira } from "./format";

export interface CaptureSnapshotResult {
  ok: boolean;
  dataUrl?: string;
  fileName?: string;
}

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
        ctx.fillText(
          `${line.slice(0, Math.max(0, line.length - 1))}…`,
          x,
          currentY
        );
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

export function triggerImageDownload(dataUrl: string, fileName: string): void {
  if (typeof document === "undefined") return;
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function saveImageToGalleryOrDownload(
  dataUrl: string,
  fileName: string,
  title: string
): Promise<void> {
  // On mobile devices supporting Web Share Level 2 file sharing, allow saving directly to gallery
  if (
    typeof navigator !== "undefined" &&
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) &&
    typeof navigator.share === "function" &&
    typeof navigator.canShare === "function"
  ) {
    try {
      const response = await fetch(dataUrl);
      const blob = await response.blob();
      const file = new File([blob], fileName, { type: "image/png" });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          title,
          files: [file],
        });
        return;
      }
    } catch {
      // Fallback smoothly to standard image download
    }
  }

  triggerImageDownload(dataUrl, fileName);
}

export async function captureProductSnapshot(params: {
  product: Product;
  vendor: Vendor;
  productUrl: string;
}): Promise<CaptureSnapshotResult> {
  if (typeof window === "undefined") return { ok: false };

  const { product, vendor, productUrl } = params;
  const displayTitle = formatListingTitle(product);
  const vendorHandle = formatBusinessName(vendor.fullName);
  const priceText = `${formatNaira(product.price)}${
    product.pricePeriod
      ? ` / ${product.pricePeriod.replace(/^Per\s+/i, "")}`
      : ""
  }`;

  const width = 900;
  const height = 1220;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return { ok: false };

  // Clean bright white canvas
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);

  drawRoundedRect(ctx, 28, 28, width - 56, height - 56, 28);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.strokeStyle = "#e5e7eb";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Top Header Strip
  ctx.fillStyle = "#111827";
  ctx.font = '700 26px "Nunito Sans", system-ui, -apple-system, sans-serif';
  ctx.fillText(vendorHandle, 68, 88);

  ctx.fillStyle = "#6b7280";
  ctx.font = '600 19px "Nunito Sans", system-ui, -apple-system, sans-serif';
  const brandLabel = "Kova Showroom";
  const brandW = ctx.measureText(brandLabel).width;
  ctx.fillText(brandLabel, width - 68 - brandW, 86);

  // Product Media Frame (maintains original image aspect ratio without distortion)
  const imgX = 68;
  const imgY = 118;
  const imgW = width - 136;
  const imgH = 520;

  ctx.save();
  drawRoundedRect(ctx, imgX, imgY, imgW, imgH, 22);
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

  drawRoundedRect(ctx, imgX, imgY, imgW, imgH, 22);
  ctx.strokeStyle = "#e5e7eb";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Product Title
  ctx.fillStyle = "#111827";
  ctx.font = '700 35px "Nunito Sans", system-ui, -apple-system, sans-serif';
  let cursorY = drawWrappedText(ctx, displayTitle, 68, 696, imgW, 44, 2);

  // Price
  ctx.fillStyle = "#248740";
  ctx.font = '800 37px "Nunito Sans", system-ui, -apple-system, sans-serif';
  ctx.fillText(priceText, 68, cursorY + 14);
  cursorY += 56;

  // Location & Condition / Category metadata
  ctx.fillStyle = "#4b5563";
  ctx.font = '600 21px "Nunito Sans", system-ui, -apple-system, sans-serif';
  ctx.fillText(`${product.category}  ·  ${product.location}`, 68, cursorY);
  cursorY += 38;

  // Description excerpt
  ctx.fillStyle = "#6b7280";
  ctx.font = '400 21px "Nunito Sans", system-ui, -apple-system, sans-serif';
  cursorY = drawWrappedText(ctx, product.description, 68, cursorY + 4, imgW, 30, 3);
  cursorY += 18;

  // Reference ID & Unique Product Link Card
  const boxY = Math.min(cursorY, height - 196);
  drawRoundedRect(ctx, 68, boxY, imgW, 128, 16);
  ctx.fillStyle = "#f8f9fa";
  ctx.fill();
  ctx.strokeStyle = "#e5e7eb";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = "#6b7280";
  ctx.font = '700 17px "Nunito Sans", system-ui, -apple-system, sans-serif';
  ctx.fillText(`PRODUCT ID: ${product.id.toUpperCase()}`, 92, boxY + 40);

  ctx.fillStyle = "#111827";
  ctx.font = '600 20px "Nunito Sans", system-ui, -apple-system, sans-serif';
  drawWrappedText(ctx, productUrl, 92, boxY + 78, imgW - 48, 26, 2);

  const dataUrl = canvas.toDataURL("image/png");
  const fileName = `kova-${product.id}.png`;

  triggerImageDownload(dataUrl, fileName);

  return { ok: true, dataUrl, fileName };
}
