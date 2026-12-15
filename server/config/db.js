const mongoose = require('mongoose');
const { enableLocalStore } = require('../utils/localStore');

module.exports = async function connectDB() {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/skillswap';
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 2000 });
    console.log('MongoDB connected:', uri);
    return { localFallback: false };
  } catch (err) {
    console.warn(`MongoDB unreachable (${err.message}). Using persistent local JSON store (.local-db.json).`);
    enableLocalStore();
    return { localFallback: true };
  }
};
