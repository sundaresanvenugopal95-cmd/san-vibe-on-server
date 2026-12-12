import 'dotenv/config'

export const env = {
  port: Number(process.env.PORT) || 4000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/sanvibeon',
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-me',
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  allowDevLogin:
    process.env.ALLOW_DEV_LOGIN === undefined
      ? true
      : process.env.ALLOW_DEV_LOGIN === 'true',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
}
