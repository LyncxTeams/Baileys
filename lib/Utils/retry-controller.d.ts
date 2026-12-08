export declare class RetryController {
    constructor(options?: { delay?: number; maxAttempts?: number; shouldRetry?: (error: unknown, nextAttempt: number) => boolean });
    readonly delay: number;
    readonly maxAttempts: number;
    readonly attempts: number;
    readonly stopped: boolean;
    readonly pending: boolean;
    schedule<T>(task: (context: { attempt: number; delay: number }) => T | Promise<T>, error?: unknown): Promise<boolean>;
    reset(): void;
    stop(): void;
}
export default RetryController;
