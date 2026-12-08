export declare class BoundedTaskQueueFullError extends Error {
    readonly code: 'BOUNDED_TASK_QUEUE_FULL';
}
export declare class BoundedTaskQueueClosedError extends Error {
    readonly code: 'BOUNDED_TASK_QUEUE_CLOSED';
}
export interface BoundedTaskQueueOptions {
    maxQueueSize?: number;
    concurrency?: number;
}
export declare class BoundedTaskQueue {
    constructor(options?: BoundedTaskQueueOptions);
    enqueue<T>(task: () => T | Promise<T>): Promise<T>;
    close(): void;
    readonly pending: number;
    readonly inFlight: number;
    readonly closed: boolean;
}
export default BoundedTaskQueue;
