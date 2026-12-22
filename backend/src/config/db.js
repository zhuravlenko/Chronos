const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const user = process.env.MONGO_USER;
    const pass = process.env.MONGO_PASSWORD;

    const uri = `mongodb://${user}:${pass}@mongo-db:27017/chronos?authSource=admin`;

    await mongoose.connect(uri);
    console.log('MongoDB Connected successfully');
  } catch (error) {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  }
};

module.exports = connectDB;
