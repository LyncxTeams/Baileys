/* LYNCX Baileys connection lifecycle utility. */
export class ConnectionLifecycleManager {
    #generation = 0;
    #connectPromise = null;
    #operation = Promise.resolve();
    #state = 'idle';

    get state() { return this.#state; }
    get generation() { return this.#generation; }
    get connecting() { return this.#connectPromise !== null; }

    isCurrent(generation) {
        return generation === this.#generation;
    }

    runConnect(connect) {
        if (typeof connect !== 'function') return Promise.reject(new TypeError('connect must be a function'));
        if (this.#connectPromise) return this.#connectPromise;
        const generation = ++this.#generation;
        this.#state = 'connecting';
        const operation = this.#operation.then(() => connect({ generation, isCurrent: () => this.isCurrent(generation) }));
        this.#connectPromise = operation.then((result) => {
            if (this.isCurrent(generation)) this.#state = 'connected';
            return result;
        }, (error) => {
            if (this.isCurrent(generation)) this.#state = 'idle';
            throw error;
        }).finally(() => {
            if (this.#connectPromise === wrapped) this.#connectPromise = null;
        });
        const wrapped = this.#connectPromise;
        this.#operation = wrapped.catch(() => undefined);
        return wrapped;
    }

    runDisconnect(disconnect) {
        if (typeof disconnect !== 'function') return Promise.reject(new TypeError('disconnect must be a function'));
        ++this.#generation;
        this.#state = 'disconnecting';
        const operation = this.#operation.then(() => disconnect());
        const wrapped = operation.finally(() => {
            if (this.#state === 'disconnecting') this.#state = 'idle';
        });
        this.#operation = wrapped.catch(() => undefined);
        this.#connectPromise = null;
        return wrapped;
    }

    invalidate() {
        ++this.#generation;
        this.#connectPromise = null;
        this.#state = 'idle';
        return this.#generation;
    }
}

export default ConnectionLifecycleManager;
