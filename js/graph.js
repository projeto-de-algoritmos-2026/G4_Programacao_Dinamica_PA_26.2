/**
 * graph.js — desenha o grafo de moedas em SVG.
 *
 * Vértices = moedas (dispostas em círculo).
 * Arestas  = cotações (curvas, para separar A → B de B → A).
 * Um caminho pode ser destacado, por exemplo o ciclo de arbitragem.
 */
const Graph = (function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const SIZE = 520;
  const CENTER = SIZE / 2;
  const RADIUS = 185;
  const NODE_R = 30;
  const BEND = 24; // curvatura das arestas

  function el(name, attrs, text) {
    const node = document.createElementNS(NS, name);
    for (const key in attrs) node.setAttribute(key, attrs[key]);
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function formatRate(x) {
    return Number(x.toPrecision(5)).toLocaleString('pt-BR', { maximumFractionDigits: 8 });
  }

  /** Marcador de seta para a ponta das arestas. */
  function arrowMarker(id, cls) {
    const marker = el('marker', {
      id: id,
      viewBox: '0 0 10 10',
      refX: 9,
      refY: 5,
      markerWidth: 9,
      markerHeight: 9,
      markerUnits: 'userSpaceOnUse',
      orient: 'auto'
    });
    marker.appendChild(el('path', { d: 'M0,0 L10,5 L0,10 z', class: cls }));
    return marker;
  }

  /**
   * Geometria de uma aresta curva de a até b (curva de Bézier quadrática).
   * A curva sai e chega na borda dos círculos, não no centro.
   */
  function edgeGeometry(a, b, bend) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    const nx = -dy / len; // vetor normal: A → B e B → A curvam para lados opostos
    const ny = dx / len;

    const c = { x: (a.x + b.x) / 2 + nx * bend, y: (a.y + b.y) / 2 + ny * bend };

    function towards(p, q, dist) {
      const l = Math.hypot(q.x - p.x, q.y - p.y);
      return { x: p.x + ((q.x - p.x) / l) * dist, y: p.y + ((q.y - p.y) / l) * dist };
    }

    const s = towards(a, c, NODE_R);
    const e = towards(b, c, NODE_R + 2);
    const mid = { x: 0.25 * s.x + 0.5 * c.x + 0.25 * e.x, y: 0.25 * s.y + 0.5 * c.y + 0.25 * e.y };

    return { d: `M${s.x},${s.y} Q${c.x},${c.y} ${e.x},${e.y}`, mid };
  }

  /**
   * Desenha o grafo.
   *
   * @param {SVGElement} svg
   * @param {string[]} currencies
   * @param {Array<Array<number|null>>} rates
   * @param {{path:number[], type:'cycle'|'route'}|null} highlight Caminho a destacar.
   */
  function render(svg, currencies, rates, highlight) {
    svg.innerHTML = '';
    svg.setAttribute('viewBox', `0 0 ${SIZE} ${SIZE}`);

    const defs = el('defs');
    defs.appendChild(arrowMarker('arrow-default', 'arrow-default'));
    defs.appendChild(arrowMarker('arrow-cycle', 'arrow-cycle'));
    defs.appendChild(arrowMarker('arrow-route', 'arrow-route'));
    svg.appendChild(defs);

    const n = currencies.length;
    const pos = currencies.map((_, i) => {
      const angle = -Math.PI / 2 + (2 * Math.PI * i) / n;
      return { x: CENTER + RADIUS * Math.cos(angle), y: CENTER + RADIUS * Math.sin(angle) };
    });

    // Arestas destacadas: "i-j" -> número do passo (1, 2, 3...)
    const type = highlight ? highlight.type : null;
    const steps = new Map();
    const activeNodes = new Set();
    if (highlight && highlight.path) {
      for (let k = 0; k < highlight.path.length - 1; k++) {
        steps.set(`${highlight.path[k]}-${highlight.path[k + 1]}`, k + 1);
      }
      highlight.path.forEach(v => activeNodes.add(v));
    }

    const baseLayer = el('g');
    const highlightLayer = el('g');
    const labelLayer = el('g');
    const nodeLayer = el('g');

    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const r = rates[i][j];
        if (i === j || !(r > 0)) continue;

        const step = steps.get(`${i}-${j}`);
        const geom = edgeGeometry(pos[i], pos[j], BEND);
        const path = el('path', {
          d: geom.d,
          class: step ? `edge edge-${type}` : 'edge',
          'marker-end': `url(#arrow-${step ? type : 'default'})`
        });
        path.appendChild(el('title', {}, `1 ${currencies[i]} = ${formatRate(r)} ${currencies[j]}`));

        if (step) {
          highlightLayer.appendChild(path);
          labelLayer.appendChild(
            el('text', { x: geom.mid.x, y: geom.mid.y, class: `edge-label label-${type}` },
              `${step}) ×${formatRate(r)}`)
          );
        } else {
          baseLayer.appendChild(path);
        }
      }
    }

    currencies.forEach((name, i) => {
      const g = el('g', { class: activeNodes.has(i) ? `node node-${type}` : 'node' });
      g.appendChild(el('circle', { cx: pos[i].x, cy: pos[i].y, r: NODE_R }));
      g.appendChild(el('text', { x: pos[i].x, y: pos[i].y }, name));
      nodeLayer.appendChild(g);
    });

    svg.appendChild(baseLayer);
    svg.appendChild(highlightLayer);
    svg.appendChild(nodeLayer);
    svg.appendChild(labelLayer);
  }

  return { render };
})();
