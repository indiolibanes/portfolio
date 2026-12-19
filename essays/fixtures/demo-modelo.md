---
title: Modelo de ensaio
slug: demo-modelo
description: Uma página de demonstração com todos os elementos do modelo editorial, do aviso à nota de rodapé.
subtitle: Capitular, seções numeradas, citação, tabela, código e notas em um só texto.
author: Texto de demonstração
published: 2026-12-03
category: philosophy
tags: [demonstração, modelo]
draft: false
language: pt-BR
toc: true
---
*Aviso: este texto é sintético. Uma linha em itálico no começo vira um aviso, como os de spoilers.*

O primeiro parágrafo recebe a capitular e abre o ensaio. Os seguintes continuam em sequência, com recuo, como numa página impressa: uma **palavra-chave** ganha o marca-texto e um [link](https://example.org/) usa a cor da categoria.

Este segundo parágrafo mostra o recuo da primeira linha. Um título, uma lista ou uma citação reinicia o alinhamento à esquerda.

## Primeira seção

Cada seção de nível dois recebe um número em mono, na cor da categoria. O sumário à esquerda usa a mesma numeração.

> Uma citação longa leva aspas penduradas e itálico, sem caixas nem sombras.

### Subseção

1. Primeiro item
2. Segundo item
3. Terceiro item

## Segunda seção

Uma tabela mantém linhas finas e cabeçalho em mono.

| Elemento | Onde aparece |
| --- | --- |
| Aviso | Primeira linha em itálico |
| Capitular | Primeiro parágrafo |
| Seção | Títulos de nível dois |

---

Depois do filete com o losango, o texto retoma.[^modelo]

```js
const essay = { category: "philosophy", numbered: true };
```

[^modelo]: Nota sintética, sem fonte externa.
