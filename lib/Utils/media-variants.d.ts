/* elaina-baileys by RexxHayanasi — https://github.com/rexxzyid/elaina-baileys — @rexxhayanasidev/elaina-baileys. Credit must not be removed. See LICENSE and NOTICE.md. */
export type MediaVariantQuality = 'original' | 'hd' | 'hevc' | 'motion' | 'sd';
export interface MediaVariantEntry<T = any> {
    message: T;
    quality: MediaVariantQuality;
    kind: 'image' | 'video';
    associationType?: number;
}
export interface MediaVariantGroup<T = any> {
    parent?: T;
    variants: MediaVariantEntry<T>[];
    best: MediaVariantEntry<T> | null;
}
export declare const getMediaVariants: <T = any>(messages: T[] | Map<unknown, T> | Record<string, T>) => MediaVariantGroup<T>[];
export declare const getMediaVariant: <T = any>(message: T, messages: T[] | Map<unknown, T> | Record<string, T>, options?: { quality?: MediaVariantQuality | 'best' }) => T;
