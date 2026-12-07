# Arbitragem de Câmbio

**Número da Lista**: 4<br>
**Conteúdo da Disciplina**: Programação Dinâmica (Bellman-Ford)<br>

## Alunos
| Matrícula | Aluno |
| -- | -- |
| 232014100  |  Marcos Vinícius Gündel da Silva |
| 232014146  |  Pedro Teixeira Moriel Sanchez |

## Sobre
Este projeto simula a busca por **oportunidades de arbitragem** no mercado de câmbio: sequências de trocas de moeda que começam e terminam na mesma moeda e devolvem mais dinheiro do que entrou (por exemplo, BRL → EUR → JPY → BRL). Moedas viram vértices e cotações viram arestas de um grafo direcionado. Uma cotação "1 A = r B" vira a aresta A → B com peso **−ln(r)**. Como o logaritmo transforma produto em soma, um ciclo com produto das taxas maior que 1 (lucro) tem soma dos pesos menor que 0, ou seja, é um **ciclo negativo**. A partir daí, o sistema:

1. **Detecta ciclos de arbitragem**: o **algoritmo de Bellman-Ford** (iterativo) começa com distância 0 em todas as moedas, o que equivale a uma origem virtual ligada a todas elas, e faz até n passadas relaxando todas as arestas. Se a n-ésima passada ainda melhora alguma distância, existe um ciclo negativo. O ciclo é recuperado voltando n vezes pelo vetor de predecessores e depois seguindo-o até repetir a moeda.
2. **Calcula o lucro da operação**: o ciclo encontrado vira uma lista de trocas, com o produto das taxas, o lucro percentual por volta e a simulação do saldo a cada troca, a partir de um valor inicial escolhido.
3. **Encontra a melhor rota de conversão**: o Bellman-Ford é executado a partir de uma única moeda de origem. O caminho de menor soma de −ln(taxa) é o de maior taxa efetiva, e o resultado é comparado com a cotação direta. Se houver um ciclo negativo alcançável a partir da origem, o sistema avisa que a melhor rota não está definida, porque daria para lucrar sem limite.
4. **Explica o algoritmo passo a passo**: o Bellman-Ford registra cada passada (distâncias e relaxamentos). A página mostra esse registro em tabela, destacando a passada de verificação que denuncia o ciclo negativo e a parada antecipada quando nada muda.

O projeto é uma página única em HTML/CSS/JavaScript puro, que funciona direto no navegador. Todo o algoritmo (Bellman-Ford, detecção e extração do ciclo negativo, melhor rota) está em um único arquivo, `js/algorithms.js`, e a interface reaproveita esse mesmo código, sem uma segunda implementação.

Por padrão, a página traz **quatro cenários de exemplo com cotações fictícias**:
- um exemplo de livro com 3 moedas, para conferir à mão (0,9 × 0,8 × 1,4 = 1,008);
- um mercado equilibrado com spread, sem arbitragem;
- o mesmo mercado com a cotação cruzada EUR/JPY distorcida em 2%, que cria um ciclo triangular com lucro;
- um mercado com cotações incompletas, em que nem todo par de moedas tem cotação direta.

Todas as cotações podem ser editadas na tabela da página.

## Screenshots
### Detecção de Arbitragem
![Detecção de Arbitragem](screenshots/deteccao-de-arbitragem.png)

### Grafo de Moedas
![Grafo de Moedas](screenshots/grafo-de-moedas.png)

### Passo a Passo do Bellman-Ford
![Passo a Passo do Bellman-Ford](screenshots/passo-a-passo.png)

## Instalação
**Linguagem**: HTML/CSS/JavaScript puro<br>
**Framework**: Não se aplica. JavaScript vanilla, sem dependências externas nem etapa de build.<br>

### Pré-requisitos
- Um navegador moderno.
- Opcional: Node.js, apenas para rodar os testes pelo terminal.

### Comando para executar

**Aplicação:**
Abra `index.html` diretamente no navegador. Não é necessário servidor nem instalação. Também funciona publicado no GitHub Pages.

**Testes:**
Abra `tests.html` no navegador ou, com Node.js instalado, rode na raiz do projeto:
```bash
node js/tests.js
```
Os 14 testes cobrem o Bellman-Ford com pesos negativos, a parada antecipada, a extração do ciclo negativo, o exemplo de 3 moedas, mercados sem arbitragem (inclusive contra erros de arredondamento), moedas sem cotação e a melhor rota de conversão.

## Uso
Ao abrir `index.html`, a investigação segue estas etapas:

1. **Escolha um cenário**: as cotações aparecem numa tabela editável. Cada célula diz quantas unidades da moeda da coluna se compram com 1 unidade da moeda da linha. Célula vazia significa que não há cotação direta.
2. **Detecte a arbitragem**: escolha a moeda inicial e o valor e clique em **"Detectar arbitragem"**. Se houver um ciclo negativo, a página mostra a sequência de trocas, o produto das taxas, o lucro por volta e o saldo a cada troca.
3. **Calcule a melhor rota**: em **"Melhor rota de conversão"**, escolha origem e destino e clique em **"Calcular melhor rota"** para ver se uma rota indireta rende mais que a cotação direta.
4. **Acompanhe o algoritmo**: o grafo destaca o ciclo (em verde) ou a rota (em azul), com a ordem das trocas. Em **"Passo a passo do Bellman-Ford"**, cada passada aparece com as distâncias e os relaxamentos feitos. **"Ver arestas e pesos"** mostra a conversão de cada taxa em −ln(taxa).

## Vídeo da Apresentação

Em breve.

<!-- Quando o vídeo estiver pronto, troque "Em breve." por:
[Assista no YouTube](https://youtu.be/ID_DO_VIDEO)
-->

## Outros

- As cotações dos cenários são fictícias e servem apenas para fins didáticos.
- Complexidade: o Bellman-Ford roda em O(V · E). Com todas as cotações preenchidas, E = V(V − 1), ou seja, O(V³).
- As comparações usam uma tolerância (`EPSILON = 1e-10`) para que erros de arredondamento em −ln(r) não acusem arbitragem falsa num mercado coerente.
- O algoritmo devolve **um** ciclo negativo, não necessariamente o mais lucrativo.
- Limitações em relação ao mundo real: as cotações são estáticas (no mercado elas mudam em milissegundos), e taxas fixas, impostos e limites de volume não foram modelados, apenas o spread embutido na cotação.
- Possíveis melhorias futuras: buscar cotações reais de uma API pública; permitir adicionar e remover moedas na tabela; listar todos os ciclos lucrativos e ordená-los pelo lucro; animar as passadas do Bellman-Ford diretamente no grafo.
