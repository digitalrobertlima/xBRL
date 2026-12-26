// Celular, tablet e computador: nada estoura a largura, o menu fica onde deve e o Início usa a tela larga.
import { startStaticServer, launch, openApp, importWalletViaUi, check, finish } from './helpers.mjs';
import { MockChain } from './mock-chain.mjs';

const TAMANHOS = [[320, 640], [390, 844], [844, 390], [820, 1180], [1024, 768], [1440, 900], [1920, 1080]];
const { server, url } = await startStaticServer(8802);
const browser = await launch();
try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    const { page, pageErrors } = await openApp(ctx, url, new MockChain());
    await importWalletViaUi(page);
    const estouros = [];
    for (const aba of ['learn', 'pixswap', 'earn', 'audit', 'wallet']) {
        await page.click(`.nav-tab-btn[data-tab="${aba}"]`);
        for (const [width, height] of TAMANHOS) {
            await page.setViewportSize({ width, height });
            await page.waitForTimeout(120);
            const largura = await page.evaluate(() => document.documentElement.scrollWidth);
            if (largura > width) estouros.push(`${aba} em ${width}px: ${largura}px`);
        }
    }
    check('nenhuma aba passa da largura da tela, de 320 a 1920 px', estouros.length === 0, estouros.join(' | '));
    const medir = async (width, height) => {
        await page.setViewportSize({ width, height });
        await page.waitForTimeout(150);
        return page.evaluate(() => {
            const r = (s) => document.querySelector(s).getBoundingClientRect();
            return { menu: r('.main-nav').top, saldo: r('#balance-card').toJSON(), bitcoin: r('#btc-live-card').toJSON() };
        });
    };
    const cel = await medir(390, 844);
    check('celular: menu embaixo e cartões um embaixo do outro', cel.menu > 844 * 0.8 && cel.bitcoin.top > cel.saldo.bottom, JSON.stringify([cel.menu, cel.saldo.bottom, cel.bitcoin.top]));
    const pc = await medir(1440, 900);
    check('computador: menu no topo e Início em duas colunas', pc.menu < 40 && pc.bitcoin.left > pc.saldo.right, JSON.stringify([pc.menu, pc.saldo.right, pc.bitcoin.left]));
    const tablet = await medir(820, 1180);
    check('tablet: menu embaixo e Início em duas colunas', tablet.menu > 1180 * 0.8 && tablet.bitcoin.left > tablet.saldo.right);
    check('sem erros na página', pageErrors.length === 0, pageErrors.join(' | '));
} finally {
    await browser.close();
    server.close();
}
finish();
