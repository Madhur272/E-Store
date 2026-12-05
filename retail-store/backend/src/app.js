const express = require('express');
const connectDB = require('./config/db');
const { connectCloudinary } = require('./config/cloudinary');

// Initialize Express application
const app = express();

// Establish database connection
connectDB();
connectCloudinary();
// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
// Health check route
app.get('/', (req, res) => {
    res.send("Backend running ");
});

app.get('/api/message', (req, res) => {
  res.json({ status: 'success', message: 'API is running and connected to MongoDB and Cloudinary!' });
});

module.exports = app;