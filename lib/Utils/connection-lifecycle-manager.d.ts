export declare class ConnectionLifecycleManager {
    readonly state: 'idle' | 'connecting' | 'connected' | 'disconnecting';
    readonly generation: number;
    readonly connecting: boolean;
    isCurrent(generation: number): boolean;
    runConnect<T>(connect: (context: { generation: number; isCurrent: () => boolean }) => T | Promise<T>): Promise<T>;
    runDisconnect<T>(disconnect: () => T | Promise<T>): Promise<T>;
    invalidate(): number;
}
export default ConnectionLifecycleManager;
