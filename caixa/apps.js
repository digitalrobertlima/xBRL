// =====================================================================
// Apps dentro da carteira
// A Caixa Forte abre apps de confiança numa janela própria e empresta a carteira para eles, sem nunca
// entregar a chave: o app pede, a Caixa Forte mostra o que vai acontecer e só assina se você confirmar.
//
// Primeiro app: BRLS — Real Soberano (real digital 1:1, trabalho com pagamento garantido, conversa cifrada).
// Protocolo "ponte BRLS" (postMessage), igual ao de wallet/src/externa.js no repositório do BRLS:
//   app → aqui  { brls: 1, tipo: "ola" }
//   aqui → app  { brls: 1, tipo: "ponte", endereco, chainId, nome }
//   app → aqui  { brls: 1, tipo: "pedido", id, method, params, descricao }
//   aqui → app  { brls: 1, tipo: "resposta", id, result | erro }
//   aqui → app  { brls: 1, tipo: "conta", endereco }   (trocou de carteira)
// No app Android (Tor embutido), a janela do app não tem internet. Ela pede a rede por aqui:
//   app → aqui  { brls: 1, tipo: "rede", id, url, method, headers, corpo }
//   aqui → app  { brls: 1, tipo: "rede-resposta", id, status, conteudo, corpo } | { ..., erro }
//   app → aqui  { brls: 1, tipo: "copiar", texto }
// O pedido sai pelo fetch da Caixa Forte, que no APK é a ponte nativa: Tor, um caminho por endereço.
// Os arquivos do app vêm de dentro do APK (mesma origem oficial), nunca baixados na hora.
// Só fala com a janela do app aberto e com a origem cadastrada abaixo.
// =====================================================================
(function (global) {
    'use strict';

    const APPS = [
        {
            id: 'brls',
            nome: 'BRLS — Real Soberano',
            icone: '🏛️',
            resumo: 'Real digital 1:1. Contrate ou trabalhe com o pagamento travado em contrato até o serviço ser feito.',
            url: 'https://digitalrobertlima.github.io/xBRL/wallet/',
            origem: 'https://digitalrobertlima.github.io',
            implantacao: 'https://digitalrobertlima.github.io/xBRL/wallet/src/deployments/137.json',
            nomesContratos: { xBRL: 'Moeda BRLS', ReservaBRL: 'Reserva do BRLS', CofreCripto: 'Cofre cripto do BRLS', EscrowTrabalho: 'Trabalhos do BRLS', Mensageiro: 'Conversas do BRLS', Encaminhador: 'Envio sem gás do BRLS' },
            conversa: true, // pode pedir a chave pública e o segredo da conversa cifrada
            chainId: 137,
        },
        // Apps só de leitura (não pedem assinatura): recebem o endereço pela ponte e leem a rede pela Caixa Forte.
        {
            id: 'investir',
            nome: 'Investir',
            icone: '📈',
            resumo: 'Meu balanço: quanto entrou, quanto saiu, as taxas e se deu lucro ou prejuízo. Sem promessa de rendimento.',
            url: 'https://digitalrobertlima.github.io/brls-investir/',
            origem: 'https://digitalrobertlima.github.io',
            chainId: 137,
        },
        {
            id: 'entregas',
            nome: 'Entregas',
            icone: '🛵',
            resumo: 'Para quem entrega: vagas abertas, suas entregas e quanto você ganhou. Recebe na hora, com o código na porta.',
            url: 'https://digitalrobertlima.github.io/brls-entregas/',
            origem: 'https://digitalrobertlima.github.io',
            chainId: 137,
        },
    ];
    // Apps que ainda não existem: aparecem na lista com "Em breve" e abrem uma página que conta o que vão
    // fazer, o que falta resolver e convida quem programa a construir junto (tudo aberto, no GitHub).
    const EM_BREVE = [
        {
            id: 'mensagens',
            nome: 'Mensagens',
            icone: '💬',
            resumo: 'Conversa cifrada de ponta a ponta, sem número de telefone.',
            vai: [
                'Conversar com qualquer pessoa da rede, cifrado de ponta a ponta: só quem conversa lê.',
                'Sem número de telefone e sem cadastro: cada pessoa é reconhecida pelo rosto da carteira e por três palavras de conferência.',
                'Grupos (família, trabalho, loja e clientes).',
                'Funcionar sem internet entre celulares perto um do outro (rede sem internet, no app Android).',
            ],
            falta: [
                'Entregar a mensagem sem servidor: na blockchain cada mensagem paga uma taxa e fica guardada para sempre (cifrada).',
                'Rede sem internet: precisa de Bluetooth e Wi-Fi Direct no Android; o navegador não deixa um celular falar direto com outro.',
                'Achar um contato sem telefone e sem nome público, sem perder o anonimato.',
                'Avisar a mensagem nova com o app fechado, sem depender de um servidor só.',
            ],
            repo: 'https://github.com/digitalrobertlima/xBRL/issues',
        },
        {
            id: 'corrida',
            nome: 'Corrida',
            icone: '🚗',
            resumo: 'Corrida de pessoa para pessoa, paga em BRLS, sem intermediário ficando com a maior parte.',
            vai: [
                'Pedir corrida de moto, carro simples ou carro melhor, com o preço combinado antes.',
                'O pagamento fica guardado no contrato e o motorista recebe ao chegar ao destino.',
                'O endereço exato vai cifrado só para o motorista que você aprovar.',
            ],
            falta: [
                'Conferir a CNH, o documento do carro e o seguro de quem dirige, sem um servidor central.',
                'Segurança de quem anda: compartilhar a corrida e pedir ajuda mesmo com o app fechado.',
                'Rotas sem abusar de serviços públicos gratuitos.',
                'Regras de cada cidade para transporte por aplicativo.',
            ],
            repo: 'https://github.com/digitalrobertlima/brls-corrida',
        },
        {
            id: 'mercado',
            nome: 'Mercado',
            icone: '🛍️',
            resumo: 'Lojas, comida e entregas da sua cidade, pagando em BRLS, num app só para isso.',
            vai: [
                'Achar lojas pela sua cidade e pelo seu bairro, por categoria e por nome.',
                'Pedir comida, mercado e farmácia, com retirada no balcão ou entrega.',
                'Ver as notas que cada loja recebeu de quem já comprou.',
                'Hoje isso já funciona, em versão simples, dentro do BRLS (Vitrine).',
            ],
            falta: [
                'Busca rápida no Brasil inteiro sem um servidor: ler todos os anúncios da blockchain fica lento com muitas lojas.',
                'Fotos leves: guardar foto na blockchain custa caro.',
                'Entregadores: como provar a entrega sem GPS (que dá para falsificar).',
            ],
            repo: 'https://github.com/digitalrobertlima/xBRL/issues',
        },
    ];

    // Só para os testes automáticos (apontar para uma cópia local do app numa rede de teste).
    if (global.__RDESK_APPS_TESTE__) Object.assign(APPS[0], global.__RDESK_APPS_TESTE__);

    const W = () => global.RdeskWallet;
    const NATIVO = () => !!global.RDESK_NATIVE; // dentro do app Android: rede só pelo Tor
    const E = () => global.ethers;
    let aberto = null; // { app, overlay, iframe, ouvir, desligarConta, contratos }

    const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const curto = (a) => (a ? `${a.slice(0, 6)}…${a.slice(-4)}` : '');
    const fmtPol = (wei) => {
        const n = Number(E().utils.formatEther(wei || 0));
        return n.toLocaleString('pt-BR', { maximumFractionDigits: n < 0.01 ? 6 : 4 });
    };

    // ---------- cartão na tela inicial ----------
    function pintarCartao() {
        const alvo = document.getElementById('apps-card');
        if (!alvo) return;
        alvo.innerHTML = `
            <div class="section-head"><div><h2>Apps na sua carteira</h2><small class="muted-sm">Usam esta carteira sem ver a sua chave. Tudo que mexe em dinheiro pede a sua confirmação aqui.</small></div></div>
            ${APPS.map((a) => `
                <button type="button" class="app-item" data-app="${esc(a.id)}">
                    <span class="app-ico" aria-hidden="true">${a.icone}</span>
                    <span class="app-txt"><strong>${esc(a.nome)}</strong><small>${esc(a.resumo)}</small></span>
                    <span class="app-ir" aria-hidden="true">Abrir</span>
                </button>`).join('')}
            ${EM_BREVE.map((a) => `
                <button type="button" class="app-item em-breve" data-em-breve="${esc(a.id)}">
                    <span class="app-ico" aria-hidden="true">${a.icone}</span>
                    <span class="app-txt"><strong>${esc(a.nome)}</strong><small>${esc(a.resumo)}</small></span>
                    <span class="app-ir">Em breve</span>
                </button>`).join('')}`;
        alvo.querySelectorAll('[data-em-breve]').forEach((b) => b.addEventListener('click', () => abrirEmBreve(b.getAttribute('data-em-breve'))));
        alvo.querySelectorAll('[data-app]').forEach((b) => b.addEventListener('click', () => abrir(b.getAttribute('data-app'))));
    }

    // ---------- página "em breve" ----------
    function abrirEmBreve(id) {
        const a = EM_BREVE.find((x) => x.id === id);
        if (!a) return;
        fecharEmBreve();
        const ov = document.createElement('div');
        ov.className = 'app-frame-overlay app-em-breve';
        ov.setAttribute('role', 'dialog');
        ov.setAttribute('aria-modal', 'true');
        ov.setAttribute('aria-label', `${a.nome}: em breve`);
        ov.innerHTML = `
            <div class="app-frame-bar">
                <button type="button" class="app-frame-voltar" aria-label="Fechar">← Voltar</button>
                <strong>${a.icone} ${esc(a.nome)}</strong>
            </div>
            <div class="em-breve-corpo">
                <p class="em-breve-selo">Em breve</p>
                <h2>${esc(a.nome)}</h2>
                <p>${esc(a.resumo)}</p>
                <h3>O que o app vai fazer</h3>
                <ul>${a.vai.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
                <h3>O que ainda falta resolver</h3>
                <ul>${a.falta.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
                <div class="em-breve-convite">
                    <strong>Você programa?</strong>
                    <p>Todo o código é aberto. Escolha um dos problemas acima e venha resolver com a gente.</p>
                    <button type="button" class="btn-primary em-breve-repo">Venha construir com a gente</button>
                </div>
            </div>`;
        document.body.appendChild(ov);
        document.body.classList.add('app-frame-aberto');
        ov.querySelector('.app-frame-voltar').addEventListener('click', fecharEmBreve);
        ov.querySelector('.em-breve-repo').addEventListener('click', () => abrirLink({ url: a.repo }));
    }
    function fecharEmBreve() {
        document.querySelector('.app-em-breve')?.remove();
        if (!aberto) document.body.classList.remove('app-frame-aberto');
    }

    // ---------- abrir / fechar ----------
    function abrir(id, extra = '') {
        const app = APPS.find((a) => a.id === id);
        if (!app) return;
        const w = W();
        if (!w?.address) { w?.openModal?.('add'); return; }
        if (w.isWatchOnly?.()) { avisar('Esta carteira é só de observação. Escolha uma carteira com chave para usar o app.'); return; }
        if (w.isLocked?.()) { w.openModal?.('unlock'); avisar('Destranque o cofre e toque em Abrir de novo.'); return; }
        fechar();

        const overlay = document.createElement('div');
        overlay.className = 'app-frame-overlay';
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');
        overlay.setAttribute('aria-label', app.nome);
        overlay.setAttribute('aria-busy', 'true'); // não atualiza o app no meio do uso
        overlay.innerHTML = `
            <div class="app-frame-bar">
                <button type="button" class="app-frame-voltar" aria-label="Fechar o app">← Voltar</button>
                <strong>${app.icone} ${esc(app.nome)}</strong>
                <span class="app-frame-conta">${esc(curto(w.address))}</span>
                <span class="app-frame-diag" aria-live="off"></span>
            </div>
            <iframe class="app-frame" title="${esc(app.nome)}" src="${esc(app.url)}?via=caixaforte${NATIVO() ? '&tor=ponte' : ''}${esc(extra)}" allow="camera; clipboard-read; clipboard-write; web-share; geolocation; screen-wake-lock" referrerpolicy="no-referrer"></iframe>`;
        document.body.appendChild(overlay);
        document.body.classList.add('app-frame-aberto');
        const iframe = overlay.querySelector('iframe');
        overlay.querySelector('.app-frame-voltar').addEventListener('click', fechar);

        // Diagnóstico visível: quando um app "só carrega", mostra se a janela falou com a Caixa Forte e como a rede respondeu.
        const diag = { ola: 0, pedidos: 0, respostas: 0, falhas: 0, ultima: '' };
        const rotuloDiag = overlay.querySelector('.app-frame-diag');
        const mostrarDiag = () => {
            if (!rotuloDiag) return;
            rotuloDiag.textContent = diag.ola ? `rede ${diag.respostas}/${diag.pedidos}${diag.falhas ? ` · ${diag.falhas} falhas` : ''}` : 'ligando…';
            rotuloDiag.title = diag.ultima ? `Última falha: ${diag.ultima}` : '';
        };
        mostrarDiag();
        rotuloDiag?.addEventListener('click', () => avisar(diag.ultima ? `Última falha — ${diag.ultima}` : `Janela ligada: ${diag.pedidos} pedidos, ${diag.respostas} respostas.`));
        const enviar = (msg) => iframe.contentWindow?.postMessage({ brls: 1, ...msg }, app.origem);
        const ouvir = (ev) => {
            if (!aberto || ev.source !== iframe.contentWindow || ev.origin !== app.origem) return;
            const d = ev.data;
            if (!d || d.brls !== 1) return;
            if (d.tipo === 'ola') { diag.ola++; enviar({ tipo: 'ponte', endereco: W().address, chainId: app.chainId, nome: 'Caixa Forte', rede: NATIVO() }); mostrarDiag(); }
            if (d.tipo === 'rede' && NATIVO()) {
                diag.pedidos++;
                mostrarDiag();
                rede(d).then((r) => {
                    if (aberto?.iframe !== iframe) return;
                    diag.respostas++;
                    if (r.erro || r.status >= 400) { diag.falhas++; try { diag.ultima = `${new URL(d.url).host}: ${r.erro || r.status}`; } catch (e) { diag.ultima = String(r.erro || r.status); } }
                    mostrarDiag();
                    if (!r.erro && r.status === 200) aberto.redeOk++;
                    enviar({ tipo: 'rede-resposta', id: d.id, ...r });
                });
            }
            avisosDoApp(d);
            // Um app pede para abrir outro (ex.: Entregas → a entrega nº 12 na carteira BRLS). Só ids conhecidos e número.
            if (d.tipo === 'abrir-app') {
                if (d.app === 'brls' && /^\d{1,12}$/.test(String(d.trabalho || ''))) setTimeout(() => abrir('brls', `&trabalho=${d.trabalho}`), 0);
                else if (d.app === 'investir' || d.app === 'entregas') setTimeout(() => abrir(d.app), 0);
                else if (d.app === 'bitcoin') setTimeout(fechar, 0); // o Bitcoin mora na própria Caixa Forte
                return;
            }
            if (d.tipo === 'copiar' && NATIVO() && typeof d.texto === 'string') {
                navigator.clipboard?.writeText(d.texto.slice(0, 4000)).then(() => avisar('Copiado. A área de transferência se apaga sozinha em 60 s.'), () => {});
            }
            if (d.tipo === 'pedido') {
                tratar(app, d)
                    .then((result) => enviar({ tipo: 'resposta', id: d.id, result }))
                    .catch((e) => enviar({ tipo: 'resposta', id: d.id, erro: { code: e.code || 4001, message: String(e.message || e).slice(0, 300) } }));
            }
        };
        global.addEventListener('message', ouvir);
        // Só avisa o app quando a conta muda DE VERDADE (o aviso da carteira também dispara ao atualizar saldos)
        let ultimaConta = String(W().address || '').toLowerCase();
        const desligarConta = W().onAccountChange?.(() => {
            const agora = String(W().address || '').toLowerCase();
            if (!aberto || aberto.iframe !== iframe || !agora || agora === ultimaConta) return;
            ultimaConta = agora;
            enviar({ tipo: 'conta', endereco: W().address });
        });
        aberto = { app, overlay, iframe, ouvir, desligarConta, contratos: null, redeOk: 0 };
        carregarContratos(app);
    }

    function fechar() {
        if (!aberto) return;
        global.removeEventListener('message', aberto.ouvir);
        if (typeof aberto.desligarConta === 'function') aberto.desligarConta();
        try { global.RdeskNative?.keepScreenOn?.(false); global.RdeskNative?.plantao?.(false, ''); } catch (_) { /* sem ponte nativa */ }
        aberto.overlay.remove();
        document.body.classList.remove('app-frame-aberto');
        aberto = null;
    }

    async function carregarContratos(app) {
        if (!app.implantacao) return;
        try {
            const r = await fetch(app.implantacao, { cache: 'no-cache' });
            const j = await r.json();
            const mapa = {};
            for (const [k, nome] of Object.entries(app.nomesContratos)) if (j[k]) mapa[String(j[k]).toLowerCase()] = nome;
            if (aberto && aberto.app === app) aberto.contratos = mapa;
        } catch (e) { /* sem nomes: mostra o endereço */ }
    }

    // ---------- Pedidos do BRLS ao aparelho: GPS, tela acesa, plantão e avisos ----------
    // Plantão = corrida em andamento, motorista online ou loja recebendo pedidos: no APK, liga um aviso
    // fixo que mantém o app vivo em segundo plano (PlantaoService). Avisos: notificação do sistema.
    function avisosDoApp(d) {
        const N = global.RdeskNative;
        if (d.tipo === 'gps' && NATIVO()) abrirGps(d);
        if (d.tipo === 'abrir') abrirLink(d);
        if (d.tipo === 'tela-acesa' && NATIVO() && typeof N?.keepScreenOn === 'function') N.keepScreenOn(!!d.liga);
        if (d.tipo === 'plantao' && NATIVO() && typeof N?.plantao === 'function') {
            if (d.liga && global.Notification?.permission === 'default') global.Notification.requestPermission?.();
            N.plantao(!!d.liga, String(d.texto || '').slice(0, 120));
        }
        if (d.tipo === 'notificar' && typeof d.titulo === 'string') {
            const titulo = d.titulo.slice(0, 80), corpo = String(d.corpo || '').slice(0, 240);
            try { if (global.Notification?.permission === 'granted') new global.Notification(titulo, { body: corpo }); } catch (_) { /* sem avisos */ }
        }
    }

    // ---------- Links de fora pedidos pelo BRLS (WhatsApp, sala do Jitsi, Drive…) ----------
    // A pessoa tocou no botão. Só https. WhatsApp e Jitsi abrem no app deles (fora do Tor, com a internet normal);
    // qualquer outro link é copiado, para a pessoa abrir onde quiser (no Tor Browser, por exemplo).
    const LINKS_APP = /^(wa\.me|api\.whatsapp\.com|meet\.jit\.si)$/;
    function abrirLink(d) {
        let u;
        try { u = new URL(String(d.url || '')); } catch (_) { return; }
        if (u.protocol !== 'https:' || u.href.length > 400) return;
        const N = global.RdeskNative;
        if (NATIVO() && LINKS_APP.test(u.hostname) && typeof N?.openLink === 'function') { N.openLink(u.href); return; }
        if (!NATIVO()) { global.open(u.href, '_blank', 'noopener,noreferrer'); return; }
        navigator.clipboard?.writeText(u.href).then(() => avisar('Link copiado: cole no navegador.'), () => {});
    }

    // ---------- GPS (só no APK): o BRLS pede para abrir um ponto no Waze/Google Maps/GPS ----------
    // Só números conferidos; a pessoa tocou no botão. O app de GPS usa a internet normal (fora do Tor).
    function abrirGps(d) {
        const lat = Number(d.lat), lon = Number(d.lon);
        if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return;
        const qual = ['waze', 'google', 'geo'].includes(d.app) ? d.app : 'geo';
        const N = global.RdeskNative;
        if (N && typeof N.openGeo === 'function') { N.openGeo(lat, lon, qual); return; }
        const c = lat.toFixed(5) + ',' + lon.toFixed(5);
        navigator.clipboard?.writeText(c).then(() => avisar('Coordenada copiada: cole no seu app de GPS.'), () => {});
    }

    // ---------- rede do app (só no APK: a janela do app não tem internet) ----------
    // Passa pelo fetch daqui, que no APK é a ponte nativa (Tor). Só GET/POST, com limites de tamanho e tempo.
    async function rede(d) {
        try {
            const url = new URL(String(d.url || ''));
            if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error('endereço inválido');
            if (url.origin === global.location.origin) throw new Error('endereço inválido');
            const method = String(d.method || 'GET').toUpperCase();
            if (method !== 'GET' && method !== 'POST') throw new Error('pedido não suportado');
            const corpo = d.corpo == null ? undefined : String(d.corpo);
            if (corpo && corpo.length > 512 * 1024) throw new Error('pedido grande demais');
            const headers = {};
            for (const k of ['content-type', 'accept']) if (d.headers && typeof d.headers[k] === 'string') headers[k] = d.headers[k].slice(0, 100);
            const ctl = new AbortController();
            const t = setTimeout(() => ctl.abort(), 60000);
            try {
                const r = await fetch(url.href, { method, headers, body: method === 'POST' ? corpo : undefined, signal: ctl.signal });
                const tipo = r.headers.get('content-type') || '';
                if (/^image\//i.test(tipo)) { // mapa do BRLS: a mensagem só leva texto, então a imagem vai em base64
                    const bytes = new Uint8Array(await r.arrayBuffer());
                    if (bytes.length > 2 * 1024 * 1024) throw new Error('resposta grande demais');
                    let bin = '';
                    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
                    return { status: r.status, conteudo: tipo, corpo: btoa(bin), b64: true };
                }
                const texto = await r.text();
                if (texto.length > 4 * 1024 * 1024) throw new Error('resposta grande demais');
                return { status: r.status, conteudo: tipo, corpo: texto };
            } finally { clearTimeout(t); }
        } catch (e) {
            return { erro: String((e && e.message) || e || 'falha na rede').slice(0, 200) };
        }
    }

    // ---------- pedidos do app ----------
    function erro(code, message) {
        const e = new Error(message);
        e.code = code;
        return e;
    }

    async function tratar(app, d) {
        const w = W();
        const eu = (w.address || '').toLowerCase();
        const p = Array.isArray(d.params) ? d.params : [];
        switch (d.method) {
            case 'eth_accounts':
            case 'eth_requestAccounts':
                return [w.address];
            case 'eth_chainId':
                return '0x' + app.chainId.toString(16);
            case 'wallet_switchEthereumChain':
                if (Number(p[0]?.chainId) !== app.chainId) throw erro(4902, 'A Caixa Forte abre este app só na rede Polygon.');
                return null;
            case 'eth_sendTransaction': {
                const tx = p[0] || {};
                if (String(tx.from || '').toLowerCase() !== eu) throw erro(4100, 'O pedido veio para outra carteira.');
                if (!E().utils.isAddress(tx.to || '')) throw erro(4001, 'Pedido sem destino.');
                const valor = E().BigNumber.from(tx.value || 0);
                const gas = tx.gas ? E().BigNumber.from(tx.gas) : null;
                const signer = await w.getSigner(app.chainId);
                const precoGas = await signer.provider.getGasPrice().catch(() => null);
                return confirmarEFazer(app, {
                    titulo: 'Confirmar no app',
                    pedido: d.descricao || 'Operação no contrato',
                    contrato: tx.to,
                    linhas: [
                        valor.gt(0) ? ['Sai da sua carteira', `${fmtPol(valor)} POL`] : null,
                        gas && precoGas ? ['Taxa da rede (no máximo)', `${fmtPol(gas.mul(precoGas))} POL`] : null,
                    ],
                    botao: 'Deslize para enviar',
                    chave: ['app', app.id, tx.to, tx.data || '0x', valor.toString()],
                    enviando: 'Enviando para a rede… não feche o app',
                    pronto: 'Enviado',
                }, async () => {
                    const enviado = await signer.sendTransaction({ to: tx.to, data: tx.data || '0x', value: valor, ...(gas ? { gasLimit: gas } : {}) });
                    return enviado.hash;
                });
            }
            case 'eth_signTypedData_v4': {
                if (String(p[0] || '').toLowerCase() !== eu) throw erro(4100, 'O pedido veio para outra carteira.');
                const dados = typeof p[1] === 'string' ? JSON.parse(p[1]) : p[1];
                const tipos = { ...dados.types };
                delete tipos.EIP712Domain;
                if (Number(dados.domain?.chainId) !== app.chainId) throw erro(4001, 'Assinatura para outra rede: recusada.');
                const signer = await w.getSigner(app.chainId);
                return confirmarEFazer(app, {
                    titulo: 'Assinar (não gasta nada agora)',
                    pedido: d.descricao || 'Autorização assinada',
                    contrato: dados.domain?.verifyingContract,
                    linhas: [['O que é', dados.primaryType === 'Permit' ? 'Autorização de uso de moeda (valor exato)' : 'Ação que outra pessoa vai enviar por você']],
                    botao: 'Deslize para assinar',
                    chave: ['assinar', app.id, JSON.stringify(dados.message)],
                    enviando: 'Assinando…',
                    pronto: 'Assinado',
                }, () => signer._signTypedData(dados.domain, tipos, dados.message));
            }
            case 'personal_sign': {
                const signer = await w.getSigner(app.chainId);
                return confirmarEFazer(app, { titulo: 'Assinar mensagem', pedido: d.descricao || 'Assinatura de texto', linhas: [], botao: 'Deslize para assinar', enviando: 'Assinando…', pronto: 'Assinado' },
                    () => signer.signMessage(E().utils.arrayify(p[0])));
            }
            case 'brls_chavePublica':
            case 'brls_segredo': {
                if (!app.conversa) throw erro(4200, 'Não permitido para este app.');
                const signer = await w.getSigner(app.chainId);
                if (!signer.privateKey) throw erro(4200, 'A conversa cifrada precisa de uma carteira com chave guardada na Caixa Forte.');
                const chave = new (E().utils.SigningKey)(signer.privateKey);
                if (d.method === 'brls_chavePublica') return '0x' + chave.publicKey.slice(4);
                const pub = String(p[0] || '');
                if (!/^0x[0-9a-fA-F]{128}$/.test(pub)) throw erro(4001, 'Chave inválida.');
                return chave.computeSharedSecret('0x04' + pub.slice(2)); // só o X (32 bytes)
            }
            default:
                throw erro(4200, `O app pediu algo que a Caixa Forte não faz (${String(d.method).slice(0, 40)}).`);
        }
    }

    // ---------- confirmação: deslizar, nunca um clique ----------
    // Abre a folha (uma por vez), mostra o que o app pede e só segue se a pessoa deslizar até o fim.
    // Depois disso a folha fica travada em "Enviando…" até a rede responder, para ninguém mandar duas vezes.
    // Pedido igual a um que saiu há pouco (mesmo contrato, dados e valor): aviso grande antes.
    async function confirmar(app, o) {
        const nomeContrato = o.contrato ? (aberto?.contratos?.[String(o.contrato).toLowerCase()] || 'Contrato') : '';
        const corpo = `
            <p class="app-confirm-de">${app.icone} <strong>${esc(app.nome)}</strong> pede:</p>
            <p class="app-confirm-pedido">${esc(o.pedido)}</p>
            <div class="receipt-summary-box">
                ${o.contrato ? `<div class="rcp-line"><span>Onde</span><strong>${esc(nomeContrato)}<br><small>${esc(o.contrato)}</small></strong></div>` : ''}
                ${(o.linhas || []).filter(Boolean).map(([a, b]) => `<div class="rcp-line"><span>${esc(a)}</span><strong>${esc(b)}</strong></div>`).join('')}
                <div class="rcp-line"><span>Carteira</span><strong>${esc(curto(W().address))}</strong></div>
            </div>`;
        return global.RdeskSlide.pedir({ titulo: o.titulo, corpo, chave: o.chave, rotulo: o.botao, classe: 'app-confirm' });
    }

    /** Confirma, faz a ação e mostra o resultado na própria folha. Recusou → erro 4001. */
    async function confirmarEFazer(app, o, acao) {
        const c = await confirmar(app, o);
        if (!c) throw erro(4001, 'Você recusou na Caixa Forte.');
        c.enviando(o.enviando || 'Enviando… não feche o app');
        try {
            const r = await acao();
            c.pronto(o.pronto || 'Feito');
            return r;
        } catch (e) {
            const msg = global.RdeskWallet?.friendlyTxError ? global.RdeskWallet.friendlyTxError(e, { native: 'POL' }) : String(e?.message || e);
            c.falhou(String(msg).replace(/<[^>]*>/g, '').slice(0, 200));
            throw e;
        }
    }

    function avisar(texto) {
        if (global.RdeskFeel?.toast) global.RdeskFeel.toast(texto);
        else alert(texto);
    }

    global.RdeskApps = { lista: () => APPS.slice(), abrir, fechar, estaAberto: () => !!aberto, redeOk: () => (aberto ? aberto.redeOk : 0), _tratar: tratar, _rede: rede, _gps: abrirGps, _avisos: avisosDoApp };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pintarCartao);
    else pintarCartao();
})(window);
