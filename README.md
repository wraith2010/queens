```
8 |__|♕|__|##|__|##|__|##|
7 |##|__|##|♕|##|__|##|__|
6 |__|##|__|##|__|♕|__|##|
5 |##|__|##|__|##|__|##|♕|
4 |__|##|♕|##|__|##|__|##|
3 |♕|__|##|__|##|__|##|__|
2 |__|##|__|##|__|##|♕|##|
1 |##|__|##|__|♕|__|##|__|
   a  b  c  d  e  f  g  h
```

My exploration on the n queens problem

Finding 1 solution has basically been solved
Monte Carlo approaches have been explored

My goal was to find an efficient solution that guarantees all solutions are found without having to brute force all combinations. I believed previous solutions for smaller values of N could limit the number of possibles that need to be created for the current value of N. An ancestral approach.

## What I found

Growing solutions only from smaller solutions can't guarantee finding them all. Take a queen off a solution, along with its row and column. If the smaller board left behind is also a solution, it is a parent. Many solutions have no parent, so no way of adding one queen to a smaller solution will ever reach them:

| N | Fundamental solutions | With a parent | Traced back to N = 4 |
|---:|---:|---:|---:|
| 5 | 2 | 2 | 2 |
| 6 | 1 | 1 | 1 |
| 7 | 6 | 3 | 3 |
| 8 | 12 | 3 | 0 |
| 9 | 46 | 22 | 0 |
| 10 | 92 | 45 | 0 |

`ExpanderV1` and `ExpanderV2` also rotate the rows of the smaller board first, which reaches a few more. Starting from N = 4, `ExpanderV1` finds 4 of the 6 at N = 7 and none at N = 8. `ExpanderV2`, given everything for N = 5 and N = 6, finds 5 of the 6 at N = 7.

What does meet the goal is growing partial boards instead of finished ones. `Backtracker` places one queen per row and drops a board as soon as the next row has no safe square. It finds every solution without building all N! boards.

## The website

The `docs` folder is a static site that needs no server. It has boards to play with, an introduction and history for newcomers, and a working paper on the findings above. Open `docs/index.html`, or publish the folder with GitHub Pages (Settings, Pages, deploy from the `master` branch, `/docs` folder).

The `research` folder has the programs behind the paper:

| File | What it does |
|---|---|
| `parents.cpp` | Counts the solutions that have a parent |
| `corners.cpp` | Counts which squares hold removable queens |
| `lineages.py` | Follows solutions from one size to the next |
| `two_sizes.py` | Follows solutions in steps of two sizes, even and odd apart |
| `relatives.cpp` | Measures how close solutions are to smaller ones when queens may move |
| `center.cpp` | Compares even and odd sizes, and what a center queen does to parents |
| `orphans.py` | Checks the proof that some solutions have no parent |
| `queens.test.js` | Tests the code the site uses |

## The LaTeX paper

The `paper` folder has a LaTeX version of `docs/research.html` for submitting to a journal or arXiv. The two are kept by hand, so make any change in both. To build it:

```
cd paper
latexmk -pdf paper.tex
```

`figures.tex` holds the drawing commands. `node paper/figures.js` rewrites the figures in `paper/generated` that are drawn from data.

## Running the Java version

You need Java 21 or later and Maven.

```
mvn package
java -jar queens-web/target/queens-web-1.0.jar
```

Then open http://localhost:8080.

| Page | What it shows |
|---|---|
| `/` | The problem and each approach |
| `/brute/{n}` | Every arrangement checked, for N up to 9 |
| `/solve/{n}` | Backtracking, for N up to 12 |
| `/growth` | Which solutions have a parent |

## Modules

| Module | What it is |
|---|---|
| `queens-web` | The site and the current solvers |
| `queens-core` | Shared board code and the known solution counts |
| `queens-attempt-one` | First attempt: random players. Needs a MongoDB server |
| `queens-generator` | Improved random generation. Needs a MongoDB server |
| `queens-genetic` | Placeholder for a genetic approach, never started |

# N Queens
The N-Queen Problem is a classic puzzle that has been around for a long time but has experienced more attention since the development of computer science. Many algorithms have been developed to try to solve the problem as efficiently as possible, and it remains a point of fascination for many computer scientists. Discover how the problem is set up and common approaches to solving it in the rest of this article.

## What Is the N-Queen Problem?
In a nutshell, the N-Queen Problem is a chess problem. The objective is to find all possible solutions for placing N number of queens on an N x N chessboard so that none of the queens can attack (or “clash”) with each other. Because queens can move in all possible directions, i.e. diagonally and orthogonally, this is a fairly complicated and intriguing problem to solve.

The origins of this well-studied problem are debated, but similar puzzles have been detailed as early as the 8th century. The current problem as we know it, however, became popular after the 19th century. Since the advent of computer science in the 70s, the problem has gained traction, and many algorithms have been designed in an attempt to solve the problem most optimally.
