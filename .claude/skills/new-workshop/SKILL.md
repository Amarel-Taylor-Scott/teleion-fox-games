---
name: new-workshop
description: Teach the five engines to make a new kind of thing: puzzles, songs, recipes, quests. Use when something should be made many times and can be tried out by a program.
---

# A new workshop

The engines do not know what they make. A file in `works/domains` tells them. `works/domains/ideas.mjs` is the shortest one to read, `works/domains/films.mjs` the shortest that plays something.

First ask: can a program try the thing and say what is wrong with it? If not, the engines only make noise. Write the questions first.

A domain gives:
| Name | What it says |
|---|---|
| `id`, `about`, `COUNT` | the name, one line, how many are wanted |
| `steps` | the pieces: `{about, ask, teaches, needs}` |
| `order(n)` | what thing number n should be: `{id, hard, seconds, known, use}` |
| `build(order, steps)` | makes the thing |
| `attempt(order, thing, k)` | tries it for the k-th time: `{ok}` |
| `measure`, `rules`, `weak`, `soft` | numbers, faults that never pass, faults that lower "sure", taste from 0 to 1 |
| `fixes`, `fix` | which repair may help which fault |
| `words` | small questions for a person or a model |
| `cell`, `cost`, `size`, `curve`, `set`, `allowed`, `teaches`, `examples` | small helpers, copy them |

Then `node works/works.mjs nodes ideas` with your name instead of `ideas` shows it, and the boss finds it by itself.
Add a test that gives the judge something broken on purpose. A judge that never says no is worth nothing.
