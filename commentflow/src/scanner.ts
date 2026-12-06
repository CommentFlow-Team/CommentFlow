import { Language } from './config';

type Mode = 'code' | 'string' | 'block' | 'template' | 'raw' | 'unknown';
interface State {
    mode: Mode;
    end: string;
    depths: number[];
    previous: string;
}
const initial = (): State => ({ mode: 'code', end: '', depths: [], previous: '' });
const identifier = /[A-Za-z0-9_$]/;
const expressionKeywords = new Set(['return', 'throw', 'case', 'delete', 'void', 'typeof', 'new',
    'yield', 'await', 'instanceof', 'in', 'of', 'extends', 'default', 'else', 'do']);

function regexEnd(line: string, start: number): number {
    let inClass = false;
    for (let i = start + 1; i < line.length; i++) {
        const ch = line[i];
        if (ch === '\\') { i++; }
        else if (ch === '[') { if (inClass) { return -1; } inClass = true; }
        else if (ch === ']') { inClass = false; }
        else if (ch === '/' && !inClass) { return i + 1; }
    }
    return -1;
}

// Accept common single-line formatted strings with simple replacement fields.
// Complex expressions can reuse the outer quotes, so an unrecognized field is opaque.
function formattedEnd(line: string, start: number): number {
    const quote = line[start];
    if (line.startsWith(quote.repeat(3), start)) { return -1; }
    for (let i = start + 1; i < line.length; i++) {
        const ch = line[i];
        if (ch === '\\' && [quote, '\\'].includes(line[i + 1])) { i++; continue; }
        if (ch === quote) { return i + 1; }
        if ((ch === '{' || ch === '}') && line[i + 1] === ch) { i++; continue; }
        if (ch === '{') {
            const field = /^\{[A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*(?:![sra])?\}/.exec(line.slice(i));
            if (!field) { return -1; }
            i += field[0].length - 1;
        } else if (ch === '}') { return -1; }
    }
    return -1;
}

function scan(line: string, language: Language, state: State, fullLine: boolean): number {
    const python = language === 'python';
    const js = language === 'javascript' || language === 'typescript';
    const cFamily = language === 'c' || language === 'cpp';
    let start = state.mode === 'block' ? 0 : -1;
    let offset = 0;
    let firstToken = true;
    // Translation phases run before tokenization. Decline ambiguous source from here.
    if ((js && /[\u2028\u2029]/.test(line)) || (language === 'java' && /\\u/.test(line)) ||
        (cFamily && fullLine && /(?:\\|\?\?\/)\s*$/.test(line))) {
        state.mode = 'unknown';
    }
    if (state.mode === 'code' && cFamily && /^\s*#\s*(?:include|include_next|import)\s*</.test(line)) {
        const close = line.indexOf('>');
        if (close < 0) { state.mode = 'unknown'; return -1; }
        offset = close + 1;
    }
    for (let i = offset; i < line.length;) {
        if (state.mode === 'unknown') { return -1; }
        const ch = line[i];
        if (state.mode === 'block' || state.mode === 'raw') {
            const close = line.indexOf(state.end, i);
            if (close < 0) { return start; }
            i = close + state.end.length;
            if (state.mode === 'raw') { state.previous = 'value'; }
            state.mode = 'code';
            start = -1;
            continue;
        }
        if (state.mode === 'template' || state.mode === 'string') {
            if (ch === '\\') { i += 2; continue; }
            if (line.startsWith(state.end, i)) {
                i += state.end.length;
                state.mode = 'code';
                state.previous = 'value';
                continue;
            }
            if (state.mode === 'template' && line.startsWith('$' + '{', i)) {
                if (state.depths.length >= 16) { state.mode = 'unknown'; return -1; }
                state.depths.push(1);
                state.mode = 'code';
                state.previous = '';
                i += 2;
                continue;
            }
            i++;
            continue;
        }
        if (/\s/.test(ch)) { i++; continue; }
        if (language === 'javascript' && ch === '<' && /^<(?:[A-Za-z]|>)/.test(line.slice(i, i + 2)) &&
            state.previous !== 'value' && state.previous !== ']') {
            state.mode = 'unknown';
            return -1;
        }
        if (js && ((firstToken && line.startsWith('#!', i)) ||
            (language === 'javascript' && (line.startsWith('<!--', i) || (firstToken && line.startsWith('-->', i)))))) {
            return -1;
        }
        if (python ? ch === '#' : line.startsWith('//', i)) { return i + (python ? 1 : 2); }
        if (!python && line.startsWith('/*', i)) {
            state.mode = 'block';
            state.end = '*/';
            i += 2;
            start = i;
            continue;
        }
        const startsLine = firstToken;
        firstToken = false;
        if (language === 'cpp' && line.startsWith('R"', i)) {
            const match = /^R"([^ ()\\\s]{0,16})\(/.exec(line.slice(i, i + 19));
            if (!match) { state.mode = 'unknown'; return -1; }
            state.mode = 'raw';
            state.end = ')' + match[1] + '"';
            i += match[0].length;
            continue;
        }
        if (language === 'cpp' && ch === "'" && /[0-9a-f]/i.test(line[i - 1] ?? '') &&
            /[0-9a-f]/i.test(line[i + 1] ?? '') && /\b(?:0[xX][a-fA-F0-9']+|[0-9][0-9']*)$/.test(line.slice(0, i))) {
            i++;
            continue;
        }
        if (ch === '"' || ch === "'") {
            if (python && /(?:^|[^a-z0-9_])(?:[ft]r?|r[ft])$/i.test(line.slice(Math.max(0, i - 4), i))) {
                const end = formattedEnd(line, i);
                if (end < 0) { state.mode = 'unknown'; return -1; }
                i = end;
                continue;
            }
            const triple = (python || (language === 'java' && ch === '"')) && line.startsWith(ch.repeat(3), i);
            state.mode = 'string';
            state.end = triple ? ch.repeat(3) : ch;
            i += state.end.length;
            continue;
        }
        if (js && ch.charCodeAt(0) === 96) {
            state.mode = 'template';
            state.end = ch;
            i++;
            continue;
        }
        if (js && state.depths.length && (ch === '{' || ch === '}')) {
            const top = state.depths.length - 1;
            state.depths[top] += ch === '{' ? 1 : -1;
            if (!state.depths[top]) {
                state.depths.pop();
                state.mode = 'template';
                state.end = String.fromCharCode(96);
            }
            state.previous = ch;
            i++;
            continue;
        }
        if (js && ch === '/') {
            // A newline can separate statements or continue a division expression.
            if ([')', '}', '+', '-'].includes(state.previous) ||
                (startsLine && ['value', ']'].includes(state.previous))) {
                state.mode = 'unknown';
                return -1;
            }
            if (state.previous !== 'value' && state.previous !== ']') {
                const end = regexEnd(line, i);
                if (end < 0) { state.mode = 'unknown'; return -1; }
                i = end;
                state.previous = 'value';
                continue;
            }
        }
        if (js && identifier.test(ch)) {
            let end = i + 1;
            while (end < line.length && identifier.test(line[end])) { end++; }
            const word = line.slice(i, end);
            if (state.previous === '.') { state.previous = 'value'; }
            else if (word === 'break' || word === 'continue') { state.previous = 'jump'; }
            else if (word === 'debugger' || (!startsLine && state.previous === 'jump')) { state.previous = 'statement'; }
            else { state.previous = expressionKeywords.has(word) ? 'keyword' : 'value'; }
            i = end;
            continue;
        }
        state.previous = ch;
        i++;
    }
    if (fullLine && state.mode === 'string' && state.end.length === 1 && !line.endsWith('\\')) {
        state.mode = 'unknown';
    }
    return state.mode === 'unknown' ? -1 : start;
}

export const limits = { stride: 64, checkpoints: 96, lines: 1500, characters: 131072, lineLength: 16384 };
export class CommentScanner {
    private readonly checkpoints = new Map<number, State>();
    invalidate(firstLine: number): void {
        for (const line of this.checkpoints.keys()) {
            if (line > firstLine) { this.checkpoints.delete(line); }
        }
    }
    get size(): number { return this.checkpoints.size; }

    private checkpoint(line: number, state: State): void {
        if (this.checkpoints.size >= limits.checkpoints && !this.checkpoints.has(line)) {
            this.checkpoints.delete(this.checkpoints.keys().next().value!);
        }
        this.checkpoints.set(line, { ...state, depths: [...state.depths] });
    }

    context(language: Language, row: number, column: number, read: (n: number) => string): string | undefined {
        let from = 0;
        for (const key of this.checkpoints.keys()) {
            if (key <= row && key > from) { from = key; }
        }
        const saved = this.checkpoints.get(from) ?? initial();
        const state = { ...saved, depths: [...saved.depths] };
        let chars = 0;
        for (let n = from; n <= row && n - from < limits.lines; n++) {
            if (state.mode === 'unknown') { return undefined; }
            const line = read(n);
            chars += line.length;
            if (line.length > limits.lineLength) { return undefined; }
            if (chars > limits.characters) {
                // The state entering this unread line is verified even between fixed strides.
                this.checkpoint(n, state);
                return undefined;
            }
            if (n === row) {
                if (column < 0 || column > line.length) { return undefined; }
                const rest = line.slice(column);
                if (!/^\s*(?:\*\/\s*)?$/.test(rest)) { return undefined; }
                const prefix = line.slice(0, column);
                const begin = scan(prefix, language, state, false);
                if (begin < 0 || (rest.trim() && state.mode !== 'block')) { return undefined; }
                return prefix.slice(Math.max(begin, column - 384)).replace(/^\s*\*\s?/, '');
            }
            scan(line, language, state, true);
            const next = n + 1;
            if (next % limits.stride === 0) { this.checkpoint(next, state); }
        }
        return undefined;
    }
}
