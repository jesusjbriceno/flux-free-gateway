import test from 'node:test';
import assert from 'node:assert';
import { getLangFromUrl, useTranslations } from './utils.ts';

test('getLangFromUrl - should extract language from URL', () => {
    const url = new URL('http://localhost:3000/es/login');
    assert.strictEqual(getLangFromUrl(url), 'es');
});

test('getLangFromUrl - should return defaultLang if no language in URL', () => {
    const url = new URL('http://localhost:3000/login');
    assert.strictEqual(getLangFromUrl(url), 'es'); // Default is ES in our case
});

test('useTranslations - should return correct translation', () => {
    const t = useTranslations('es');
    assert.ok(t('home.welcome'));
});
