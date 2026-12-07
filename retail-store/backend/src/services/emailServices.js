import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

export const sendCustomerOtp = async (customerEmail, otp, purpose = 'sign-in') => {
  const sender = process.env.OTP_SENDER_EMAIL;
  if (!sender) {
    const error = new Error('OTP_SENDER_EMAIL is not configured');
    error.statusCode = 503;
    throw error;
  }

  const isPasswordReset = purpose === 'password-reset';
  const { error: sendError } = await resend.emails.send({
    from: `Store Verification <${sender}>`,
    to: [customerEmail],
    subject: isPasswordReset
      ? 'Your Store password reset code'
      : 'Your Store verification code',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #1f2937;">
        <h2>${isPasswordReset ? 'Reset your password' : 'Verify your email'}</h2>
        <p>Use this one-time code to ${isPasswordReset ? 'reset your store password' : 'sign in to the store'}:</p>
        <p style="font-size: 30px; font-weight: bold; letter-spacing: 8px;">${otp}</p>
        <p>This code expires in 10 minutes. If you did not request it, you can ignore this email.</p>
      </div>
    `,
  });

  if (sendError) {
    console.error('Resend customer verification error:', sendError);
    const error = new Error('Unable to send the verification email');
    error.statusCode = 502;
    throw error;
  }
};

/**
 * Sends personalized back-in-stock emails in a batch via Resend.
 * @param {Object} product - Mongoose Product document
 * @param {Array} subscribers - Array of RestockSub documents
 * @returns {Promise<boolean>}
 */
export const sendRestockBatchEmails = async (product, subscribers) => {
  if (!subscribers || subscribers.length === 0) return true;

  const productUrl = `${process.env.FRONTEND_URL}/products/${product._id}`;
  const sender = process.env.SENDER_EMAIL || 'onboarding@resend.dev';

  const emailPayloads = subscribers.map((sub) => ({
    from: `Store Alerts <${sender}>`,
    to: [sub.customerEmail],
    subject: `Back in Stock: ${product.name}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #1f2937;">
        <h2 style="margin-bottom: 8px;">Good news, ${sub.customerName || 'there'}!</h2>
        <p style="margin-top: 0; color: #4b5563;">
          An item on your wishlist is back in stock and ready to order.
        </p>
        <div style="border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px; margin: 20px 0;">
          <img
            src="${product.imageUrl}"
            alt="${product.name}"
            style="width: 100%; max-height: 260px; object-fit: cover; border-radius: 6px; margin-bottom: 12px;"
          />
          <h3 style="margin: 0 0 6px 0; font-size: 18px;">${product.name}</h3>
          <p style="margin: 0 0 12px 0; font-weight: bold; font-size: 16px;">
            ₹${product.price.toLocaleString('en-IN')} &bull;
            <span style="color: #059669;">${product.stockQuantity} in stock</span>
          </p>
          <a
            href="${productUrl}"
            style="display: inline-block; background-color: #111827; color: #ffffff; text-decoration: none; padding: 10px 18px; border-radius: 6px; font-weight: 600;"
          >
            View Product
          </a>
        </div>
        <p style="font-size: 12px; color: #9ca3af;">
          You received this email because you asked to be notified when ${product.name} was restocked.
        </p>
      </div>
    `,
  }));

  try {
    // Resend batch API accepts up to 100 emails per call
    const chunkSize = 100;
    for (let i = 0; i < emailPayloads.length; i += chunkSize) {
      const chunk = emailPayloads.slice(i, i + chunkSize);
      const { error } = await resend.batch.send(chunk);
      if (error) {
        console.error('Resend batch error:', error);
        return false;
      }
    }
    return true;
  } catch (error) {
    console.error('Failed to send restock batch emails:', error.message);
    return false;
  }
};