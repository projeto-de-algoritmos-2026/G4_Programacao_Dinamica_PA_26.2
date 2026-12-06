/**
 * data.js — cenários de exemplo.
 *
 * ATENÇÃO: todas as cotações são FICTÍCIAS e servem apenas para fins didáticos.
 *
 * rates[i][j] = quantas unidades da moeda j se compram com 1 unidade da moeda i.
 * null = não existe cotação direta entre as duas moedas.
 */
const Scenarios = (function () {
  'use strict';

  /** Arredonda para 6 algarismos significativos, como uma cotação publicada. */
  function round(x) {
    return Number(x.toPrecision(6));
  }

  /**
   * Gera um mercado "justo": cada taxa é o valor relativo entre as moedas
   * menos um spread (a margem da casa de câmbio). Nesse mercado, qualquer
   * sequência de trocas que volta à origem dá prejuízo.
   *
   * @param {number[]} valueInUSD Quanto vale 1 unidade de cada moeda, em dólares.
   * @param {number} spread Margem cobrada em cada troca (0.004 = 0,4%).
   */
  function buildMarket(valueInUSD, spread) {
    return valueInUSD.map((vi, i) =>
      valueInUSD.map((vj, j) => (i === j ? null : round((vi / vj) * (1 - spread))))
    );
  }

  const MAIN_CURRENCIES = ['BRL', 'USD', 'EUR', 'GBP', 'JPY'];
  const MAIN_VALUES = [0.18, 1, 1.08, 1.27, 0.0066]; // valor em USD (fictício)
  const SPREAD = 0.004;

  // Cenário 1: mercado equilibrado.
  const balanced = buildMarket(MAIN_VALUES, SPREAD);

  // Cenário 2: a cotação cruzada EUR/JPY está 2% fora do valor justo nos dois
  // sentidos. Trocar EUR -> JPY -> EUR não dá lucro, mas uma triangulação dá.
  const distorted = buildMarket(MAIN_VALUES, SPREAD);
  distorted[2][4] = round(distorted[2][4] * 1.02); // EUR -> JPY mais caro
  distorted[4][2] = round(distorted[4][2] / 1.02); // JPY -> EUR mais barato

  return [
    {
      id: 'classico',
      name: 'Exemplo de livro (3 moedas)',
      description:
        'Exemplo pequeno para acompanhar à mão. Repare no ciclo USD → EUR → GBP → USD: ' +
        '0,9 × 0,8 × 1,4 = 1,008, ou seja, 0,8% de lucro por volta.',
      currencies: ['USD', 'EUR', 'GBP'],
      rates: [
        [null, 0.9, 0.7],
        [1.1, null, 0.8],
        [1.4, 1.24, null]
      ]
    },
    {
      id: 'equilibrado',
      name: 'Mercado equilibrado (5 moedas)',
      description:
        'Cotações coerentes entre si, com 0,4% de spread em cada troca. ' +
        'Qualquer sequência de trocas que volte à moeda inicial dá prejuízo: não há arbitragem.',
      currencies: MAIN_CURRENCIES.slice(),
      rates: balanced
    },
    {
      id: 'distorcido',
      name: 'Cotação cruzada distorcida (5 moedas)',
      description:
        'Igual ao mercado equilibrado, mas a cotação EUR/JPY está 2% fora do valor justo. ' +
        'Trocar EUR por JPY e voltar não compensa, mas uma triangulação com uma terceira moeda dá lucro.',
      currencies: MAIN_CURRENCIES.slice(),
      rates: distorted
    },
    {
      id: 'incompleto',
      name: 'Cotações incompletas (4 moedas)',
      description:
        'Nem todo par de moedas tem cotação direta (células vazias). ' +
        'O algoritmo trabalha só com as arestas que existem.',
      currencies: ['BRL', 'USD', 'EUR', 'ARS'],
      rates: [
        [null, 0.18, null, null],
        [5.5, null, 0.92, 1000],
        [null, 1.08, null, null],
        [0.0058, null, null, null]
      ]
    }
  ];
})();
