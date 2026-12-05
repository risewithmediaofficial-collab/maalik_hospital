import mongoose from 'mongoose'

let isConnected = false

export async function connectDB() {
  if (isConnected) return mongoose.connection

  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/maalik_hospital'
  mongoose.set('strictQuery', true)
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
  })
  isConnected = true
  console.log(`MongoDB connected: ${mongoose.connection.name}`)
  return mongoose.connection
}

export function getDbState() {
  // 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting']
  return states[mongoose.connection.readyState] || 'unknown'
}
