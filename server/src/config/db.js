const mongoose = require("mongoose");

async function connectDB(uri) {
  try {
    mongoose.set("strictQuery", true);
    const connection = await mongoose.connect(uri);
    const { host, port, name } = connection.connection;
    console.log(`MongoDB connected: ${host}:${port}/${name}`);
  } catch (error) {
    console.error("MongoDB Connection Error:", error.message);
    throw error;
  }
}

module.exports = { connectDB };
