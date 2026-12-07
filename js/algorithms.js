/**
 * algorithms.js
 * ------------------------------------------------------------------
 * Bellman-Ford e detecção de ciclo negativo aplicados à arbitragem
 * de câmbio.
 *
 * Modelagem:
 *   - Cada moeda é um vértice (identificado pelo índice 0..n-1).
 *   - A cotação "1 unidade de i compra r unidades de j" vira a aresta
 *     i -> j com peso -ln(r).
 *   - Ao longo de um caminho as taxas se multiplicam; com o logaritmo,
 *     os pesos se somam.
 *   - Um ciclo cujo produto das taxas é > 1 (lucro) tem soma dos pesos
 *     < 0, ou seja, é um CICLO NEGATIVO.
 *
 * Todas as funções ficam no objeto global `Algorithms`.
 * ------------------------------------------------------------------
 */
const Algorithms = (function () {
  'use strict';

  /**
   * Tolerância para comparações em ponto flutuante.
   * Sem ela, erros de arredondamento de -ln(r) poderiam criar
   * "ciclos negativos" falsos de peso -0.0000000000001.
   */
  const EPSILON = 1e-10;

  /**
   * Converte a matriz de cotações em uma lista de arestas.
   *
   * @param {Array<Array<number|null>>} rates rates[i][j] = quantas unidades
   *        da moeda j se compram com 1 unidade da moeda i
   *        (null, 0 ou vazio = não há cotação).
   * @returns {Array<{from:number, to:number, rate:number, weight:number}>}
   */
  function ratesToEdges(rates) {
    const edges = [];
    for (let i = 0; i < rates.length; i++) {
      for (let j = 0; j < rates.length; j++) {
        const r = rates[i][j];
        if (i !== j && typeof r === 'number' && r > 0) {
          edges.push({ from: i, to: j, rate: r, weight: -Math.log(r) });
        }
      }
    }
    return edges;
  }

  /**
   * Bellman-Ford iterativo.
   *
   * Executa até n passadas sobre todas as arestas:
   *   - As passadas 1..n-1 calculam os caminhos mínimos (um caminho simples
   *     tem no máximo n-1 arestas).
   *   - Se a passada n ainda conseguir relaxar alguma aresta, existe um
   *     ciclo negativo.
   *   - Se uma passada não muda nada, o algoritmo para antes (parada
   *     antecipada): as distâncias já são definitivas.
   *
   * @param {number} n Número de vértices.
   * @param {Array} edges Lista de arestas {from, to, weight}.
   * @param {number|null} source Vértice de origem. Se for null, usa uma
   *        "origem virtual" ligada a todos os vértices com peso 0, que é o
   *        mesmo que começar com dist = 0 em todos. Assim encontramos
   *        ciclos negativos em qualquer parte do grafo.
   * @returns {{dist:number[], pred:number[], trace:Array,
   *            hasNegativeCycle:boolean, lastRelaxed:number}}
   */
  function bellmanFord(n, edges, source) {
    const virtualSource = source === null || source === undefined;
    const dist = new Array(n).fill(virtualSource ? 0 : Infinity);
    const pred = new Array(n).fill(-1);
    if (!virtualSource) dist[source] = 0;

    const trace = []; // registro de cada passada (para a explicação passo a passo)
    let lastRelaxed = -1;

    for (let pass = 1; pass <= n; pass++) {
      lastRelaxed = -1;
      const relaxations = [];

      for (const e of edges) {
        if (dist[e.from] === Infinity) continue;
        const candidate = dist[e.from] + e.weight;

        // Relaxamento: achamos um caminho melhor até e.to passando por e.from?
        if (candidate < dist[e.to] - EPSILON) {
          relaxations.push({ from: e.from, to: e.to, before: dist[e.to], after: candidate });
          dist[e.to] = candidate;
          pred[e.to] = e.from;
          lastRelaxed = e.to;
        }
      }

      trace.push({
        pass: pass,
        isCheckPass: pass === n,
        relaxations: relaxations,
        dist: dist.slice()
      });

      if (lastRelaxed === -1) break; // nada mudou: parada antecipada
    }

    // Se a passada n relaxou alguma aresta, lastRelaxed !== -1.
    return {
      dist: dist,
      pred: pred,
      trace: trace,
      hasNegativeCycle: lastRelaxed !== -1,
      lastRelaxed: lastRelaxed
    };
  }

  /**
   * Recupera o ciclo negativo a partir do vetor de predecessores.
   *
   * O vértice relaxado na passada n pode não estar no ciclo, mas pode ser
   * alcançado a partir dele. Voltando n vezes pelos predecessores com
   * certeza caímos dentro do ciclo. Daí basta seguir os predecessores até
   * voltar ao mesmo vértice.
   *
   * @returns {number[]|null} Ciclo na ordem das trocas, fechado:
   *          [v0, v1, ..., vk, v0]. null se não for possível recuperar.
   */
  function extractCycle(pred, start, n) {
    let v = start;
    for (let i = 0; i < n; i++) {
      v = pred[v];
      if (v === -1) return null;
    }

    const cycle = [v];
    let u = pred[v];
    while (u !== v) {
      if (u === -1 || cycle.length > n) return null;
      cycle.push(u);
      u = pred[u];
    }
    cycle.push(v);

    // Os predecessores dão o ciclo de trás para frente.
    return cycle.reverse();
  }

  /**
   * Procura um ciclo negativo em qualquer parte do grafo.
   *
   * @returns {{cycle:number[]|null, trace:Array}}
   */
  function findNegativeCycle(n, edges) {
    const result = bellmanFord(n, edges, null);
    if (!result.hasNegativeCycle) {
      return { cycle: null, trace: result.trace };
    }
    return {
      cycle: extractCycle(result.pred, result.lastRelaxed, n),
      trace: result.trace
    };
  }

  /**
   * Gira um ciclo fechado para que ele comece em `vertex`, se possível.
   * Ex.: rotateCycle([1, 2, 0, 1], 0) -> [0, 1, 2, 0]
   */
  function rotateCycle(cycle, vertex) {
    const open = cycle.slice(0, -1);
    const idx = open.indexOf(vertex);
    if (idx <= 0) return cycle.slice();
    const rotated = open.slice(idx).concat(open.slice(0, idx));
    rotated.push(rotated[0]);
    return rotated;
  }

  /**
   * Função principal do projeto: procura uma oportunidade de arbitragem.
   *
   * @param {Array<Array<number|null>>} rates Matriz de cotações.
   * @param {number} [preferredStart] Moeda pela qual o ciclo deve começar
   *        (se ela fizer parte do ciclo).
   * @returns {{found:boolean, cycle:number[]|null, steps:Array,
   *            product:number, profitPercent:number, edges:Array, trace:Array}}
   */
  function findArbitrage(rates, preferredStart) {
    const n = rates.length;
    const edges = ratesToEdges(rates);
    const { cycle, trace } = findNegativeCycle(n, edges);

    if (!cycle) {
      return { found: false, cycle: null, steps: [], product: 1, profitPercent: 0, edges, trace };
    }

    const ordered = preferredStart === undefined ? cycle : rotateCycle(cycle, preferredStart);
    const steps = [];
    let product = 1;
    for (let k = 0; k < ordered.length - 1; k++) {
      const from = ordered[k];
      const to = ordered[k + 1];
      const rate = rates[from][to];
      product *= rate;
      steps.push({ from, to, rate });
    }

    return {
      found: true,
      cycle: ordered,
      steps: steps,
      product: product,
      profitPercent: (product - 1) * 100,
      edges: edges,
      trace: trace
    };
  }

  /**
   * Simula as trocas ao longo de um ciclo, partindo de `amount` unidades
   * da primeira moeda.
   *
   * @returns {number[]} Saldo após cada troca (o índice 0 é o valor inicial).
   */
  function simulateCycle(rates, cycle, amount) {
    const balances = [amount];
    for (let k = 0; k < cycle.length - 1; k++) {
      balances.push(balances[k] * rates[cycle[k]][cycle[k + 1]]);
    }
    return balances;
  }

  /**
   * Melhor rota de conversão de `source` para `target`: a sequência de trocas
   * que entrega MAIS unidades da moeda de destino.
   *
   * Maximizar o produto das taxas = minimizar a soma de -ln(taxa), ou seja,
   * é um problema de caminho mínimo com origem única, que é o uso clássico
   * do Bellman-Ford.
   *
   * Se existir um ciclo negativo alcançável a partir da origem, a "melhor
   * rota" não está definida: daria para passar pelo ciclo quantas vezes
   * quisesse e aumentar o valor sem limite.
   *
   * @returns {{ok:boolean, reason?:string, path?:number[], rate?:number,
   *            directRate?:number|null, cycle?:number[]|null, trace:Array}}
   */
  function bestConversion(rates, source, target) {
    const n = rates.length;
    const edges = ratesToEdges(rates);
    const bf = bellmanFord(n, edges, source);

    if (bf.hasNegativeCycle) {
      return {
        ok: false,
        reason: 'negative-cycle',
        cycle: extractCycle(bf.pred, bf.lastRelaxed, n),
        edges: edges,
        trace: bf.trace
      };
    }

    if (bf.dist[target] === Infinity) {
      return { ok: false, reason: 'unreachable', edges: edges, trace: bf.trace };
    }

    // Reconstrói o caminho seguindo os predecessores a partir do destino.
    const path = [];
    for (let v = target; v !== -1 && path.length <= n; v = bf.pred[v]) {
      path.push(v);
      if (v === source) break;
    }
    path.reverse();

    let rate = 1;
    for (let k = 0; k < path.length - 1; k++) rate *= rates[path[k]][path[k + 1]];

    const direct = rates[source][target];
    return {
      ok: true,
      path: path,
      rate: rate,
      directRate: typeof direct === 'number' && direct > 0 ? direct : null,
      edges: edges,
      trace: bf.trace
    };
  }

  return {
    EPSILON,
    ratesToEdges,
    bellmanFord,
    extractCycle,
    findNegativeCycle,
    rotateCycle,
    findArbitrage,
    simulateCycle,
    bestConversion
  };
})();

// Permite usar o mesmo arquivo no Node.js (ex.: node js/tests.js).
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Algorithms;
}
