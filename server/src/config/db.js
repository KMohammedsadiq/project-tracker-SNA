import mongoose from 'mongoose';

let connectionPromise = null;
let mongoConnected = false;

export async function connectDB() {
  const uri = process.env.MONGO_URI?.trim();
  if (!uri) {
    mongoConnected = false;
    return false;
  }

  if (mongoose.connection.readyState === 1) {
    mongoConnected = true;
    return true;
  }

  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(uri, {
        bufferCommands: false
      })
      .then(() => {
        mongoConnected = true;
        return true;
      })
      .catch((error) => {
        connectionPromise = null;
        mongoConnected = false;
        throw error;
      });
  }

  return connectionPromise;
}

export function isMongoMode() {
  return mongoConnected && mongoose.connection.readyState === 1;
}
