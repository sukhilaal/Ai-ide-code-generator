import mongoose from 'mongoose';

let isConnected = false;

export async function connectDB(uri, serviceName = 'service') {
  if (isConnected) return mongoose.connection;
  if (!uri) {
    throw new Error(`[${serviceName}] MONGODB_URI is not configured`);
  }

  mongoose.set('strictQuery', true);

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 8000,
    });
    isConnected = true;
    console.log(`[${serviceName}] MongoDB connected`);
    return mongoose.connection;
  } catch (err) {
    console.error(`[${serviceName}] MongoDB connection error:`, err.message);
    throw err;
  }
}

export async function disconnectDB() {
  if (!isConnected) return;
  await mongoose.disconnect();
  isConnected = false;
}
