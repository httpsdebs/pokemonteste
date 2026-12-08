# Arquivo Pokémon

A carta foil usa microtextura de difração, glitter por hash, espectro de filme fino e um feixe diagonal com intensidade ligada ao ângulo. A rotação CSS em perspectiva acompanha o uniform `uTilt`. Partículas Canvas 2D usam a cor do tipo principal da criatura.

Selecione uma criatura e mova o mouse ou arraste o dedo sobre a carta. Em um aparelho compatível, use **Ativar inclinação do aparelho** e conceda acesso ao sensor. Filtre por tipo e abra **Comparar atributos** para escolher a segunda criatura. As barras representam os seis atributos base da série principal. As páginas antigas continuam direcionando para a coleção, com seleção inicial para as fichas individuais.

Abra [index.html](./index.html) diretamente no navegador ou publique a raiz em uma hospedagem estática. O motor compila e liga GLSL ES 3.00 em WebGL2, desenha um quad com `TRIANGLE_STRIP` e passa `uResolution`, `uTime`, `uPointer` e `uClick`. As coordenadas do ponteiro e do disparo vão de 0 a 1 com origem no canto inferior esquerdo. O relógio de animação fornece o timestamp do clique.

A resolução acompanha o tamanho de exibição com DPR limitado a 2. O Canvas 2D mantém uma versão da cena quando o WebGL2 está indisponível. A aba oculta suspende a renderização e a preferência de movimento reduzido desativa a animação contínua.

## Sprites

As 13 cartas usam cópias locais dos [GIFs transparentes de Pokémon Black/White da PokeAPI](https://github.com/PokeAPI/sprites/tree/master/sprites/pokemon/versions/generation-v/black-white/animated), ampliadas com interpolação de vizinho mais próximo. O fallback de cada carta é o [PNG correspondente da PokeAPI](https://github.com/PokeAPI/sprites/tree/master/sprites/pokemon). Com a preferência de movimento reduzido, a carta usa o PNG diretamente.
