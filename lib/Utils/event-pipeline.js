/* LYNCX Baileys bounded event processing utility. */
import { BoundedTaskQueue } from './bounded-task-queue.js';

export class EventPipeline {
    constructor({ maxQueueSize = 512, concurrency = 1 } = {}) {
        this.queue = new BoundedTaskQueue({ maxQueueSize, concurrency });
    }

    dispatch(handler, event, payload) {
        if (typeof handler !== 'function') return Promise.reject(new TypeError('handler must be a function'));
        return this.queue.enqueue(() => handler(event, payload));
    }

    close() { this.queue.close(); }
    get pending() { return this.queue.pending; }
    get inFlight() { return this.queue.inFlight; }
    get closed() { return this.queue.closed; }
}

export default EventPipeline;
