# Arbitragem de Câmbio com Bellman-Ford

Projeto didático que usa o algoritmo de **Bellman-Ford** para detectar
**oportunidades de arbitragem** no mercado de câmbio.

## O problema real

Casas de câmbio e bancos publicam cotações entre pares de moedas. Às vezes essas
cotações ficam inconsistentes entre si. Quando isso acontece, existe uma sequência de trocas
que começa e termina na mesma moeda e **dá lucro**:

```
1000 BRL → USD → EUR → BRL  =  1012 BRL
```

Encontrar essa sequência é encontrar um **ciclo negativo** num grafo.

## Modelagem

| Mundo real                  | Grafo                          |
|-----------------------------|--------------------------------|
| Moeda                       | Vértice                        |
| Cotação "1 A = r B"         | Aresta A → B com peso `−ln(r)` |
| Sequência de trocas         | Caminho                        |
| Trocas que voltam à origem  | Ciclo                          |
| Arbitragem (lucro)          | **Ciclo negativo**             |

Por que `−ln(r)`? Ao longo de um caminho as taxas se **multiplicam**:

```
r1 × r2 × ... × rk > 1   (lucro)
⇔ ln(r1) + ln(r2) + ... + ln(rk) > 0
⇔ (−ln r1) + (−ln r2) + ... + (−ln rk) < 0   (ciclo negativo)
```

Como os pesos podem ser negativos, Dijkstra não serve. O Bellman-Ford funciona com pesos
negativos e detecta ciclos negativos.

## O algoritmo (`js/algorithms.js`)

Todo o algoritmo fica em um único arquivo, `js/algorithms.js`, no objeto global `Algorithms`:

| Função                              | O que faz                                                         |
|-------------------------------------|-------------------------------------------------------------------|
| `ratesToEdges(rates)`               | Converte a matriz de cotações em arestas com peso `−ln(r)`         |
| `bellmanFord(n, edges, source)`     | Bellman-Ford iterativo, com parada antecipada e registro das passadas |
| `extractCycle(pred, start, n)`      | Recupera o ciclo negativo pelo vetor de predecessores              |
| `findNegativeCycle(n, edges)`       | Procura um ciclo negativo em qualquer parte do grafo               |
| `findArbitrage(rates, start)`       | Função principal: devolve o ciclo, as trocas e o lucro             |
| `simulateCycle(rates, cycle, valor)`| Simula o saldo a cada troca                                        |

### Ideia do Bellman-Ford

```
dist[v] = 0 para todo v          // "origem virtual" ligada a todas as moedas
repita n vezes:
    para cada aresta (u, v, w):
        se dist[u] + w < dist[v]:
            dist[v] = dist[u] + w
            pred[v] = u
    se nada mudou: pare            // sem ciclo negativo
se a n-ésima passada mudou algo:   // existe ciclo negativo
    volte n vezes por pred[] para cair dentro do ciclo
    siga pred[] até repetir o vértice
```

**Complexidade:** O(V · E) de tempo e O(V) de memória. Com uma matriz completa de
V moedas, E = V·(V−1), então fica O(V³).

**Ponto flutuante:** as comparações usam uma tolerância (`EPSILON = 1e-10`) para que erros de
arredondamento em `−ln(r)` não criem arbitragens falsas.

## Como executar

Não precisa instalar nada. Basta abrir o arquivo `index.html` no navegador.

### Testes

- No navegador: abra `tests.html`.
- No terminal (opcional, com Node.js): `node js/tests.js`

## Estrutura

```
arbitragem-cambio/
├── index.html        # página principal
├── tests.html        # página de testes
├── css/
│   └── style.css     # estilos
├── js/
│   ├── algorithms.js # Bellman-Ford + detecção de ciclo negativo
│   └── tests.js      # testes automáticos
└── README.md
```

> Projeto em desenvolvimento: as próximas versões adicionam a interface interativa.
