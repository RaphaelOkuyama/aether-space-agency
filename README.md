# AETHER Space Agency

**Beyond the Known. Into the Infinite.**

Landing page de uma agência espacial fictícia, contada como uma única viagem do Sol a Netuno. Uma câmera atravessa um Sistema Solar 3D conforme a página rola, e cada mundo apresenta uma divisão da agência.

**[Ver o site no ar](https://aether-space-agency.vercel.app)**

[![Tela inicial com o Sol e o nome AETHER](docs/sun-arrival.webp)](https://aether-space-agency.vercel.app)

## A rota

| Parada | Divisão | Destaque |
| --- | --- | --- |
| Sol | Partida | Apresentação da agência |
| Mercúrio | Engenharia | Materiais testados entre -180 °C e 430 °C |
| Vênus | Pesquisa | Radar que atravessa as nuvens |
| Terra | Nossa missão | História da agência |
| Marte | Colonização | Corte interativo da base |
| Júpiter | Espaço profundo | Linha do tempo das missões |
| Saturno | Inovação | Laboratório em lista expansível |
| Urano | O desconhecido | Campo magnético em 3D |
| Netuno | A fronteira final | Cartão de embarque personalizado |

| | |
| --- | --- |
| ![Terra vista do espaço](docs/earth-arrival.webp) | ![Corte da base em Marte](docs/mars-detail.webp) |
| ![Saturno e seus anéis sobre o nome do planeta](docs/saturn-arrival.webp) | ![Linhas do campo magnético de Urano](docs/uranus-detail.webp) |

No celular, a composição muda: planeta em cima, texto embaixo e navegação ao alcance do polegar.

![Sol, Marte, Júpiter e Saturno na versão para celular](docs/mobile.webp)

## Como funciona

- **Uma cena contínua.** Um só canvas WebGL e uma só câmera. Os planetas ficam em órbitas ao redor do Sol, que é sempre a fonte da luz.
- **Superfícies geradas por código.** Crateras, nuvens, tempestades e anéis são calculados em shaders e gravados em texturas na GPU. Só o contorno dos continentes vem de dados reais.
- **Tipografia ligada à escala.** A largura do nome de cada mundo acompanha o tamanho do planeta, e o planeta passa na frente das letras.
- **Navegação direta.** A barra inferior mostra a distância até o Sol e leva a qualquer planeta.

## Acessibilidade e desempenho

- Navegação por teclado, foco visível e link para pular ao conteúdo.
- Com `prefers-reduced-motion`, a câmera corta de um planeta para outro em vez de voar.
- Sem WebGL, ou com quadros lentos, a página usa imagens estáticas das mesmas cenas. O rodapé permite trocar manualmente, e `?scene=live` ou `?scene=still` força um modo.
- A cena 3D carrega em um arquivo separado, e a resolução se ajusta à máquina.

## Tecnologias

React 19, TypeScript, Vite, three.js com shaders GLSL, Lenis e CSS puro. Sem backend, sem chaves e sem serviços externos.

## Rodar localmente

```bash
git clone https://github.com/RaphaelOkuyama/aether-space-agency.git
cd aether-space-agency
npm install
npm run dev
```

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Verifica os tipos e gera `dist/` |
| `npm run preview` | Serve o build de produção |
| `npm test` | Testa a linha do tempo da rolagem |

## Estrutura

```
src/
  data/        mundos (fatos, cores, divisões) e enquadramentos da câmera
  journey/     converte a rolagem em posição na rota
  scene/       cena three.js: superfícies, órbitas, anéis, estrelas, câmera
  sections/    um componente por mundo
  components/  interface compartilhada
  styles/      CSS
scripts/       geração do mapa da Terra e das imagens estáticas
```

Para reenquadrar um planeta, edite `src/data/shots.ts`. Depois de mudar um enquadramento ou uma superfície, gere as imagens estáticas de novo com o servidor rodando. O script precisa do Chrome e do `playwright-core`, que não é dependência do projeto:

```bash
npm install --no-save playwright-core
node scripts/capture-stills.mjs http://localhost:5173
```

## Créditos

Contorno dos continentes: [Natural Earth](https://www.naturalearthdata.com/), domínio público, via `world-atlas`. Fontes: Anybody e Hanken Grotesk, licença OFL.

AETHER é uma agência fictícia. Nomes, missões e datas foram inventados para o projeto.
