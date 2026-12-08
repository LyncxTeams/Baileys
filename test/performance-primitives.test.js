import test from 'node:test'
import assert from 'node:assert/strict'
import { BoundedTaskQueue, BoundedTaskQueueFullError, BoundedTaskQueueClosedError } from '../lib/Utils/bounded-task-queue.js'
import { PromiseDedup } from '../lib/Utils/promise-dedup.js'

const deferred = () => {
  let resolve
  const promise = new Promise(r => { resolve = r })
  return { promise, resolve }
}

test('BoundedTaskQueue enforces concurrency and preserves order', async () => {
  const gate = deferred()
  const queue = new BoundedTaskQueue({ maxQueueSize: 3, concurrency: 1 })
  const order = []
  const first = queue.enqueue(async () => { order.push(1); await gate.promise; return 1 })
  const second = queue.enqueue(async () => { order.push(2); return 2 })
  assert.equal(queue.pending, 1)
  gate.resolve()
  assert.deepEqual(await Promise.all([first, second]), [1, 2])
  assert.deepEqual(order, [1, 2])
  assert.equal(queue.inFlight, 0)
  queue.close()
})

test('BoundedTaskQueue rejects overflow and pending tasks on close', async () => {
  const gate = deferred()
  const queue = new BoundedTaskQueue({ maxQueueSize: 1, concurrency: 1 })
  const running = queue.enqueue(() => gate.promise)
  const pending = queue.enqueue(() => 'never')
  await assert.rejects(queue.enqueue(() => 'overflow'), BoundedTaskQueueFullError)
  queue.close()
  await assert.rejects(pending, BoundedTaskQueueClosedError)
  gate.resolve('done')
  assert.equal(await running, 'done')
  await assert.rejects(queue.enqueue(() => 1), BoundedTaskQueueClosedError)
})

test('PromiseDedup shares one in-flight execution and clears after settle', async () => {
  const dedup = new PromiseDedup()
  let calls = 0
  const gate = deferred()
  const task = () => { calls++; return gate.promise }
  const a = dedup.run('same', task)
  const b = dedup.run('same', task)
  assert.equal(a, b)
  assert.equal(calls, 0)
  await Promise.resolve()
  assert.equal(calls, 1)
  gate.resolve('value')
  assert.deepEqual(await Promise.all([a, b]), ['value', 'value'])
  assert.equal(dedup.size, 0)
})

test('PromiseDedup does not retain rejected promises', async () => {
  const dedup = new PromiseDedup()
  await assert.rejects(dedup.run('x', async () => { throw new Error('expected') }), /expected/)
  assert.equal(dedup.has('x'), false)
})
