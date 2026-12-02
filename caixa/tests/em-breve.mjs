// Apps "em breve": aparecem na lista de apps e abrem uma página com o que vão fazer, o que falta e o convite para programar.
import { startStaticServer, launch, openApp, importWalletViaUi, check, finish } from './helpers.mjs';
import { MockChain } from './mock-chain.mjs';

const MOBILE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, serviceWorkers: 'block' };
const { server, url } = await startStaticServer(8791);
const browser = await launch();
try {
    const ctx = await browser.newContext(MOBILE);
    const { page, pageErrors } = await openApp(ctx, url, { 137: new MockChain({}) });
    await importWalletViaUi(page);
    await page.waitForSelector('#apps-card [data-em-breve="mensagens"]', { timeout: 15000 });
    const lista = await page.innerText('#apps-card');
    check('a lista de apps mostra Mensagens e Mercado como "em breve"', /Mensagens/.test(lista) && /Mercado/.test(lista) && /Em breve/.test(lista));
    check('corrida aparece só como "em breve"', /Corrida/.test(lista) && (await page.locator('#apps-card [data-em-breve="corrida"]').count()) === 1);
    await page.click('#apps-card [data-em-breve="mensagens"]');
    await page.waitForSelector('.app-em-breve', { timeout: 5000 });
    const txt = await page.innerText('.app-em-breve');
    check('a página conta o que o app vai fazer e o que falta resolver', /O que o app vai fazer/.test(txt) && /O que ainda falta resolver/.test(txt));
    check('a página convida quem programa', /Venha construir com a gente/.test(txt));
    await page.screenshot({ path: 'tests/artifacts-em-breve.png' });
    await page.click('.app-em-breve .app-frame-voltar');
    check('voltar fecha a página em breve', (await page.locator('.app-em-breve').count()) === 0 && !(await page.evaluate(() => document.body.classList.contains('app-frame-aberto'))));
    check('sem erros na página', pageErrors.length === 0, pageErrors.join(' | '));
} finally {
    await browser.close();
    server.close();
}
finish();
