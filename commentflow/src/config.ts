export const languages = ['python', 'java', 'javascript', 'typescript', 'c', 'cpp'] as const;
export type Language = typeof languages[number];
export function isLanguage(value: unknown): value is Language {
    return languages.some(language => language === value);
}
export interface Settings {
    enabled: boolean;
    languages: Language[];
    completionMode: 'word' | 'phrase';
    predictionMode: 'context' | 'frequency';
    delayMs: number;
    maxLength: number;
    minPrefix: number;
    learnVocabulary: boolean;
}
function integer(value: unknown, fallback: number, min: number, max: number): number {
    return typeof value === 'number' && Number.isFinite(value)
        ? Math.max(min, Math.min(max, Math.trunc(value))) : fallback;
}
export function settings(read: (key: string) => unknown): Settings {
    const selected = read('languages');
    return {
        enabled: read('enabled') !== false,
        languages: Array.isArray(selected) ? [...new Set(selected.filter(isLanguage))] : [...languages],
        completionMode: read('completionMode') === 'phrase' ? 'phrase' : 'word',
        predictionMode: read('predictionMode') === 'frequency' ? 'frequency' : 'context',
        delayMs: integer(read('delayMs'), 75, 0, 1000),
        maxLength: integer(read('maxLength'), 48, 1, 120),
        minPrefix: integer(read('minPrefix'), 2, 1, 12),
        learnVocabulary: read('learnVocabulary') === true,
    };
}
