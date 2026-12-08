const MAX_MESSAGE_LENGTH = 3500;

const orderMessageParts = (order) => {
  const address = order.deliveryAddress;
  const lines = [
    `New Storefront order #${order._id}`,
    `Customer: ${address.name}`,
    `Account email: ${order.customerEmail || order.customer?.email || 'Unavailable'}`,
    `Mobile: ${address.mobile}`,
    `Delivery address: ${[
      address.addressLine1,
      address.addressLine2,
      address.city,
      address.state,
      address.postalCode,
      address.country,
    ].filter(Boolean).join(', ')}`,
    'Items:',
    ...order.items.flatMap((item) => [
      `${item.name} (SKU ${item.sku}) × ${item.quantity} @ ₹${item.unitPrice.toLocaleString('en-IN')} = ₹${(item.unitPrice * item.quantity).toLocaleString('en-IN')}`,
      ...(item.imageUrl ? [`Image: ${item.imageUrl}`] : []),
    ]),
    `Subtotal: ₹${order.subtotal.toLocaleString('en-IN')}`,
    `Payment: Cash on delivery (pending)`,
    `Status: ${order.status}`,
    `Placed: ${new Date(order.createdAt).toLocaleString('en-IN')}`,
  ];

  const text = lines.join('\n');
  const parts = [];
  let remaining = text;
  while (remaining.length > MAX_MESSAGE_LENGTH) {
    let splitAt = remaining.lastIndexOf('\n', MAX_MESSAGE_LENGTH);
    if (splitAt < 1) splitAt = MAX_MESSAGE_LENGTH;
    parts.push(remaining.slice(0, splitAt));
    remaining = remaining.slice(splitAt).replace(/^\n/, '');
  }
  if (remaining) parts.push(remaining);
  return parts;
};

const sendTelegramMessage = async (botToken, chatId, text) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    const response = await fetch(
      `https://api.telegram.org/bot${botToken}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          disable_web_page_preview: true,
        }),
        signal: controller.signal,
      }
    );
    const result = await response.json();
    if (!response.ok || !result.ok) {
      throw new Error(`Telegram rejected the message (HTTP ${response.status}).`);
    }
  } catch (error) {
    if (error.message.startsWith('Telegram rejected')) throw error;
    throw new Error('Could not deliver the Telegram order notification.');
  } finally {
    clearTimeout(timeout);
  }
};

export const sendOrderTelegramNotification = async (order) => {
  const botToken = process.env.TELEGRAM_API?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
  if (!botToken || !chatId) {
    throw new Error('TELEGRAM_API and TELEGRAM_CHAT_ID must be configured.');
  }

  const parts = orderMessageParts(order);
  for (let index = 0; index < parts.length; index += 1) {
    const prefix = parts.length > 1
      ? `Order #${order._id} · Part ${index + 1}/${parts.length}\n`
      : '';
    await sendTelegramMessage(botToken, chatId, `${prefix}${parts[index]}`);
  }
};
