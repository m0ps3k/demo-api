import express from 'express'
import type { Response, ErrorRequestHandler } from 'express'
import { readFileSync } from 'node:fs'

type Task = { id: number; title: string; status: 'open' | 'done' }
const tasks: Task[] = JSON.parse(readFileSync(new URL('../fixtures.json', import.meta.url), 'utf8'))
const origin = process.env.DEMO_ALLOWED_ORIGIN ?? 'http://localhost:8080'
const badBody = 'Expected title (1–120 characters) and optional status (open or done)'
const error = (res: Response, status: number, code: string, message: string) =>
  res.status(status).json({ code, message })

const app = express()
app.disable('x-powered-by')
app.set('query parser', 'simple')
app.use('/tasks', (req, res, next) => {
  res.vary('Origin')
  if (req.get('origin') === origin) {
    res.set('Access-Control-Allow-Origin', origin)
    res.set('Access-Control-Expose-Headers', 'Location')
    if (req.method === 'OPTIONS') {
      res.set('Access-Control-Allow-Methods', 'GET, POST')
      res.set('Access-Control-Allow-Headers', 'Authorization, Content-Type')
    }
  }
  if (req.method === 'OPTIONS') return res.sendStatus(204)
  if (req.get('authorization') !== 'Bearer tasks-demo-token')
    return error(res, 401, 'unauthorized', 'Bearer token is required')
  next()
})
app.get('/tasks', (req, res) => {
  const raw = req.query.status
  const status = Array.isArray(raw) ? raw[0] : raw
  if (status === undefined) return res.json(tasks)
  if (status !== 'open' && status !== 'done') return error(res, 400, 'validation', 'Invalid status')
  res.json(tasks.filter(task => task.status === status))
})
app.get('/tasks/:id', (req, res) => {
  const id = Number(req.params.id)
  if (!/^[0-9]+$/.test(req.params.id) || id < 1 || id > 2147483647)
    return error(res, 400, 'validation', 'Invalid id')
  const task = tasks.find(task => task.id === id)
  return task ? res.json(task) : error(res, 404, 'not_found', 'Task not found')
})
app.post('/tasks', express.json({ type: () => true }), (req, res) => {
  const title = typeof req.body?.title === 'string' ? req.body.title.trim() : ''
  const status = req.body?.status === undefined ? 'open' : req.body.status
  const length = Array.from(title).length
  if (!length || length > 120 || !title.isWellFormed() || (status !== 'open' && status !== 'done'))
    return error(res, 400, 'validation', badBody)
  const task: Task = { id: tasks.at(-1)!.id + 1, title, status }
  tasks.push(task)
  res.location('/tasks/' + task.id).status(201).json(task)
})
const invalidBody: ErrorRequestHandler = (_error, _req, res, _next) => {
  error(res, 400, 'validation', badBody)
}
app.use(invalidBody)
app.listen(5088, process.env.DEMO_HOST ?? '127.0.0.1')
