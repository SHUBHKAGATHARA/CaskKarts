import * as crypto from 'crypto';

/**
 * Generates the Razorpay webhook/payment signature for verification.
 * Uses HMAC-SHA256 with the key_secret as the key.
 *
 * Razorpay signs: `${order_id}|${payment_id}` with the key_secret.
 */
export function generateRazorpaySignature(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  keySecret: string,
): string {
  const payload = `${razorpayOrderId}|${razorpayPaymentId}`;
  return crypto
    .createHmac('sha256', keySecret)
    .update(payload)
    .digest('hex');
}

/**
 * Constant-time comparison to prevent timing attacks.
 */
export function safeCompare(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
}
