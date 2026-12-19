// Run from the secondary checkout after server:build. Only a fresh loopback
// MongoDB on the Pages runner is eligible. Never use an Atlas connection.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { resolve } from 'node:path'

const port = Number(process.env.PREVIEW_MONGO_PORT)
assert.ok(Number.isInteger(port) && port > 1024 && port <= 65535, 'Missing test MongoDB port')
process.env.MONGODB_URI = `mongodb://127.0.0.1:${port}/first_light_preview?directConnection=true`
const { createApp } = await import(resolve('dist-server/src/server/app.js'))
const { connectDatabase, closeDatabase } = await import(resolve('dist-server/src/server/lib/db.js'))

const names = ['Alex Example', 'Sam Sample', 'Taylor Test']
const server = createServer(createApp())
async function read(path) {
  const response = await fetch(`http://127.0.0.1:${server.address().port}${path}`, {
    signal: AbortSignal.timeout(10000),
  })
  assert.equal(response.status, 200, path)
  return response.json()
}

try {
  const connection = await connectDatabase()
  const samples = connection.getClient().db('sample_mflix').collection('users')
  assert.equal(await samples.countDocuments(), 0, 'Expected an empty test database')
  await samples.insertMany(names.map(name => ({ name })))
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const session = await read('/api/auth/session')
  const users = await read('/api/demo')

  // Fail the build if either public response includes any unexpected data.
  assert.deepEqual(session, { authenticated: false, user: null })
  assert.deepEqual(users, {
    message: 'Sample users read from MongoDB.',
    database: 'sample_mflix',
    collection: 'users',
    data: names.map(name => ({ name })),
  })
  await mkdir('dist/demo', { recursive: true })
  await writeFile('dist/demo/session.json', JSON.stringify(session))
  await writeFile('dist/demo/users.json', JSON.stringify(users))
  console.log('Verified the signed-out session and three test names from /api/demo')
} finally {
  server.close()
  await closeDatabase()
}
