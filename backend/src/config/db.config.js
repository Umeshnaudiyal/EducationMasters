import mongoose from 'mongoose';

let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

const connectDB = async () => {
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }


  if (!cached.promise) {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://EduAdmin:3FQWDVTxXdXxyBYobXor@serpsuggest.com:27017/edu_admin';
    const opts = {
      bufferCommands: false,
      serverSelectionTimeoutMS: 10000,
    };

    cached.promise = mongoose.connect(mongoUri, opts).then(async (mongooseInstance) => {
      console.log(`[MongoDB] Connected successfully: ${mongooseInstance.connection.host}`);
      // Clean up legacy/invalid parallel multikey indexes if present
      try {
        const questionColl = mongooseInstance.connection.collection('questions');
        const indexes = await questionColl.indexes();
        const invalidIdx = indexes.find(
          (idx) => idx.name === 'examinations_1_years_1' || (idx.key && idx.key.examinations && idx.key.years)
        );
        if (invalidIdx) {
          await questionColl.dropIndex(invalidIdx.name);
          console.log(`[MongoDB] Successfully dropped invalid multikey index: ${invalidIdx.name}`);
        }
      } catch (dropErr) {
        // Ignore if collection doesn't exist or index already dropped
      }
      return mongooseInstance;
    }).catch((err) => {
      cached.promise = null;
      console.error(`[MongoDB] Connection error: ${err.message}`);
      throw err;
    });
  }

  cached.conn = await cached.promise;
  return cached.conn;
};

export default connectDB;
