/* LYNCX Baileys performance utilities. */
export class BoundedTaskQueueFullError extends Error {
    constructor(message = 'Task queue is full') {
        super(message);
        this.name = 'BoundedTaskQueueFullError';
        this.code = 'BOUNDED_TASK_QUEUE_FULL';
    }
}

export class BoundedTaskQueueClosedError extends Error {
    constructor(message = 'Task queue is closed') {
        super(message);
        this.name = 'BoundedTaskQueueClosedError';
        this.code = 'BOUNDED_TASK_QUEUE_CLOSED';
    }
}

export class BoundedTaskQueue {
    #items = [];
    #head = 0;
    #running = 0;
    #closed = false;

    constructor({ maxQueueSize = 256, concurrency = 1 } = {}) {
        if (!Number.isInteger(maxQueueSize) || maxQueueSize < 1) {
            throw new TypeError('maxQueueSize must be a positive integer');
        }
        if (!Number.isInteger(concurrency) || concurrency < 1) {
            throw new TypeError('concurrency must be a positive integer');
        }
        this.maxQueueSize = maxQueueSize;
        this.concurrency = concurrency;
    }

    enqueue(task) {
        if (typeof task !== 'function') {
            return Promise.reject(new TypeError('task must be a function'));
        }
        if (this.#closed) return Promise.reject(new BoundedTaskQueueClosedError());
        if (this.pending >= this.maxQueueSize) {
            return Promise.reject(new BoundedTaskQueueFullError());
        }
        return new Promise((resolve, reject) => {
            this.#items.push({ task, resolve, reject });
            this.#drain();
        });
    }

    #drain() {
        while (!this.#closed && this.#running < this.concurrency && this.#head < this.#items.length) {
            const item = this.#items[this.#head];
            this.#items[this.#head++] = undefined;
            this.#running++;
            Promise.resolve()
                .then(item.task)
                .then(item.resolve, item.reject)
                .finally(() => {
                    this.#running--;
                    this.#compact();
                    this.#drain();
                });
        }
        this.#compact();
    }

    #compact() {
        if (this.#head >= 1024 && this.#head * 2 >= this.#items.length) {
            this.#items = this.#items.slice(this.#head);
            this.#head = 0;
        }
        if (this.#head === this.#items.length) {
            this.#items.length = 0;
            this.#head = 0;
        }
    }

    close() {
        if (this.#closed) return;
        this.#closed = true;
        const error = new BoundedTaskQueueClosedError();
        for (let i = this.#head; i < this.#items.length; i++) {
            this.#items[i]?.reject(error);
        }
        this.#items.length = 0;
        this.#head = 0;
    }

    get pending() {
        return this.#items.length - this.#head;
    }

    get inFlight() {
        return this.#running;
    }

    get closed() {
        return this.#closed;
    }
}

export default BoundedTaskQueue;
