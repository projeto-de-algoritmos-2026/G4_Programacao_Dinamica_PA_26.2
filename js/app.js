/**
 * app.js — liga a interface (index.html) ao algoritmo (algorithms.js).
 */
(function () {
  'use strict';

  const state = {
    currencies: [],
    rates: []
  };

  const els = {
    scenarioSelect: document.getElementById('scenario-select'),
    scenarioDescription: document.getElementById('scenario-description'),
    ratesTable: document.getElementById('rates-table'),
    startCurrency: document.getElementById('start-currency'),
    amount: document.getElementById('amount'),
    detectBtn: document.getElementById('detect-btn'),
<<<<<<< HEAD
    result: document.getElementById('result')
=======
    result: document.getElementById('result'),
    graph: document.getElementById('graph')
>>>>>>> 07b0f8e (feat: adiciona visualização do grafo de moedas em SVG)
  };

  // ---------------------------------------------------------------
  // Utilidades de formatação
  // ---------------------------------------------------------------

  function formatRate(x) {
    return Number(x.toPrecision(6)).toLocaleString('pt-BR', { maximumFractionDigits: 8 });
  }

  function formatMoney(x) {
    return x.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function formatPercent(x) {
    return x.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 }) + '%';
  }

  function chain(cycle) {
    return cycle
      .map(i => `<span class="chip">${state.currencies[i]}</span>`)
      .join('<span class="arrow">→</span>');
  }

  // ---------------------------------------------------------------
  // Cenários
  // ---------------------------------------------------------------

  function fillScenarioSelect() {
    els.scenarioSelect.innerHTML = Scenarios.map(
      (s, i) => `<option value="${i}">${s.name}</option>`
    ).join('');
  }

  function fillCurrencySelect(select) {
    select.innerHTML = state.currencies
      .map((c, i) => `<option value="${i}">${c}</option>`)
      .join('');
  }

  function loadScenario(index) {
    const scenario = Scenarios[index];
    state.currencies = scenario.currencies.slice();
    state.rates = scenario.rates.map(row => row.slice()); // cópia: a edição não altera o original
    els.scenarioDescription.textContent = scenario.description;
    renderRatesTable();
    fillCurrencySelect(els.startCurrency);
    clearResult();
  }

  // ---------------------------------------------------------------
  // Tabela de cotações (editável)
  // ---------------------------------------------------------------

  function renderRatesTable() {
    const c = state.currencies;
    let html = '<thead><tr><th class="corner">de ↓ &nbsp; para →</th>';
    html += c.map(name => `<th>${name}</th>`).join('');
    html += '</tr></thead><tbody>';

    for (let i = 0; i < c.length; i++) {
      html += `<tr><th>${c[i]}</th>`;
      for (let j = 0; j < c.length; j++) {
        if (i === j) {
          html += '<td class="diag">—</td>';
        } else {
          const r = state.rates[i][j];
          html +=
            `<td><input type="number" step="any" min="0" inputmode="decimal" ` +
            `data-i="${i}" data-j="${j}" value="${r === null ? '' : r}" ` +
            `title="1 ${c[i]} = ? ${c[j]}" aria-label="Quantos ${c[j]} compra 1 ${c[i]}"></td>`;
        }
      }
      html += '</tr>';
    }
    html += '</tbody>';
    els.ratesTable.innerHTML = html;
  }

  /** Atualiza o estado quando uma célula é editada. */
  function onRateInput(event) {
    const input = event.target;
    if (!input.matches('input[data-i]')) return;

    const i = Number(input.dataset.i);
    const j = Number(input.dataset.j);
    const text = input.value.trim();

    if (text === '') {
      state.rates[i][j] = null; // sem cotação
      input.classList.remove('invalid');
    } else {
      const value = Number(text);
      if (Number.isFinite(value) && value > 0) {
        state.rates[i][j] = value;
        input.classList.remove('invalid');
      } else {
        state.rates[i][j] = null;
        input.classList.add('invalid');
      }
    }

    clearResult(); // o resultado anterior não vale mais
  }

  // ---------------------------------------------------------------
  // Detecção de arbitragem
  // ---------------------------------------------------------------

  function clearResult() {
    els.result.innerHTML = '';
    els.result.className = 'result';
<<<<<<< HEAD
=======
    drawGraph(null);
  }

  /** Redesenha o grafo, destacando um caminho (ou nada, se highlight for null). */
  function drawGraph(highlight) {
    Graph.render(els.graph, state.currencies, state.rates, highlight);
>>>>>>> 07b0f8e (feat: adiciona visualização do grafo de moedas em SVG)
  }

  function detect() {
    const start = Number(els.startCurrency.value);
    const result = Algorithms.findArbitrage(state.rates, start);
    renderResult(result, start);
<<<<<<< HEAD
=======
    drawGraph(result.found ? { path: result.cycle, type: 'cycle' } : null);
>>>>>>> 07b0f8e (feat: adiciona visualização do grafo de moedas em SVG)
  }

  function renderResult(result, start) {
    if (!result.found) {
      els.result.className = 'result result-none';
      els.result.innerHTML =
        '<h3>Nenhuma oportunidade de arbitragem</h3>' +
        '<p>O Bellman-Ford não encontrou ciclo negativo. Qualquer sequência de trocas que volte ' +
        'à moeda de origem termina com o mesmo valor ou com menos do que começou.</p>';
      return;
    }

    const c = state.currencies;
    const cycle = result.cycle;
    const amount = Math.max(0, Number(els.amount.value) || 0);
    const balances = Algorithms.simulateCycle(state.rates, cycle, amount);
    const final = balances[balances.length - 1];

    let html = '<h3>Oportunidade de arbitragem encontrada!</h3>';
    html += `<div class="cycle">${chain(cycle)}</div>`;

    html += '<div class="stats">';
    html += `<div><span>Produto das taxas</span><strong>${formatRate(result.product)}</strong></div>`;
    html += `<div><span>Lucro por volta</span><strong>${formatPercent(result.profitPercent)}</strong></div>`;
    html += `<div><span>Trocas no ciclo</span><strong>${result.steps.length}</strong></div>`;
    html += '</div>';

    if (cycle[0] !== start) {
      html +=
        `<p class="note">O ciclo encontrado não passa por <strong>${c[start]}</strong>. ` +
        `Seria preciso converter para <strong>${c[cycle[0]]}</strong> antes de começar; ` +
        `a simulação abaixo já parte de ${c[cycle[0]]}.</p>`;
    }

    html += '<table class="sim-table"><thead><tr>' +
      '<th>#</th><th>Troca</th><th>Taxa</th><th>Saldo</th></tr></thead><tbody>';
    html += `<tr><td>0</td><td>Início</td><td></td><td>${formatMoney(amount)} ${c[cycle[0]]}</td></tr>`;
    result.steps.forEach((s, k) => {
      html +=
        `<tr><td>${k + 1}</td><td>${c[s.from]} → ${c[s.to]}</td>` +
        `<td>× ${formatRate(s.rate)}</td><td>${formatMoney(balances[k + 1])} ${c[s.to]}</td></tr>`;
    });
    html += '</tbody></table>';

    html +=
      `<p class="profit">Lucro: <strong>${formatMoney(final - amount)} ${c[cycle[0]]}</strong> ` +
      'em uma única volta pelo ciclo.</p>';

    els.result.className = 'result result-found';
    els.result.innerHTML = html;
  }

  // ---------------------------------------------------------------
  // Inicialização
  // ---------------------------------------------------------------

  function init() {
    fillScenarioSelect();
    els.scenarioSelect.addEventListener('change', () => loadScenario(Number(els.scenarioSelect.value)));
    els.ratesTable.addEventListener('input', onRateInput);
    els.detectBtn.addEventListener('click', detect);
    loadScenario(0);
  }

  init();
})();
