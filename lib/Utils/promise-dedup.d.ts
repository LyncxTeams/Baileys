export declare class PromiseDedup {
    run<T>(key: string, task: () => T | Promise<T>): Promise<T>;
    has(key: string): boolean;
    readonly size: number;
    clear(): void;
}
export default PromiseDedup;
