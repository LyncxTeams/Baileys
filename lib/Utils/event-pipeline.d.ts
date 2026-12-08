export declare class EventPipeline {
    constructor(options?: { maxQueueSize?: number; concurrency?: number });
    dispatch<T>(handler: (event: string, payload: T) => unknown | Promise<unknown>, event: string, payload: T): Promise<unknown>;
    close(): void;
    readonly pending: number;
    readonly inFlight: number;
    readonly closed: boolean;
}
export default EventPipeline;
