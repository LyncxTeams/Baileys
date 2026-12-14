/* elaina-baileys by RexxHayanasi — https://github.com/rexxzyid/elaina-baileys — @rexxhayanasidev/elaina-baileys. Credit must not be removed. See LICENSE and NOTICE.md. */
export declare const viewOnceInfo: (raw: any) => { type: string; body: any; hasMedia: boolean } | null;
export declare const readViewOnce: (conn: any, quoted: any, options?: { store?: any; key?: any; tries?: number; intervalMs?: number; logger?: any }) => Promise<{ type: string; body: any; hasMedia: boolean; buffer: Buffer | null } | null>;
