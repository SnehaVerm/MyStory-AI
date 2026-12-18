import mongoose from "mongoose";
import dns from "node:dns";

// Google DNS configuration
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const connectDB = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing in .env");
    }

    const conn = await mongoose.connect(
      process.env.MONGO_URI
    );

    console.log(`MongoDB Connected: ${conn.connection.host}`);

    console.log(`Database Name: ${conn.connection.name}`);

  } catch (error) {
    console.error("MongoDB Connection Error:", error.message);
    process.exit(1);
  }
};

export default connectDB;