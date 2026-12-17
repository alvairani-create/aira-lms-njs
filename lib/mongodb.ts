
import mongoose from "mongoose";
import dns from "node:dns";

const MONGODB_URI = process.env.MONGODB_URI;

// DNS CBN
dns.setServers(["202.158.3.7"]);

if (!MONGODB_URI) {
  throw new Error(
    "MONGODB_URI belum didefinisikan di .env.local"
  );
}

interface MongooseCache {
  conn: mongoose.Mongoose | null;
  promise: Promise<mongoose.Mongoose> | null;
}

declare global {
  var mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache =
  global.mongooseCache || {
    conn: null,
    promise: null,
  };

global.mongooseCache = cached;

export async function connectDB() {
  // JIKA KONEKSI MASIH AKTIF, GUNAKAN KEMBALI
  if (
    cached.conn &&
    mongoose.connection.readyState === 1
  ) {
    return cached.conn;
  }

  // JIKA KONEKSI SEDANG BERLANGSUNG, TUNGGU
  if (cached.promise) {
    try {
      return await cached.promise;
    } catch (error) {
      cached.promise = null;
      cached.conn = null;
      throw error;
    }
  }

  // RESET CACHE JIKA KONEKSI SUDAH TERPUTUS
  if (mongoose.connection.readyState === 0) {
    cached.conn = null;
    cached.promise = null;
  }

  // BUAT KONEKSI BARU
 cached.promise = mongoose.connect(MONGODB_URI!, {
    serverSelectionTimeoutMS: 15000,
    socketTimeoutMS: 45000,
    maxPoolSize: 10,
    minPoolSize: 0,
    retryWrites: true,
  });

  try {
    cached.conn = await cached.promise;

    console.log("MongoDB Connected Successfully");

    return cached.conn;
  } catch (error) {
    cached.conn = null;
    cached.promise = null;

    console.error("MongoDB Connection Error:", error);

    throw error;
  }
}
