/**
 * tests.js — testes automáticos de algorithms.js
 *
 * Rodar no navegador: abra tests.html.
 * Rodar no terminal:  node js/tests.js
 */
(function () {
  'use strict';

  const isNode = typeof module !== 'undefined' && typeof require === 'function';
  const A = isNode ? require('./algorithms.js') : Algorithms;

  const results = [];

  function test(name, fn) {
    try {
      fn();
      results.push({ name, ok: true });
    } catch (err) {
      results.push({ name, ok: false, message: err.message });
    }
  }

  function assert(condition, message) {
    if (!condition) throw new Error(message || 'asserção falhou');
  }

  function assertClose(actual, expected, tol, message) {
    if (Math.abs(actual - expected) > (tol || 1e-9)) {
      throw new Error((message || 'valores diferentes') + `: esperado ${expected}, obtido ${actual}`);
    }
  }

  /** Verifica se o ciclo é fechado, usa arestas existentes e tem peso total negativo. */
  function assertValidNegativeCycle(cycle, edges) {
    assert(cycle && cycle.length >= 3, 'ciclo deve ter pelo menos 2 arestas');
    assert(cycle[0] === cycle[cycle.length - 1], 'ciclo deve ser fechado');
    let total = 0;
    for (let k = 0; k < cycle.length - 1; k++) {
      const e = edges.find(x => x.from === cycle[k] && x.to === cycle[k + 1]);
      assert(e, `aresta ${cycle[k]} -> ${cycle[k + 1]} não existe`);
      total += e.weight;
    }
    assert(total < 0, `peso do ciclo deveria ser negativo, mas é ${total}`);
  }

  // ---------------------------------------------------------------
  // Bellman-Ford genérico (pesos quaisquer)
  // ---------------------------------------------------------------

  test('Bellman-Ford calcula distâncias com pesos negativos (sem ciclo)', () => {
    // 0 -> 1 (4), 0 -> 2 (5), 1 -> 3 (-2)... grafo clássico pequeno
    const edges = [
      { from: 0, to: 1, weight: 4 },
      { from: 0, to: 2, weight: 5 },
      { from: 2, to: 1, weight: -3 },
      { from: 1, to: 3, weight: 2 },
      { from: 2, to: 3, weight: 4 }
    ];
    const r = A.bellmanFord(4, edges, 0);
    assert(!r.hasNegativeCycle, 'não deveria haver ciclo negativo');
    assert(JSON.stringify(r.dist) === JSON.stringify([0, 2, 5, 4]), 'distâncias: ' + r.dist);
    assert(r.pred[1] === 2 && r.pred[3] === 1, 'predecessores errados');
  });

  test('Vértice inalcançável fica com distância infinita', () => {
    const edges = [{ from: 0, to: 1, weight: 1 }];
    const r = A.bellmanFord(3, edges, 0);
    assert(r.dist[2] === Infinity, 'vértice 2 deveria ser inalcançável');
  });

  test('Parada antecipada quando nada muda', () => {
    const edges = [{ from: 0, to: 1, weight: 1 }, { from: 1, to: 2, weight: 1 }];
    const r = A.bellmanFord(5, edges, 0);
    assert(r.trace.length < 5, 'deveria parar antes da passada 5');
  });

  test('Detecta e extrai ciclo negativo genérico', () => {
    const edges = [
      { from: 0, to: 1, weight: 1 },
      { from: 1, to: 2, weight: -1 },
      { from: 2, to: 3, weight: -1 },
      { from: 3, to: 1, weight: -1 }, // ciclo 1 -> 2 -> 3 -> 1 com peso -3
      { from: 3, to: 4, weight: 2 }
    ];
    const r = A.findNegativeCycle(5, edges);
    assertValidNegativeCycle(r.cycle, edges);
    assert(!r.cycle.includes(0) && !r.cycle.includes(4), 'ciclo não deveria conter 0 nem 4');
  });

  // ---------------------------------------------------------------
  // Arbitragem de câmbio
  // ---------------------------------------------------------------

  test('Arbitragem clássica com 3 moedas (USD → EUR → GBP → USD)', () => {
    // 0 = USD, 1 = EUR, 2 = GBP
    const rates = [
      [null, 0.9, 0.7],
      [1.1, null, 0.8],
      [1.4, 1.24, null]
    ];
    const r = A.findArbitrage(rates, 0);
    assert(r.found, 'deveria encontrar arbitragem');
    assert(JSON.stringify(r.cycle) === '[0,1,2,0]', 'ciclo: ' + r.cycle);
    assertClose(r.product, 0.9 * 0.8 * 1.4, 1e-12, 'produto das taxas');
    assertClose(r.profitPercent, 0.8, 1e-9, 'lucro percentual');
    assertValidNegativeCycle(r.cycle, r.edges);
  });

  test('Mercado consistente (taxas exatamente recíprocas) não tem arbitragem', () => {
    const value = [1, 0.92, 0.79, 151.3, 5.4]; // unidades por dólar (fictício)
    const rates = value.map((vi, i) => value.map((vj, j) => (i === j ? null : vj / vi)));
    const r = A.findArbitrage(rates);
    assert(!r.found, 'erros de arredondamento não podem gerar arbitragem falsa');
  });

  test('Mercado com spread não tem arbitragem', () => {
    const value = [1, 0.92, 0.79, 151.3, 5.4];
    const rates = value.map((vi, i) => value.map((vj, j) => (i === j ? null : (vj / vi) * 0.995)));
    assert(!A.findArbitrage(rates).found, 'não deveria haver arbitragem');
  });

  test('Moeda sem nenhuma cotação não quebra o algoritmo', () => {
    const rates = [
      [null, 0.9, null, null],
      [1.2, null, null, null], // 0.9 × 1.2 = 1.08 -> arbitragem entre 0 e 1
      [null, null, null, null],
      [null, null, null, null]
    ];
    const r = A.findArbitrage(rates, 0);
    assert(r.found, 'deveria encontrar arbitragem');
    assert(JSON.stringify(r.cycle) === '[0,1,0]', 'ciclo: ' + r.cycle);
  });

  test('rotateCycle começa o ciclo na moeda pedida', () => {
    assert(JSON.stringify(A.rotateCycle([1, 2, 0, 1], 0)) === '[0,1,2,0]');
    assert(JSON.stringify(A.rotateCycle([1, 2, 0, 1], 7)) === '[1,2,0,1]', 'moeda fora do ciclo');
  });

  test('simulateCycle multiplica o saldo a cada troca', () => {
    const rates = [
      [null, 0.9, 0.7],
      [1.1, null, 0.8],
      [1.4, 1.24, null]
    ];
    const b = A.simulateCycle(rates, [0, 1, 2, 0], 1000);
    assertClose(b[1], 900);
    assertClose(b[2], 720);
    assertClose(b[3], 1008);
  });

  // ---------------------------------------------------------------
  // Melhor rota de conversão (Bellman-Ford com origem única)
  // ---------------------------------------------------------------

  // 0 = USD, 1 = EUR, 2 = GBP (sem arbitragem)
  const routeRates = [
    [null, 0.9, 0.8],
    [1.0, null, 0.85],
    [1.2, 1.15, null]
  ];

  test('Melhor rota encontra caminho indireto melhor que o direto', () => {
    const r = A.bestConversion(routeRates, 0, 1);
    assert(r.ok, 'deveria encontrar rota');
    assert(JSON.stringify(r.path) === '[0,2,1]', 'rota: ' + r.path);
    assertClose(r.rate, 0.8 * 1.15, 1e-12, 'taxa efetiva');
    assertClose(r.directRate, 0.9, 1e-12, 'taxa direta');
  });

  test('Melhor rota usa a cotação direta quando ela é a melhor', () => {
    const r = A.bestConversion(routeRates, 2, 0);
    assert(r.ok && JSON.stringify(r.path) === '[2,0]', 'rota: ' + r.path);
  });

  test('Melhor rota informa destino inalcançável', () => {
    const rates = [
      [null, 2, null],
      [0.4, null, null],
      [null, null, null]
    ];
    const r = A.bestConversion(rates, 0, 2);
    assert(!r.ok && r.reason === 'unreachable', 'deveria ser inalcançável');
  });

  test('Melhor rota não é definida com ciclo negativo alcançável', () => {
    const rates = [
      [null, 0.9, 0.7],
      [1.1, null, 0.8],
      [1.4, 1.24, null]
    ];
    const r = A.bestConversion(rates, 0, 2);
    assert(!r.ok && r.reason === 'negative-cycle', 'deveria detectar o ciclo');
    assertValidNegativeCycle(r.cycle, r.edges);
  });

  // ---------------------------------------------------------------
  // Saída
  // ---------------------------------------------------------------

  const passed = results.filter(r => r.ok).length;

  if (isNode) {
    results.forEach(r => console.log(`${r.ok ? '✔' : '✘'} ${r.name}${r.ok ? '' : ' — ' + r.message}`));
    console.log(`\n${passed}/${results.length} testes passaram`);
    if (passed !== results.length) process.exitCode = 1;
  } else {
    const out = document.getElementById('test-results');
    out.innerHTML =
      `<p class="summary ${passed === results.length ? 'ok' : 'fail'}">${passed}/${results.length} testes passaram</p>` +
      '<ul>' +
      results
        .map(r => `<li class="${r.ok ? 'ok' : 'fail'}">${r.ok ? '✔' : '✘'} ${r.name}${r.ok ? '' : ` — <code>${r.message}</code>`}</li>`)
        .join('') +
      '</ul>';
  }
})();
