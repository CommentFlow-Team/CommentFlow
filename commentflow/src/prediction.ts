import model from './data/model.json';
import { Settings } from './config';

const frequencies = new Map(Object.entries(model.words));
const followers = new Map(Object.entries(model.followers).map(([key, counts]) =>
    [key, new Map<string, number>(Object.entries(counts))]));
export class PrefixIndex {
    private readonly sorted: string[];
    constructor(words: Iterable<string>) { this.sorted = [...new Set(words)].sort(); }

    matches(prefix: string): string[] {
        let low = 0;
        let high = this.sorted.length;
        while (low < high) {
            const middle = (low + high) >>> 1;
            if (this.sorted[middle] < prefix) { low = middle + 1; } else { high = middle; }
        }
        const result: string[] = [];
        for (let i = low; i < this.sorted.length && this.sorted[i].startsWith(prefix); i++) {
            result.push(this.sorted[i]);
        }
        return result;
    }
}

const index = new PrefixIndex(frequencies.keys());
const common = [...frequencies.keys()].sort((a, b) => frequencies.get(b)! - frequencies.get(a)!).slice(0, 32);
const identifierPattern = /\b(?:const|let|var|class|def|function|int|double|float|char|long|boolean|String|string|auto|void)\s+([A-Za-z_][A-Za-z_0-9]{2,47})\b/g;
export function nearbyIdentifiers(lines: string[]): string[] {
    const found = new Set<string>();
    for (const line of lines.slice(-12)) {
        for (const match of line.slice(0, 320).matchAll(identifierPattern)) { found.add(match[1]); }
    }
    return [...found].slice(-24);
}

export interface Prediction { insert: string; words: string[]; }
type Options = Pick<Settings, 'minPrefix' | 'maxLength' | 'completionMode' | 'predictionMode'>;
export function predict(text: string, opts: Options, identifiers: string[] = [],
    learned: ReadonlyMap<string, number> = new Map()): Prediction[] {
    const input = text.slice(-384);
    if (!input.trim() || /(?:https?:\/\/|www\.)\S*$/i.test(input) ||
        /[^\sA-Za-z0-9_.,;:!?)]$/u.test(input)) { return []; }
    const tail = /[A-Za-z_0-9]+$/.exec(input)?.[0] ?? '';
    const lower = tail.toLowerCase();
    const partial = !!tail && !frequencies.has(lower) && !identifiers.includes(tail) && !learned.has(tail);
    if (partial && tail.length < opts.minPrefix) { return []; }
    const before = partial ? input.slice(0, -tail.length) : input;
    const sentence = before.split(/[.!?;:]/).pop() ?? '';
    const history = sentence.toLowerCase().match(/[a-z_0-9]+/g) ?? [];
    const prefix = partial ? lower : '';
    const last = history.at(-1) ?? '';
    const bi = followers.get(last);
    const tri = history.length >= 2 ? followers.get(history.slice(-2).join(' ')) : undefined;
    const ranked = new Map<string, { word: string; score: number }>();
    const contextual = opts.predictionMode === 'context';
    const pool = new Set(prefix ? index.matches(prefix) : common);
    if (!prefix && contextual) {
        for (const word of bi?.keys() ?? []) { pool.add(word); }
        for (const word of tri?.keys() ?? []) { pool.add(word); }
    }
    for (const word of [...learned.keys(), ...identifiers]) { pool.add(word); }
    for (const word of pool) {
        const key = word.toLowerCase();
        if (!key.startsWith(prefix) || key === last || (partial && key === lower)) { continue; }
        const contextScore = contextual ? (bi?.get(key) ?? 0) * 10 + (tri?.get(key) ?? 0) * 80 : 0;
        const score = Math.log2(1 + (frequencies.get(key) ?? 0)) + contextScore +
            Math.min(8, learned.get(word) ?? 0) + (identifiers.includes(word) ? (partial ? 12 : 1) : 0);
        if ((ranked.get(key)?.score ?? -1) < score) { ranked.set(key, { word, score }); }
    }
    const order = [...ranked.values()].sort((a, b) => b.score - a.score ||
        (a.word < b.word ? -1 : a.word > b.word ? 1 : 0));
    const result: Prediction[] = [];
    const capitalize = !partial && /[.!?]\s*$/.test(input);
    for (const candidate of order) {
        let word = candidate.word;
        if (partial && tail.length > 1 && tail === tail.toUpperCase()) { word = word.toUpperCase(); }
        if (capitalize) { word = word[0].toUpperCase() + word.slice(1); }
        const words = [word];
        let insert = partial ? word.slice(tail.length) : (/\s$/.test(input) ? '' : ' ') + word;
        if (!insert || insert.length > opts.maxLength) { continue; }
        if (!partial && opts.completionMode === 'phrase') {
            const context = [...history.slice(-1), word.toLowerCase()];
            while (words.length < 3) {
                const choices = followers.get(context.slice(-2).join(' '));
                if (!choices) { break; }
                const next = [...choices].sort((a, b) => b[1] - a[1]).find(([w]) => !context.includes(w))?.[0];
                if (!next || insert.length + 1 + next.length > opts.maxLength) { break; }
                words.push(next);
                context.push(next);
                insert += ' ' + next;
            }
        }
        result.push({ insert, words });
        if (result.length === 3) { break; }
    }
    return result;
}
