/**
 * Central manual payment configuration (bKash / Nagad QR).
 * Values come strictly from environment variables — never hardcoded in UI components.
 * To swap the QR image later, replace the file at `public/images/payment-qr.svg`
 * or set `PAYMENT_QR_IMAGE_PATH` in `.env`.
 */

export interface ManualPaymentConfig {
  nagadNumber: string | null;
  bkashNumber: string | null;
  qrImagePath: string;
  accountTypeBn: string;
  accountTypeEn: string;
  isPlaceholderQr: boolean;
}

export function getManualPaymentConfig(): ManualPaymentConfig {
  const nagadNumber =
    process.env.NAGAD_NUMBER?.trim() ||
    process.env.NEXT_PUBLIC_NAGAD_NUMBER?.trim() ||
    null;
  const bkashNumber =
    process.env.BKASH_NUMBER?.trim() ||
    process.env.NEXT_PUBLIC_BKASH_NUMBER?.trim() ||
    null;
  const qrImagePath =
    process.env.PAYMENT_QR_IMAGE_PATH?.trim() || "/images/payment-qr.svg";

  return {
    nagadNumber,
    bkashNumber,
    qrImagePath,
    accountTypeBn: "পার্সোনাল (Send Money)",
    accountTypeEn: "Personal (Send Money)",
    isPlaceholderQr: qrImagePath === "/images/payment-qr.svg",
  };
}
