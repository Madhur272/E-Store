import RestockSub from '../models/restockSub.js';
import { sendRestockBatchEmails } from './emailServices.js';

/**
 * Finds all pending restock subscribers for a product, emails them,
 * and marks their subscriptions as notified.
 * @param {Object} product - Updated Mongoose Product document
 */
export const notifyRestockSubscribers = async (product) => {
  try {
    const pendingSubs = await RestockSub.find({
      productId: product._id,
      notified: false,
    });

    if (pendingSubs.length === 0) {
      return { sentCount: 0 };
    }

    const emailSuccess = await sendRestockBatchEmails(product, pendingSubs);

    if (emailSuccess) {
      const subIds = pendingSubs.map((sub) => sub._id);
      await RestockSub.updateMany(
        { _id: { $in: subIds } },
        {
          $set: {
            notified: true,
            notifiedAt: new Date(),
          },
        }
      );
      console.log(`Restock alert sent to ${pendingSubs.length} subscriber(s) for ${product.sku}`);
      return { sentCount: pendingSubs.length };
    }

    return { sentCount: 0 };
  } catch (error) {
    console.error(`Error in notifyRestockSubscribers for ${product._id}:`, error.message);
    return { sentCount: 0 };
  }
};