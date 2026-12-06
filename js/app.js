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
    ratesTable: document.getElementById('rates-table')
  };

  // ---------------------------------------------------------------
  // Cenários
  // ---------------------------------------------------------------

  function fillScenarioSelect() {
    els.scenarioSelect.innerHTML = Scenarios.map(
      (s, i) => `<option value="${i}">${s.name}</option>`
    ).join('');
  }

  function loadScenario(index) {
    const scenario = Scenarios[index];
    state.currencies = scenario.currencies.slice();
    state.rates = scenario.rates.map(row => row.slice()); // cópia: a edição não altera o original
    els.scenarioDescription.textContent = scenario.description;
    renderRatesTable();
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
      return;
    }

    const value = Number(text);
    if (Number.isFinite(value) && value > 0) {
      state.rates[i][j] = value;
      input.classList.remove('invalid');
    } else {
      state.rates[i][j] = null;
      input.classList.add('invalid');
    }
  }

  // ---------------------------------------------------------------
  // Inicialização
  // ---------------------------------------------------------------

  function init() {
    fillScenarioSelect();
    els.scenarioSelect.addEventListener('change', () => loadScenario(Number(els.scenarioSelect.value)));
    els.ratesTable.addEventListener('input', onRateInput);
    loadScenario(0);
  }

  init();
})();
