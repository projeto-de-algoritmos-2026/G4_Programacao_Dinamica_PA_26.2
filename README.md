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
| `bestConversion(rates, de, para)`   | Melhor rota de conversão (Bellman-Ford com origem única)           |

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

### Dois usos do Bellman-Ford no projeto

1. **Detecção de arbitragem**: origem virtual (`dist = 0` em todas as moedas), para achar
   um ciclo negativo em **qualquer** parte do grafo.
2. **Melhor rota de conversão**: origem única (ex.: JPY). O caminho de menor soma de
   `−ln(taxa)` é o de **maior produto** das taxas. Se existir um ciclo negativo alcançável
   a partir da origem, a melhor rota não está definida, porque daria para lucrar sem limite.

**Complexidade:** O(V · E) de tempo e O(V) de memória. Com uma matriz completa de
V moedas, E = V·(V−1), então fica O(V³).

**Ponto flutuante:** as comparações usam uma tolerância (`EPSILON = 1e-10`) para que erros de
arredondamento em `−ln(r)` não criem arbitragens falsas.

## Cenários de exemplo (`js/data.js`)

| Cenário                         | O que mostra                                                     |
|---------------------------------|------------------------------------------------------------------|
| Exemplo de livro (3 moedas)     | Ciclo USD → EUR → GBP → USD com 0,8% de lucro, para conferir à mão |
| Mercado equilibrado (5 moedas)  | Cotações coerentes com spread: **não** há arbitragem             |
| Cotação cruzada distorcida      | EUR/JPY 2% fora do justo: lucro com uma triangulação             |
| Cotações incompletas (4 moedas) | Nem todo par tem cotação: o grafo não é completo                 |

As cotações podem ser editadas diretamente na tabela da página.

## Usando a página

1. Escolha um cenário (ou edite as cotações).
2. Escolha a moeda inicial e o valor.
3. Clique em **Detectar arbitragem**. Se houver um ciclo negativo, a página mostra:
   - a sequência de trocas (ex.: `BRL → EUR → JPY → BRL`);
   - o produto das taxas e o lucro percentual por volta;
   - a simulação do saldo a cada troca;
   - o ciclo destacado no **grafo de moedas**, com a ordem das trocas.
4. Em **Melhor rota de conversão**, escolha origem e destino para ver se uma rota indireta
   rende mais que a cotação direta.
5. Em **Passo a passo do Bellman-Ford**, acompanhe as distâncias a cada passada, os
   relaxamentos feitos e a passada de verificação que denuncia o ciclo negativo.
   Em "Ver arestas e pesos" aparece a conversão de cada taxa em `−ln(taxa)`.

## Sugestões para a apresentação

- Mostre o **mercado equilibrado** (sem arbitragem, parada antecipada) e depois a
  **cotação distorcida**: uma única cotação errada cria um ciclo negativo.
- No cenário de 3 moedas, confira o resultado à mão: `0,9 × 0,8 × 1,4 = 1,008`.
- Edite uma cotação na tabela (ex.: aumente `GBP → USD`) e veja o lucro mudar.
- Na melhor rota, peça uma conversão num cenário com arbitragem para mostrar por que o
  Bellman-Ford precisa detectar ciclos negativos.

## Limitações (mundo real)

- As cotações são fictícias e estáticas. Na prática elas mudam em milissegundos e as
  oportunidades somem rápido.
- Taxas fixas, impostos e limites de volume não foram modelados; só o spread embutido na cotação.
- O algoritmo devolve **um** ciclo negativo, não necessariamente o mais lucrativo.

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
│   ├── data.js       # cenários de exemplo (cotações fictícias)
│   ├── graph.js      # desenho do grafo em SVG
│   ├── app.js        # interface: cenários, cotações, resultados e passo a passo
│   └── tests.js      # testes automáticos
└── README.md
```
