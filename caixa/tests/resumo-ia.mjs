// Menu → "Perguntar a uma IA": texto fixo que explica o app, no limite, sem nada da carteira aberta.
import { startStaticServer, launch, openApp, importWalletViaUi, check, finish, TEST_MNEMONIC } from './helpers.mjs';
import { MockChain } from './mock-chain.mjs';

const { server, url } = await startStaticServer(8803);
const browser = await launch();
try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
    const { page, pageErrors } = await openApp(ctx, url, new MockChain());
    await importWalletViaUi(page);
    await page.click('#btn-open-menu');
    await page.click('.ob-menu [data-m="ia"]');
    const texto = await page.inputValue('#ia-texto');
    check('cabe em 1.500 letras', texto.length > 500 && texto.length <= 1500, String(texto.length));
    check('não leva endereço nem palavras da carteira', !/0x[0-9a-f]{6}|bc1/i.test(texto) && !texto.includes(TEST_MNEMONIC.slice(0, 14)));
    check('avisa dos riscos e manda a IA não pedir as palavras', /não me peça minhas palavras/.test(texto) && /Não passou por auditoria/.test(texto));
    await page.click('#ia-copiar');
    await page.waitForSelector('#ia-aviso:not(:empty)');
    check('copia exatamente o que a pessoa vê', (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r/g, '') === texto);
    await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: () => Promise.reject(new Error('não')) } }));
    await page.click('#ia-copiar');
    await page.waitForFunction(() => /já está marcado/.test(document.getElementById('ia-aviso').textContent));
    check('sem permissão para copiar, o texto fica marcado', await page.evaluate(() => { const t = document.getElementById('ia-texto'); return t.selectionEnd - t.selectionStart === t.value.length; }));
    for (const [width, height] of [[320, 640], [390, 844], [844, 390], [820, 1180], [1440, 900], [1920, 1080]]) {
        await page.setViewportSize({ width, height });
        await page.waitForTimeout(100);
        const largura = await page.evaluate(() => document.documentElement.scrollWidth);
        await page.locator('#ia-fechar').scrollIntoViewIfNeeded();
        check(`cabe em ${width}px, com o botão de fechar ao alcance`, largura <= width && await page.locator('#ia-fechar').isVisible());
    }
    await page.click('#ia-fechar');
    check('fecha', (await page.locator('#ia-texto').count()) === 0);
    check('sem erros na página', pageErrors.length === 0, pageErrors.join(' | '));
} finally {
    await browser.close();
    server.close();
}
finish();
