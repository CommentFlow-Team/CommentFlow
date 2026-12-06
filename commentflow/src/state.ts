export interface Cancellation {
    readonly isCancellationRequested: boolean;
    onCancellationRequested(fn: () => void): { dispose(): void };
}
export async function waitForTurn(ms: number, token: Cancellation): Promise<boolean> {
    if (token.isCancellationRequested) { return false; }
    if (ms === 0) { return true; }
    return new Promise(resolve => {
        const timer = setTimeout(() => { listener.dispose(); resolve(true); }, ms);
        const listener = token.onCancellationRequested(() => {
            clearTimeout(timer);
            listener.dispose();
            resolve(false);
        });
    });
}

export class RequestGate {
    private generation = 0;
    start(): number { return ++this.generation; }
    current(id: number, version: number, now: number, cancelled: boolean): boolean {
        return id === this.generation && version === now && !cancelled;
    }
}

export class Vocabulary {
    static readonly limit = 128;
    readonly counts = new Map<string, number>();
    private writes: Promise<void> = Promise.resolve();

    constructor(saved: unknown, private readonly persist: (data: [string, number][] | undefined) => PromiseLike<void>) {
        if (Array.isArray(saved)) {
            for (const entry of saved.slice(-Vocabulary.limit)) {
                if (Array.isArray(entry) && this.valid(entry[0]) && Number.isInteger(entry[1]) && entry[1] > 0) {
                    this.counts.set(entry[0], Math.min(255, entry[1]));
                }
            }
        }
    }
    private valid(word: unknown): word is string {
        return typeof word === 'string' && /^[A-Za-z_][A-Za-z_0-9]{0,47}$/.test(word);
    }
    accept(words: string[]): Promise<void> {
        for (const word of words.slice(0, 3)) {
            if (!this.valid(word)) { continue; }
            const count = this.counts.get(word) ?? 0;
            this.counts.delete(word);
            this.counts.set(word, Math.min(255, count + 1));
            if (this.counts.size > Vocabulary.limit) { this.counts.delete(this.counts.keys().next().value!); }
        }
        return this.save();
    }
    clear(): Promise<void> { this.counts.clear(); return this.save(); }
    private save(): Promise<void> {
        const data = this.counts.size ? [...this.counts] : undefined;
        const next = this.writes.then(() => this.persist(data));
        this.writes = next.catch(() => {});
        return next;
    }
}
