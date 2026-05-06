const mongoose = require("mongoose");

async function connectDB(uri) {
  mongoose.set("strictQuery", true);
  const connection = await mongoose.connect(uri);
  const { host, port, name } = connection.connection;
  console.log(`MongoDB connected: ${host}:${port}/${name}`);
}

module.exports = { connectDB };
