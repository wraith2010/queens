"""Checks that every orphan of Theorem 3 contains a solution two sizes smaller.

    python3 two_apart.py 3000

Takes two queens out of the array (2i + 2t) mod n, for n >= 7 divisible by neither 2
nor 3. With n = 2m + 1, the rows are 0 and m if n = 1 mod 6, and m - 2 and m if
n = 5 mod 6. In the first case it tries both the paper's shift t and t = 2.
"""
import sys

from orphans import is_solution, shift


def without(board, rows):
    gone = [board[r] for r in rows]
    return [c - sum(g < c for g in gone) for r, c in enumerate(board) if r not in rows]


if __name__ == "__main__":
    largest = int(sys.argv[1]) if len(sys.argv) > 1 else 1000
    sizes = [n for n in range(7, largest + 1) if n % 6 in (1, 5)]
    failures = []
    for n in sizes:
        m = (n - 1) // 2
        for t in {2, shift(n)}:
            board = [(2 * i + 2 * t) % n for i in range(n)]
            smaller = without(board, (0, m) if n % 6 == 1 else (m - 2, m))
            if len(smaller) != n - 2 or not is_solution(smaller):
                failures.append((n, t))
    print(f"{len(sizes)} board sizes up to {largest}, failures: {failures or 'none'}")
