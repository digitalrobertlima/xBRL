// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {xBRL} from "../src/xBRL.sol";
import {ReservaBRL} from "../src/ReservaBRL.sol";
import {CofreCripto} from "../src/CofreCripto.sol";
import {MockBRL, Base} from "./xBRLProtocol.t.sol";

/// @notice Simula a troca de versão do protocolo (ver MIGRACAO.md): publica a versão 1, cria saldos, publica a
/// versão 2 (com um lastro novo) e confere que a pessoa passa de uma para a outra perdendo só as taxas.
contract MigracaoTest is Base {
    // Versão 1 (a que o setUp da Base montou)
    xBRL internal token1;
    ReservaBRL internal reserva1;
    CofreCripto internal cofre1;

    // Versão 2
    xBRL internal token2;
    ReservaBRL internal reserva2;
    MockBRL internal brx; // lastro novo, só existe na versão 2

    function setUp() public override {
        super.setUp();
        token1 = token;
        reserva1 = reserva;
        cofre1 = cofre;
        // Versão 2: token e Reserva novos, lastros BRZ (antigo) e BRX (novo)
        brx = new MockBRL("BRX", "BRX", 18);
        token = new xBRL(address(this));
        cofre = _novoCofre(1_000_000e18);
        address[] memory lastros = new address[](2);
        lastros[0] = address(brz);
        lastros[1] = address(brx);
        reserva = new ReservaBRL(address(token), TREASURY, address(cofre), lastros, dono, 0);
        token.inicializar(address(reserva), address(cofre));
        token2 = token;
        reserva2 = reserva;
    }

    // -- ajudantes --------------------------------------------------------

    function _emitirV1(address quem, uint256 valor18) internal returns (uint256 liquido) {
        brz.mint(quem, valor18);
        vm.startPrank(quem);
        brz.approve(address(reserva1), valor18);
        liquido = reserva1.emitir(address(brz), valor18, 0);
        vm.stopPrank();
    }

    /// @dev O mesmo caminho do botão da carteira: resgata na antiga, aprova a nova, emite na nova.
    function _migrar(address quem) internal returns (uint256 recebido, uint256 novoSaldo) {
        uint256 v = token1.balanceOf(quem);
        uint256 antes = brz.balanceOf(quem);
        vm.startPrank(quem);
        token1.approve(address(reserva1), v);
        (uint256 pago,) = _cotar(v);
        reserva1.resgatar(address(brz), v, pago);
        recebido = brz.balanceOf(quem) - antes;
        brz.approve(address(reserva2), recebido);
        reserva2.emitir(address(brz), recebido, (recebido * 9950) / 10_000);
        vm.stopPrank();
        novoSaldo = token2.balanceOf(quem);
    }

    function _cotar(uint256 v) internal view returns (uint256 pago, uint256 x) {
        (pago, x,) = reserva1.cotarResgate(address(brz), v);
    }

    /// @dev Simula o roubo de todo o BRZ da Reserva antiga (o pior caso de uma falha).
    function _drenarBrz(address para) internal {
        uint256 tudo = brz.balanceOf(address(reserva1));
        vm.prank(address(reserva1));
        brz.transfer(para, tudo);
    }

    /// @dev Cria oferta já lastreada na versão 1 sem passar pelo teto diário de emissão (só para testes grandes).
    function _semear(address quem, uint256 valor) internal {
        brz.mint(address(reserva1), valor);
        vm.prank(address(reserva1));
        token1.mint(quem, valor);
    }

    function _coberta(ReservaBRL r, xBRL t, CofreCripto c) internal view {
        assertGe(r.lastroTotal() + c.dividaTotalGlobal() + c.dividaRuim(), t.totalSupply(), "xBRL sem lastro");
    }

    // -- testes -----------------------------------------------------------

    function test_todosMigramPerdendoSoAsTaxas() public {
        uint256 la = _emitirV1(alice, 1_000e18);
        uint256 lb = _emitirV1(bob, 250e18);
        uint256 lc = _emitirV1(carol, 40e18);

        (, uint256 na) = _migrar(alice);
        (, uint256 nb) = _migrar(bob);
        (, uint256 nc) = _migrar(carol);

        // Duas taxas de 0,1% (resgate + emissão) e nada além disso (reserva pequena: sem spread)
        assertEq(na, ((la * 999) / 1000 * 999) / 1000 + 0, "alice");
        assertApproxEqAbs(na, (la * 998_001) / 1_000_000, 1e12, "alice taxa");
        assertApproxEqAbs(nb, (lb * 998_001) / 1_000_000, 1e12, "bob taxa");
        assertApproxEqAbs(nc, (lc * 998_001) / 1_000_000, 1e12, "carol taxa");

        // Nenhuma das pessoas ficou com saldo na versão 1
        assertEq(token1.balanceOf(alice) + token1.balanceOf(bob) + token1.balanceOf(carol), 0);
        // As duas versões continuam cobertas
        _coberta(reserva1, token1, cofre1);
        _coberta(reserva2, token2, cofre);
        // O que existe na versão 2 está todo lastreado em BRZ de verdade
        assertGe(reserva2.lastroTotal(), token2.totalSupply());
    }

    function test_versaoAntigaFechaPorCompletoQuandoTodosSaem() public {
        _emitirV1(alice, 500e18);
        _emitirV1(bob, 300e18);
        _migrar(alice);
        _migrar(bob);
        // Sobra na Reserva antiga só o suficiente para o que ainda existe (taxas do criador e do colchão)
        _coberta(reserva1, token1, cofre1);
        assertEq(token1.balanceOf(address(reserva1)), 0, "reserva nunca guarda token");
    }

    function test_pausarEmissaoNaoImpedeResgate() public {
        _emitirV1(alice, 100e18);
        vm.startPrank(dono);
        reserva1.definirEmissaoAtiva(address(brz), false);
        reserva1.definirEmissaoAtiva(address(brla), false);
        vm.stopPrank();

        // Ninguém emite mais na versão antiga...
        brz.mint(bob, 10e18);
        vm.startPrank(bob);
        brz.approve(address(reserva1), 10e18);
        vm.expectRevert();
        reserva1.emitir(address(brz), 10e18, 0);
        vm.stopPrank();

        // ...mas quem tem saldo sai normalmente para a versão nova.
        (, uint256 n) = _migrar(alice);
        assertGt(n, 99e18);
    }

    function test_donoNaoConsegueImpedirOResgate() public {
        _emitirV1(alice, 100e18);
        // O dono só pode pausar emissão; não há função para pausar resgate. Tentativas de outra pessoa falham.
        vm.prank(alice);
        vm.expectRevert();
        reserva1.definirEmissaoAtiva(address(brz), false);
        (, uint256 n) = _migrar(alice);
        assertGt(n, 0);
    }

    function test_lastroNovoSoExisteNaVersao2() public {
        uint256 v = _emitirV1(alice, 100e18);
        // Na versão 1 o lastro novo não existe
        brx.mint(bob, 10e18);
        vm.startPrank(bob);
        brx.approve(address(reserva1), 10e18);
        vm.expectRevert();
        reserva1.emitir(address(brx), 10e18, 0);
        // Na versão 2 existe
        brx.approve(address(reserva2), 10e18);
        uint256 got = reserva2.emitir(address(brx), 10e18, 0);
        vm.stopPrank();
        assertGt(got, 9.9e18);
        // E quem veio da versão 1 também consegue sair da versão 2 pelo lastro novo
        _migrar(alice);
        vm.startPrank(alice);
        token2.approve(address(reserva2), 5e18);
        (uint256 pagoBrx,,) = reserva2.cotarResgate(address(brx), 5e18);
        reserva2.resgatar(address(brx), 5e18, pagoBrx);
        vm.stopPrank();
        assertGt(brx.balanceOf(alice), 4.9e18);
        assertLe(brx.balanceOf(alice), v);
        _coberta(reserva2, token2, cofre);
    }

    function test_posicaoDoCofreAntigoContinuaPagavelEResgatavel() public {
        // Bob abre uma posição no cofre da versão 1 (garantia em WETH, dívida em BRLS antigo)
        weth.mint(bob, 10e18);
        vm.startPrank(bob);
        weth.approve(address(cofre1), 10e18);
        cofre1.depositar(0, 10e18);
        cofre1.emitir(0, 5_000e18);
        // A versão 2 sobe: nada disso impede quitar e retirar na versão 1
        token1.approve(address(cofre1), type(uint256).max);
        vm.stopPrank();
        // Para quitar, Bob precisa do token antigo: pega comprando na Reserva antiga (como qualquer pessoa)
        uint256 divida = cofre1.posicao(0, bob).divida;
        _emitirV1(bob, divida + 100e18);
        vm.startPrank(bob);
        cofre1.quitar(0, bob, divida);
        cofre1.retirar(0, 10e18);
        vm.stopPrank();
        assertEq(weth.balanceOf(bob), 10e18, "garantia voltou inteira");
        _coberta(reserva1, token1, cofre1);
    }

    function test_reservaDrenadaNaoGarantePerdaZero() public {
        // Documenta o limite do plano: se a falha tira o lastro, o resgate não tem de onde pagar.
        uint256 v = _emitirV1(alice, 1_000e18);
        address atacante = makeAddr("atacante");
        _drenarBrz(atacante);

        vm.startPrank(alice);
        token1.approve(address(reserva1), v);
        vm.expectRevert();
        reserva1.resgatar(address(brz), v, 0);
        vm.stopPrank();
    }

    function test_reservaDrenadaEmUmLastroAindaPagaPeloOutro() public {
        // Se só UM lastro some, quem tem o outro lastro disponível sai por ele (lista de lastros é por isso).
        uint256 v = _emitirV1(alice, 1_000e18);
        // Entra lastro em BRLA (6 casas) por outra pessoa, depois o BRZ é drenado
        brla.mint(bob, 2_000e6);
        vm.startPrank(bob);
        brla.approve(address(reserva1), 2_000e6);
        reserva1.emitir(address(brla), 2_000e6, 0);
        vm.stopPrank();
        _drenarBrz(makeAddr("atacante"));

        vm.startPrank(alice);
        token1.approve(address(reserva1), v);
        (uint256 pagoBrla,,) = reserva1.cotarResgate(address(brla), v);
        reserva1.resgatar(address(brla), v, pagoBrla);
        vm.stopPrank();
        assertGt(brla.balanceOf(alice), 0);
    }

    function test_massaNaFase2LevaDiasMasNaoPerdeNada() public {
        // Fase 2 (oferta >= 1 milhão): resgate de até 20% da oferta por 24 h. Uma migração em massa leva dias.
        _semear(bob, 600_000e18);
        _semear(carol, 600_000e18);
        uint256 baleia = 400_000e18;
        _semear(alice, baleia);
        assertEq(reserva1.fase(), 2);

        vm.startPrank(alice);
        token1.approve(address(reserva1), baleia);
        uint256 janela = reserva1.resgateDisponivelNaJanela();
        assertLt(janela, baleia, "a baleia nao sai de uma vez");
        reserva1.resgatar(address(brz), janela, 0); // sai o que a janela permite
        vm.expectRevert();
        reserva1.resgatar(address(brz), baleia - janela, 0); // o resto espera a janela seguinte
        vm.stopPrank();

        vm.warp(block.timestamp + 1 days + 1);
        uint256 resto = token1.balanceOf(alice);
        vm.startPrank(alice);
        reserva1.resgatar(address(brz), resto, 0);
        vm.stopPrank();
        assertEq(token1.balanceOf(alice), 0, "saiu tudo no dia seguinte");
    }
}
