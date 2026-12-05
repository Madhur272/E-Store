const cloudinary = require('cloudinary').v2;

// Configure Cloudinary with credentials from environment variables
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Optional verification function to check connection status in backend logs
const connectCloudinary = async () => {
  try {
    const pingResult = await cloudinary.api.ping();
    console.log(`[Cloudinary] Connected successfully: Cloud name '${process.env.CLOUDINARY_CLOUD_NAME}' (${pingResult.status})`);
  } catch (error) {
    console.error(`[Cloudinary] Connection error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = { cloudinary, connectCloudinary };