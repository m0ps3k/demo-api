import assert from 'node:assert/strict'
import { test } from 'node:test'

const base = process.env.DEMO_TEST_URL ?? 'http://localhost:5088'
const origin = process.env.DEMO_ALLOWED_ORIGIN ?? 'http://localhost:8080'
const headers = { Authorization: 'Bearer tasks-demo-token' }

test('фильтр, фиксированные ID и запрос без токена', async () => {
  const denied = await fetch(base + '/tasks')
  assert.equal(denied.status, 401)
  assert.deepEqual(await denied.json(), { code: 'unauthorized', message: 'Bearer token is required' })
  const response = await fetch(base + '/tasks?status=open', { headers })
  assert.equal(response.status, 200)
  const tasks = await response.json()
  assert.ok(tasks.some(task => task.id === 1))
  assert.ok(tasks.every(task => task.status === 'open'))
  const item = await fetch(base + '/tasks/1', { headers })
  assert.equal((await item.json()).title, 'Изучить API')
})

test('создание, Unicode, валидация и отсутствие задачи', async () => {
  const send = body => fetch(base + '/tasks', {
    method: 'POST', headers: { ...headers, Origin: origin, 'Content-Type': 'application/json' }, body,
  })
  const invalid = await send('{"title":"  "}')
  assert.equal(invalid.status, 400)
  assert.equal(invalid.headers.get('access-control-allow-origin'), origin)
  assert.equal((await send('broken')).status, 400)
  const created = await send(JSON.stringify({ title: '  Проверить «JSON»  ' }))
  assert.equal(created.status, 201)
  assert.equal(created.headers.get('access-control-allow-origin'), origin)
  assert.match(created.headers.get('access-control-expose-headers') ?? '', /\blocation\b/i)
  const item = await created.json()
  assert.deepEqual(item, { id: item.id, title: 'Проверить «JSON»', status: 'open' })
  assert.ok(item.id >= 4)
  assert.equal(created.headers.get('location'), '/tasks/' + item.id)
  const missing = await fetch(base + '/tasks/2147483647', { headers })
  assert.equal(missing.status, 404)
  assert.deepEqual(await missing.json(), { code: 'not_found', message: 'Task not found' })
})

test('preflight только для разрешённого origin', async () => {
  const preflight = (path, method, requestHeaders, from = origin) => fetch(base + path, {
    method: 'OPTIONS', headers: {
      Origin: from, 'Access-Control-Request-Method': method,
      'Access-Control-Request-Headers': requestHeaders,
    },
  })

  const get = await preflight('/tasks/1', 'GET', 'authorization')
  assert.ok(get.ok)
  assert.equal(get.headers.get('access-control-allow-origin'), origin)
  assert.match(get.headers.get('access-control-allow-methods') ?? '', /\bGET\b/)
  assert.match(get.headers.get('access-control-allow-headers') ?? '', /\bauthorization\b/i)

  const post = await preflight('/tasks', 'POST', 'authorization,content-type')
  assert.ok(post.ok)
  assert.equal(post.headers.get('access-control-allow-origin'), origin)
  assert.match(post.headers.get('access-control-allow-methods') ?? '', /\bPOST\b/)
  assert.match(post.headers.get('access-control-allow-headers') ?? '', /\bauthorization\b/i)
  assert.match(post.headers.get('access-control-allow-headers') ?? '', /\bcontent-type\b/i)

  const forbidden = await preflight('/tasks', 'POST', 'authorization,content-type', 'https://unrelated.example')
  assert.equal(forbidden.headers.get('access-control-allow-origin'), null)
})

test('обычные ответы сохраняют CORS-политику, включая ошибки API', async () => {
  const permitted = await fetch(base + '/tasks/1', { headers: { ...headers, Origin: origin } })
  assert.equal(permitted.status, 200)
  assert.equal(permitted.headers.get('access-control-allow-origin'), origin)

  const unauthorized = await fetch(base + '/tasks', { headers: { Origin: origin } })
  assert.equal(unauthorized.status, 401)
  assert.equal(unauthorized.headers.get('access-control-allow-origin'), origin)
  assert.equal((await unauthorized.json()).code, 'unauthorized')

  for (const [path, status, message] of [
    ['/tasks?status=other', 400, 'Invalid status'],
    ['/tasks/not-an-id', 400, 'Invalid id'],
    ['/tasks/2147483647', 404, 'Task not found'],
  ]) {
    const response = await fetch(base + path, { headers: { ...headers, Origin: origin } })
    assert.equal(response.status, status)
    assert.equal(response.headers.get('access-control-allow-origin'), origin)
    assert.deepEqual(await response.json(), { code: status === 400 ? 'validation' : 'not_found', message })
  }

  const foreign = await fetch(base + '/tasks/1', { headers: { ...headers, Origin: 'https://unrelated.example' } })
  assert.equal(foreign.headers.get('access-control-allow-origin'), null)

  const direct = await fetch(base + '/tasks/1', { headers })
  assert.equal(direct.status, 200)
  assert.equal(direct.headers.get('access-control-allow-origin'), null)
})
