---
name: run-the-workshop
description: Let the workshop work by itself: the boss decides what is missing, you answer small questions. Use for "continue", "improve", "make more", or when you have some minutes and no plan.
---

# Run the workshop

1. `node works/works.mjs boss --dry` shows every workshop: how many are made, how sure, how many questions wait.
2. `node works/works.mjs boss --minutes=5` works. It gives each turn to the workshop where minutes helped most, and rests one that brings nothing twice. `--only=ideas,films` keeps it to some.
3. `node works/works.mjs next` gives you one question. Answer it: `node works/works.mjs answer ID "Your words."`
4. Many questions: `node works/works.mjs asks trails 301 310`, then write `{"ID":"text"}` into a file anywhere outside the project, and `node works/works.mjs answers FILE`. It tells you which ones it did not take, and why.

Read the skill `write-for-players` before you answer.
What the numbers mean: `sure` goes from 0 to 100 and stays low with few tries. A fault that may never pass is a no, whatever `sure` says.
