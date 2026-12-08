/* LYNCX Baileys performance utilities. */
export class PromiseDedup {
    #inFlight = new Map();

    run(key, task) {
        if (typeof key !== 'string' || !key) {
            return Promise.reject(new TypeError('key must be a non-empty string'));
        }
        if (typeof task !== 'function') {
            return Promise.reject(new TypeError('task must be a function'));
        }
        const existing = this.#inFlight.get(key);
        if (existing) return existing;

        const promise = Promise.resolve()
            .then(task)
            .finally(() => {
                if (this.#inFlight.get(key) === promise) {
                    this.#inFlight.delete(key);
                }
            });
        this.#inFlight.set(key, promise);
        return promise;
    }

    has(key) {
        return this.#inFlight.has(key);
    }

    get size() {
        return this.#inFlight.size;
    }

    clear() {
        this.#inFlight.clear();
    }
}

export default PromiseDedup;
