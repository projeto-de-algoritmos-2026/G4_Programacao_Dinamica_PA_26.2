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
    result: document.getElementById('result'),
    routeFrom: document.getElementById('route-from'),
    routeTo: document.getElementById('route-to'),
    routeAmount: document.getElementById('route-amount'),
    routeBtn: document.getElementById('route-btn'),
    routeResult: document.getElementById('route-result'),
    graph: document.getElementById('graph'),
    trace: document.getElementById('trace')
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

  function formatDist(x) {
    if (x === Infinity) return '∞';
    if (Math.abs(x) < 5e-5) return '0,0000';
    return x.toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 });
  }

  function chain(path) {
    return path
      .map(i => `<span class="chip">${state.currencies[i]}</span>`)
      .join('<span class="arrow">→</span>');
  }

  function readAmount(input) {
    return Math.max(0, Number(input.value) || 0);
  }

  // ---------------------------------------------------------------
  // Cenários
  // ---------------------------------------------------------------

  function fillScenarioSelect() {
    els.scenarioSelect.innerHTML = Scenarios.map(
      (s, i) => `<option value="${i}">${s.name}</option>`
    ).join('');
  }

  function fillCurrencySelect(select, selected) {
    select.innerHTML = state.currencies
      .map((c, i) => `<option value="${i}"${i === selected ? ' selected' : ''}>${c}</option>`)
      .join('');
  }

  function loadScenario(index) {
    const scenario = Scenarios[index];
    state.currencies = scenario.currencies.slice();
    state.rates = scenario.rates.map(row => row.slice()); // cópia: a edição não altera o original
    els.scenarioDescription.textContent = scenario.description;
    renderRatesTable();
    fillCurrencySelect(els.startCurrency, 0);
    fillCurrencySelect(els.routeFrom, 0);
    fillCurrencySelect(els.routeTo, 1);
    clearResults();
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

    clearResults(); // os resultados anteriores não valem mais
  }

  // ---------------------------------------------------------------
  // Resultados (limpar e redesenhar)
  // ---------------------------------------------------------------

  function clearResults() {
    els.result.innerHTML = '';
    els.result.className = 'result';
    els.routeResult.innerHTML = '';
    els.routeResult.className = 'result';
    els.trace.innerHTML =
      '<p class="hint">Clique em <strong>Detectar arbitragem</strong> ou em ' +
      '<strong>Calcular melhor rota</strong> para ver as passadas do algoritmo.</p>';
    drawGraph(null);
  }

  /** Redesenha o grafo, destacando um caminho (ou nada, se highlight for null). */
  function drawGraph(highlight) {
    Graph.render(els.graph, state.currencies, state.rates, highlight);
  }

  // ---------------------------------------------------------------
  // 3. Detecção de arbitragem
  // ---------------------------------------------------------------

  function detect() {
    const start = Number(els.startCurrency.value);
    const result = Algorithms.findArbitrage(state.rates, start);

    els.routeResult.innerHTML = '';
    els.routeResult.className = 'result';
    renderResult(result, start);
    drawGraph(result.found ? { path: result.cycle, type: 'cycle' } : null);
    renderTrace(result.trace, result.edges, 'origem virtual (dist = 0 em todas as moedas)', result.found);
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
    const amount = readAmount(els.amount);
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
  // 4. Melhor rota de conversão
  // ---------------------------------------------------------------

  function computeRoute() {
    const c = state.currencies;
    const from = Number(els.routeFrom.value);
    const to = Number(els.routeTo.value);

    els.result.innerHTML = '';
    els.result.className = 'result';

    if (from === to) {
      els.routeResult.className = 'result result-none';
      els.routeResult.innerHTML = '<p>Escolha moedas de origem e destino diferentes.</p>';
      drawGraph(null);
      return;
    }

    const r = Algorithms.bestConversion(state.rates, from, to);
    renderTrace(r.trace, r.edges, `origem = ${c[from]}`, r.reason === 'negative-cycle');

    if (!r.ok && r.reason === 'unreachable') {
      els.routeResult.className = 'result result-none';
      els.routeResult.innerHTML =
        `<h3>Sem rota</h3><p>Não existe nenhuma sequência de trocas de ${c[from]} até ${c[to]} ` +
        'com as cotações disponíveis.</p>';
      drawGraph(null);
      return;
    }

    if (!r.ok && r.reason === 'negative-cycle') {
      els.routeResult.className = 'result result-warning';
      els.routeResult.innerHTML =
        '<h3>Melhor rota não definida</h3>' +
        `<p>Existe um ciclo de arbitragem alcançável a partir de ${c[from]}:</p>` +
        (r.cycle ? `<div class="cycle">${chain(r.cycle)}</div>` : '') +
        '<p>Passando por ele quantas vezes quiser, o valor cresce sem limite, então não existe ' +
        '"a melhor" rota. É por isso que o Bellman-Ford precisa detectar ciclos negativos.</p>';
      drawGraph(r.cycle ? { path: r.cycle, type: 'cycle' } : null);
      return;
    }

    const amount = readAmount(els.routeAmount);
    let html = `<div class="cycle">${chain(r.path)}</div>`;

    html += '<div class="stats">';
    html += `<div><span>Taxa efetiva</span><strong>1 ${c[from]} = ${formatRate(r.rate)} ${c[to]}</strong></div>`;
    html += `<div><span>Cotação direta</span><strong>${r.directRate === null ? 'não existe' : formatRate(r.directRate)}</strong></div>`;
    html += `<div><span>Você recebe</span><strong>${formatMoney(amount * r.rate)} ${c[to]}</strong></div>`;
    html += '</div>';

    if (r.directRate === null) {
      html += `<p>Não há cotação direta de ${c[from]} para ${c[to]}; a conversão precisa passar por outras moedas.</p>`;
    } else if (r.path.length === 2) {
      html += '<p>A cotação direta já é a melhor rota.</p>';
    } else {
      const gain = (r.rate / r.directRate - 1) * 100;
      html +=
        `<p>A rota indireta rende <strong>${formatPercent(gain)}</strong> a mais que a cotação direta ` +
        `(${formatMoney(amount * (r.rate - r.directRate))} ${c[to]} a mais com ${formatMoney(amount)} ${c[from]}).</p>`;
    }

    els.routeResult.className = 'result result-route';
    els.routeResult.innerHTML = '<h3>Melhor rota</h3>' + html;
    drawGraph({ path: r.path, type: 'route' });
  }

  // ---------------------------------------------------------------
  // Passo a passo do Bellman-Ford
  // ---------------------------------------------------------------

  function renderTrace(trace, edges, sourceLabel, foundCycle) {
    const c = state.currencies;
    const n = c.length;
    const last = trace[trace.length - 1];

    let html =
      `<p class="hint">Origem: <strong>${sourceLabel}</strong>. Cada passada tenta relaxar todas as ` +
      `${edges.length} arestas. As células destacadas mudaram naquela passada. ` +
      '<code>dist</code> = soma dos pesos <code>−ln(taxa)</code>; quanto menor, melhor o produto das taxas.</p>';

    html += '<div class="table-wrap"><table class="trace-table"><thead><tr><th>Passada</th>';
    html += c.map(name => `<th>${name}</th>`).join('');
    html += '<th>Relaxamentos</th></tr></thead><tbody>';

    trace.forEach(step => {
      const changed = new Set(step.relaxations.map(r => r.to));
      const isFailCheck = step.isCheckPass && step.relaxations.length > 0;
      const label = step.isCheckPass ? `${step.pass} (verificação)` : step.pass;

      html += `<tr class="${isFailCheck ? 'row-cycle' : ''}"><td>${label}</td>`;
      html += step.dist
        .map((d, v) => `<td class="${changed.has(v) ? 'changed' : ''}">${formatDist(d)}</td>`)
        .join('');

      const names = step.relaxations.map(r => `${c[r.from]}→${c[r.to]}`);
      const shown = names.slice(0, 4).join(', ') + (names.length > 4 ? ` (+${names.length - 4})` : '');
      html += `<td class="relax" title="${names.join(', ')}">${names.length}${names.length ? ': ' + shown : ''}</td>`;
      html += '</tr>';
    });
    html += '</tbody></table></div>';

    if (foundCycle) {
      html +=
        `<p class="trace-note cycle-note">A passada ${n} (verificação) ainda conseguiu melhorar alguma ` +
        `distância. Com ${n} moedas, um caminho simples tem no máximo ${n - 1} arestas, então isso só ` +
        'acontece se existir um <strong>ciclo negativo</strong>.</p>';
    } else if (last.isCheckPass) {
      html +=
        `<p class="trace-note">A passada ${n} (verificação) não mudou nada: não há ciclo negativo.</p>`;
    } else {
      html +=
        `<p class="trace-note">Na passada ${last.pass} nenhuma distância mudou, então o algoritmo parou ` +
        `antes das ${n} passadas (parada antecipada): não há ciclo negativo.</p>`;
    }

    html += '<details class="edges-details"><summary>Ver arestas e pesos</summary>';
    html += '<table class="trace-table"><thead><tr><th>Aresta</th><th>Taxa</th><th>Peso = −ln(taxa)</th></tr></thead><tbody>';
    edges.forEach(e => {
      html +=
        `<tr><td>${c[e.from]} → ${c[e.to]}</td><td>${formatRate(e.rate)}</td>` +
        `<td class="${e.weight < 0 ? 'neg' : ''}">${formatDist(e.weight)}</td></tr>`;
    });
    html += '</tbody></table></details>';

    els.trace.innerHTML = html;
  }

  // ---------------------------------------------------------------
  // Inicialização
  // ---------------------------------------------------------------

  function init() {
    fillScenarioSelect();
    els.scenarioSelect.addEventListener('change', () => loadScenario(Number(els.scenarioSelect.value)));
    els.ratesTable.addEventListener('input', onRateInput);
    els.detectBtn.addEventListener('click', detect);
    els.routeBtn.addEventListener('click', computeRoute);
    loadScenario(0);
  }

  init();
})();
