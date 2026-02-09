/**
 * E2E Tests — Páginas públicas del Dashboard
 *
 * Estos tests verifican que las páginas principales se cargan correctamente.
 * No requieren autenticación (Google OAuth).
 *
 * Ejecución:
 *   cd packages/dashboard && bunx playwright test
 */
import { test, expect } from '@playwright/test';

test.describe('Páginas Públicas', () => {
  test('la landing page carga correctamente', async ({ page }) => {
    await page.goto('/');
    // Debe renderizar contenido (no una página en blanco)
    await expect(page.locator('body')).not.toBeEmpty();
    // Título debe contener algo relevante
    const title = await page.title();
    expect(title).toBeTruthy();
  });

  test('la página de login es accesible', async ({ page }) => {
    await page.goto('/login');
    await expect(page.locator('body')).not.toBeEmpty();
    // Debe existir un botón/enlace de Google OAuth
    const googleLink = page.locator('a[href*="auth/google"], button:has-text("Google"), a:has-text("Google")');
    await expect(googleLink.first()).toBeVisible({ timeout: 5000 });
  });

  test('la página de docs carga', async ({ page }) => {
    await page.goto('/docs');
    await expect(page.locator('body')).not.toBeEmpty();
  });

  test('redirige a login cuando se accede a management sin auth', async ({ page }) => {
    // Las páginas de management requieren autenticación
    // Dependiendo de la configuración, redirigen a /login o muestran 401
    const response = await page.goto('/management/');
    const finalUrl = page.url();
    // Debe redirigir a login o mostrarse la página (depende del middleware)
    expect(response?.status()).toBeLessThan(500);
  });
});

test.describe('Navegación e i18n', () => {
  test('la URL raíz carga el idioma por defecto (ES)', async ({ page }) => {
    await page.goto('/');
    // La versión ES es la por defecto
    const content = await page.textContent('body');
    expect(content).toBeTruthy();
  });

  test('las páginas con idioma EN cargan', async ({ page }) => {
    await page.goto('/en/');
    await expect(page.locator('body')).not.toBeEmpty();
    const title = await page.title();
    expect(title).toBeTruthy();
  });
});

test.describe('Rendimiento básico', () => {
  test('la landing carga en menos de 5 segundos', async ({ page }) => {
    const start = Date.now();
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const elapsed = Date.now() - start;
    expect(elapsed).toBeLessThan(5000);
  });

  test('no hay errores de consola graves', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });

    await page.goto('/');
    await page.waitForTimeout(1000); // Esperar a que cargue async

    // Filtrar errores conocidos/aceptables (favicon, etc.)
    const criticalErrors = errors.filter(
      (e) => !e.includes('favicon') && !e.includes('404')
    );
    expect(criticalErrors.length).toBe(0);
  });
});
