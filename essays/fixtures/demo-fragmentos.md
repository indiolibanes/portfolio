---
title: Um índice para três fragmentos
slug: demo-fragmentos
description: Um exemplo de organização de fragmentos, com código e uma equação simples.
author: Texto de demonstração
published: 2026-12-11
category: technology
tags: [demonstração]
draft: false
language: pt-BR
---
Esta página reúne três entradas fictícias para demonstrar uma lista ordenada, um bloco de código e uma equação.

## Sequência

1. Fragmento A
2. Fragmento B
3. Fragmento C

```js
const fragments = ["A", "B", "C"];
const index = fragments.map((label, i) => [i + 1, label]);
```

## Contagem

O número de entradas é $n=3$. A soma dos índices corresponde a:

$$
\sum_{i=1}^{n} i = \frac{n(n+1)}{2} = 6
$$
