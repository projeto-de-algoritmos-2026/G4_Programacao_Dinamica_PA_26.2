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

## Como executar

Não precisa instalar nada. Basta abrir o arquivo `index.html` no navegador.

## Estrutura

```
arbitragem-cambio/
├── index.html      # página principal
├── css/
│   └── style.css   # estilos
└── README.md
```

> Projeto em desenvolvimento: as próximas versões adicionam o algoritmo e a interface.
