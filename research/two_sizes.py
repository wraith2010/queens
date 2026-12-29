"""Follows n-queens solutions in steps of two board sizes.

    python3 two_sizes.py 12

A link joins a solution for n to a solution for n - 2 that is left by removing two
queens with their rows and columns. The board after the first removal need not be a
solution. Works on fundamental solutions. Even sizes start from n = 4 and odd sizes
from n = 5. Prints, for each n:
  solutions   fundamental solutions
  linked      those with a link to a solution for n - 2
  links       pairs of linked solutions
  traced      those traced back to the first size through such links
"""
import sys

from lineages import canonical, is_solution, remove, solve


def linked(board):
    """Solutions two sizes smaller that this board contains."""
    found = set()
    for first in range(len(board)):
        rest = remove(board, first)
        for second in range(first, len(rest)):
            smaller = remove(rest, second)
            if is_solution(smaller):
                found.add(canonical(smaller))
    return found


def main(largest):
    print("   n solutions   linked    links   traced")
    for start in (4, 5):
        line = {canonical(b) for b in solve(start)}
        for n in range(start + 2, largest + 1, 2):
            links = {b: linked(b) for b in {canonical(b) for b in solve(n)}}
            line = {b for b, smaller in links.items() if smaller & line}
            print(f"{n:4}{len(links):10}{sum(1 for s in links.values() if s):9}"
                  f"{sum(map(len, links.values())):9}{len(line):9}", flush=True)


if __name__ == "__main__":
    main(int(sys.argv[1]) if len(sys.argv) > 1 else 11)
