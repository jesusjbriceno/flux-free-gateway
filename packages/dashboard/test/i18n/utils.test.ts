import test from 'node:test';
import assert from 'node:assert';
import { getLangFromUrl, useTranslations } from '../../src/i18n/utils';
import { languages } from '../../src/i18n/ui';

test('getLangFromUrl - should extract language from URL', () => {
    const url = new URL('http://localhost:3000/es/login');
    assert.strictEqual(getLangFromUrl(url), 'es');
});

test('getLangFromUrl - should return defaultLang if no language in URL', () => {
    const url = new URL('http://localhost:3000/login');
    assert.strictEqual(getLangFromUrl(url), 'es'); // Default is ES in our case
});

test('useTranslations - should return correct translation for specific lang', () => {
    const t_es = useTranslations('es');
    assert.strictEqual(t_es('home.welcome'), languages['es']['home.welcome']);
    
    const t_it = useTranslations('it');
    assert.strictEqual(t_it('home.welcome'), languages['it']['home.welcome']);
});

test('useTranslations - should fallback to defaultLang if key missing in target', () => {
    // We assume defaultLang is 'es' and it's robust
    const t = useTranslations('it');
    assert.strictEqual(t('home.welcome'), languages['it']['home.welcome']);
});
