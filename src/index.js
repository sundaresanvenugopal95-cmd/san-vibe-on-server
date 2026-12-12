import { createApp, env } from './app.js'
import { connectDb } from './db.js'

async function main() {
  try {
    await connectDb()
    const app = createApp()
    app.listen(env.port, () => {
      console.log(`[api] listening on http://localhost:${env.port}`)
      if (!env.googleClientId) {
        console.log(
          '[api] GOOGLE_CLIENT_ID not set — Google login disabled' +
            (env.allowDevLogin ? ', dev login enabled' : ''),
        )
      }
    })
  } catch (err) {
    console.error('[api] failed to start:', err.message)
    process.exit(1)
  }
}

main()
