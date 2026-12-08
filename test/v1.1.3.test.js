import test from 'node:test';
import assert from 'node:assert/strict';
import { ConnectionLifecycleManager } from '../lib/Utils/connection-lifecycle-manager.js';
import { RetryController } from '../lib/Utils/retry-controller.js';
import { EventPipeline } from '../lib/Utils/event-pipeline.js';

test('ConnectionLifecycleManager deduplicates concurrent connects', async () => {
    const manager = new ConnectionLifecycleManager();
    let calls = 0;
    const connect = () => manager.runConnect(async () => { calls++; await new Promise(r => setTimeout(r, 5)); return 'connected'; });
    const [a, b] = await Promise.all([connect(), connect()]);
    assert.equal(a, 'connected');
    assert.equal(b, 'connected');
    assert.equal(calls, 1);
    assert.equal(manager.state, 'connected');
});

test('disconnect invalidates previous connection generation', async () => {
    const manager = new ConnectionLifecycleManager();
    const result = await manager.runConnect(({ generation }) => generation);
    assert.equal(manager.isCurrent(result), true);
    await manager.runDisconnect(async () => undefined);
    assert.equal(manager.isCurrent(result), false);
    assert.equal(manager.state, 'idle');
});

test('RetryController uses fixed delay and stops cleanly', async () => {
    const retry = new RetryController({ delay: 1, maxAttempts: 2 });
    let called = 0;
    assert.equal(await retry.schedule(() => { called++; }), true);
    assert.equal(called, 1);
    assert.equal(retry.attempts, 1);
    retry.stop();
    assert.equal(await retry.schedule(() => { called++; }), false);
    assert.equal(called, 1);
});

test('EventPipeline respects concurrency and queue limits', async () => {
    const pipeline = new EventPipeline({ maxQueueSize: 2, concurrency: 1 });
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    const first = pipeline.dispatch(async () => gate, 'one', {});
    await new Promise(resolve => setImmediate(resolve));
    const second = pipeline.dispatch(async () => 'second', 'two', {});
    const third = pipeline.dispatch(async () => 'third', 'three', {});
    await assert.rejects(pipeline.dispatch(async () => 'overflow', 'four', {}), { code: 'BOUNDED_TASK_QUEUE_FULL' });
    release('first');
    assert.equal(await first, 'first');
    assert.equal(await second, 'second');
    assert.equal(await third, 'third');
    pipeline.close();
    assert.equal(pipeline.closed, true);
});

test('RetryController stop resolves a pending retry', async () => {
    const retry = new RetryController({ delay: 1000 });
    const pending = retry.schedule(() => assert.fail('stopped task must not run'));
    retry.stop();
    assert.equal(await pending, false);
});
