/* LYNCX Baileys retry scheduling utility. */
export class RetryController {
    #attempt = 0;
    #timer = null;
    #stopped = false;
    #pendingResolve = null;

    constructor({ delay = 1000, maxAttempts = Infinity, shouldRetry = () => true } = {}) {
        if (!(delay >= 0) || !Number.isFinite(delay)) throw new TypeError('delay must be a finite non-negative number');
        if (!(maxAttempts > 0)) throw new TypeError('maxAttempts must be greater than zero');
        if (typeof shouldRetry !== 'function') throw new TypeError('shouldRetry must be a function');
        this.delay = delay;
        this.maxAttempts = maxAttempts;
        this.shouldRetry = shouldRetry;
    }

    schedule(task, error) {
        if (typeof task !== 'function') return Promise.reject(new TypeError('task must be a function'));
        if (this.#stopped || this.#attempt >= this.maxAttempts || !this.shouldRetry(error, this.#attempt + 1)) {
            return Promise.resolve(false);
        }
        if (this.#timer) return Promise.resolve(false);
        const attempt = ++this.#attempt;
        return new Promise((resolve, reject) => {
            this.#pendingResolve = resolve;
            this.#timer = setTimeout(async () => {
                this.#timer = null;
                this.#pendingResolve = null;
                if (this.#stopped) return resolve(false);
                try {
                    await task({ attempt, delay: this.delay });
                    resolve(true);
                } catch (nextError) {
                    reject(nextError);
                }
            }, this.delay);
        });
    }

    reset() {
        this.stop();
        this.#attempt = 0;
        this.#stopped = false;
    }

    stop() {
        this.#stopped = true;
        if (this.#timer) clearTimeout(this.#timer);
        this.#timer = null;
        const resolve = this.#pendingResolve;
        this.#pendingResolve = null;
        resolve?.(false);
    }

    get attempts() { return this.#attempt; }
    get stopped() { return this.#stopped; }
    get pending() { return this.#timer !== null; }
}

export default RetryController;
