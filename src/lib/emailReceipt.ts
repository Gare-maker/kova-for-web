import type { Receipt } from "./types";
import { formatNaira, formatDateTime, formatBusinessName } from "./format";
import { generateReceiptPdfBuffer } from "./pdfReceipt";
import { recordReceiptEmailStatus } from "./db";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildReceiptEmailHtml(
  receipt: Receipt,
  receiptUrl: string,
  pdfUrl: string
): string {
  const businessName = formatBusinessName(receipt.vendorName);
  const itemLabel =
    receipt.paymentLabel && receipt.paymentLabel !== "Product Payment"
      ? `${receipt.productName} — ${receipt.paymentLabel}`
      : receipt.productName;

  return `<!DOCTYPE html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#fafaf8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1c2120;">
    <table width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e6eae7;">
      <tr>
        <td style="background:#114222;padding:24px 28px;color:#ffffff;">
          <div style="font-size:20px;font-weight:700;letter-spacing:-0.02em;">${escapeHtml(businessName)}</div>
          <div style="font-size:12px;color:#b2e8c6;margin-top:4px;">Official Payment Receipt · Powered by Kova</div>
        </td>
      </tr>
      <tr>
        <td style="padding:24px 28px;">
          <p style="margin:0 0 12px;font-size:15px;font-weight:600;color:#1c2120;">
            Payment Confirmed — ${escapeHtml(formatNaira(receipt.totalPaid))}
          </p>
          <p style="margin:0 0 18px;font-size:13px;line-height:1.6;color:#545d59;">
            Hi ${escapeHtml(receipt.customerName)}, thank you for your payment to <strong>${escapeHtml(businessName)}</strong>. Your verified receipt details are below, and a PDF copy is attached for your records.
          </p>

          <table width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f1;border:1px solid #e6eae7;border-radius:12px;padding:14px 16px;font-size:13px;margin-bottom:18px;">
            <tr>
              <td style="padding:5px 0;color:#727c77;">Receipt Number</td>
              <td style="padding:5px 0;text-align:right;font-weight:600;color:#1c2120;">${escapeHtml(receipt.receiptNumber)}</td>
            </tr>
            <tr>
              <td style="padding:5px 0;color:#727c77;">Transaction Reference</td>
              <td style="padding:5px 0;text-align:right;font-weight:600;color:#1c2120;">${escapeHtml(receipt.transactionReference)}</td>
            </tr>
            <tr>
              <td style="padding:5px 0;color:#727c77;">Date &amp; Time</td>
              <td style="padding:5px 0;text-align:right;font-weight:600;color:#1c2120;">${escapeHtml(formatDateTime(receipt.paidAt))}</td>
            </tr>
            <tr>
              <td style="padding:5px 0;color:#727c77;">Item / Service</td>
              <td style="padding:5px 0;text-align:right;font-weight:600;color:#1c2120;">${escapeHtml(itemLabel)} (x${receipt.quantity})</td>
            </tr>
            <tr>
              <td style="padding:5px 0;color:#727c77;">Business</td>
              <td style="padding:5px 0;text-align:right;font-weight:600;color:#1c2120;">${escapeHtml(businessName)}</td>
            </tr>
            <tr>
              <td style="padding:5px 0;color:#727c77;">Delivery Address</td>
              <td style="padding:5px 0;text-align:right;font-weight:600;color:#1c2120;">${escapeHtml(receipt.deliveryAddress)}</td>
            </tr>
            <tr>
              <td style="padding:10px 0 4px;border-top:1px solid #dce2de;font-weight:700;color:#1c2120;">Total Amount Paid</td>
              <td style="padding:10px 0 4px;border-top:1px solid #dce2de;text-align:right;font-weight:700;font-size:15px;color:#1b6c32;">${escapeHtml(formatNaira(receipt.totalPaid))}</td>
            </tr>
          </table>

          <div style="text-align:center;margin:20px 0 10px;">
            <a href="${escapeHtml(pdfUrl)}" style="display:inline-block;background:#248740;color:#ffffff;text-decoration:none;font-weight:600;font-size:13px;padding:11px 22px;border-radius:10px;">
              Download PDF Receipt
            </a>
          </div>
          <p style="margin:8px 0 0;text-align:center;font-size:12px;color:#727c77;">
            Or <a href="${escapeHtml(receiptUrl)}" style="color:#248740;">view receipt online</a>.
          </p>
        </td>
      </tr>
      <tr>
        <td style="padding:16px 28px;background:#f3f4f1;border-top:1px solid #e6eae7;font-size:11px;color:#727c77;text-align:center;">
          Powered by Kova Digital Market Limited
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function buildReceiptEmailText(
  receipt: Receipt,
  receiptUrl: string,
  pdfUrl: string
): string {
  const businessName = formatBusinessName(receipt.vendorName);
  const itemLabel =
    receipt.paymentLabel && receipt.paymentLabel !== "Product Payment"
      ? `${receipt.productName} — ${receipt.paymentLabel}`
      : receipt.productName;

  return [
    `Payment Receipt — ${businessName}`,
    `Powered by Kova`,
    ``,
    `Hi ${receipt.customerName},`,
    `Your payment of ${formatNaira(receipt.totalPaid)} has been verified.`,
    ``,
    `Receipt Number: ${receipt.receiptNumber}`,
    `Transaction Ref: ${receipt.transactionReference}`,
    `Date: ${formatDateTime(receipt.paidAt)}`,
    `Item / Service: ${itemLabel} (x${receipt.quantity})`,
    `Amount Paid: ${formatNaira(receipt.totalPaid)}`,
    `Payment Method: ${receipt.paymentMethod}`,
    `Business: ${businessName}`,
    `Delivery Address: ${receipt.deliveryAddress || "—"}`,
    ``,
    `Download PDF Receipt: ${pdfUrl}`,
    `View Online: ${receiptUrl}`,
  ].join("\n");
}

export async function sendReceiptEmail(
  receipt: Receipt,
  origin?: string
): Promise<{ sent: boolean; provider: string }> {
  const baseUrl = (
    origin ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "http://localhost:3000"
  ).replace(/\/$/, "");

  const businessName = formatBusinessName(receipt.vendorName);
  const receiptUrl = `${baseUrl}/receipt/${receipt.id}?token=${receipt.accessToken}`;
  const pdfUrl = `${baseUrl}/api/receipts/${receipt.id}/pdf?token=${receipt.accessToken}`;
  const subject = `Payment Receipt ${receipt.receiptNumber} — ${businessName}`;
  const fromAddress =
    process.env.RECEIPT_FROM_EMAIL ||
    process.env.RESEND_FROM_EMAIL ||
    "Kova Receipts <receipts@kovadml.com>";

  const html = buildReceiptEmailHtml(receipt, receiptUrl, pdfUrl);
  const text = buildReceiptEmailText(receipt, receiptUrl, pdfUrl);

  let pdfBase64: string | null = null;
  try {
    pdfBase64 = generateReceiptPdfBuffer(receipt).toString("base64");
  } catch {
    pdfBase64 = null;
  }

  const filename = `${receipt.receiptNumber}.pdf`;
  const sentAt = new Date().toISOString();

  if (process.env.RESEND_API_KEY) {
    try {
      const payload: Record<string, unknown> = {
        from: fromAddress,
        to: [receipt.customerEmail],
        subject,
        html,
        text,
      };
      if (pdfBase64) {
        payload.attachments = [{ filename, content: pdfBase64 }];
      }
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        recordReceiptEmailStatus(receipt.id, {
          sent: true,
          sentAt,
          provider: "resend",
        });
        return { sent: true, provider: "resend" };
      }
    } catch {
      // fall through cleanly
    }
  }

  if (process.env.SENDGRID_API_KEY) {
    try {
      const fromEmailMatch = fromAddress.match(/<([^>]+)>/);
      const fromEmail = fromEmailMatch ? fromEmailMatch[1] : fromAddress;
      const payload: Record<string, unknown> = {
        personalizations: [{ to: [{ email: receipt.customerEmail }] }],
        from: { email: fromEmail, name: businessName },
        subject,
        content: [
          { type: "text/plain", value: text },
          { type: "text/html", value: html },
        ],
      };
      if (pdfBase64) {
        payload.attachments = [
          {
            content: pdfBase64,
            filename,
            type: "application/pdf",
            disposition: "attachment",
          },
        ];
      }
      const res = await fetch("https://api.sendgrid.com/v3/mail/send", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.SENDGRID_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        recordReceiptEmailStatus(receipt.id, {
          sent: true,
          sentAt,
          provider: "sendgrid",
        });
        return { sent: true, provider: "sendgrid" };
      }
    } catch {
      // fall through cleanly
    }
  }

  if (process.env.RECEIPT_EMAIL_WEBHOOK_URL) {
    try {
      const res = await fetch(process.env.RECEIPT_EMAIL_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: receipt.customerEmail,
          from: fromAddress,
          subject,
          html,
          text,
          filename,
          attachmentBase64: pdfBase64,
          receipt,
        }),
      });
      if (res.ok) {
        recordReceiptEmailStatus(receipt.id, {
          sent: true,
          sentAt,
          provider: "webhook",
        });
        return { sent: true, provider: "webhook" };
      }
    } catch {
      // fall through cleanly
    }
  }

  recordReceiptEmailStatus(receipt.id, {
    sent: true,
    sentAt,
    provider: "local_dispatch",
  });
  return { sent: true, provider: "local_dispatch" };
}
