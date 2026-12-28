"""Checks the orphan theorem: for n >= 7 divisible by neither 2 nor 3, the board
with a queen at row i, column (2i + 2t) mod n is a solution with no parent.

    python3 orphans.py 2000

Two independent checks. Up to n = 250 it removes every queen in turn. For every n
it confirms the pairs of queens named in the proof.
"""
import sys


def shift(n):
    return 2 if n % 6 == 5 else max(2, (n - 1) // 6)


def family(n):
    return [(2 * i + 2 * shift(n)) % n for i in range(n)]


def is_solution(board):
    n = len(board)
    return (len(set(board)) == n == len({c + r for r, c in enumerate(board)})
            == len({c - r for r, c in enumerate(board)}))


def is_orphan(board):
    return not any(is_solution([c - (c > gone) for r, c in enumerate(board) if r != row])
                   for row, gone in enumerate(board))


def blocks(board, row, first, second):
    """Whether removing the queen in this row puts the other two on one diagonal."""
    (r1, c1), (r2, c2) = first, second
    if board[r1] != c1 or board[r2] != c2:
        return False
    down, across = abs(r1 - r2), abs(c1 - c2)
    between_rows = min(r1, r2) < row < max(r1, r2)
    between_columns = min(c1, c2) < board[row] < max(c1, c2)
    return ((between_rows and not between_columns and down == across + 1)
            or (between_columns and not between_rows and across == down + 1))


def proof_pairs(n):
    """Pairs blocking the queens in the first, last and (2t - 1)th columns."""
    m, t = (n - 1) // 2, shift(n)
    if n % 6 == 5:
        q = (m - 2) // 3
        return {0: ((m + q, 2 * q + 3), (2 * m, 2)),
                2 * m: ((m - 3, 2 * m - 2), (2 * m - 3 - q, 2 * m - 2 * q - 3)),
                3: ((q + 1, 2 * q + 6), (m + 1, 5))}
    q = m // 3
    return {0: ((2 * q - t + 1, 4 * q + 2), (6 * q - t + 2, 2)),
            2 * m: ((3 * q - 1 - t, 6 * q - 2), (7 * q - t, 2 * q - 2)),
            2 * t - 1: ((q - 1, 2 * t + 2 * q - 2), (3 * q - 1, 2 * t - 3))}


def proof_holds(n):
    board = family(n)
    row_of = {c: r for r, c in enumerate(board)}
    pairs = proof_pairs(n)
    for column in range(n):
        first, second = pairs.get(column) or ((row_of[column - 1], column - 1), (row_of[column + 1], column + 1))
        if not blocks(board, row_of[column], first, second):
            return False
    return True


if __name__ == "__main__":
    largest = int(sys.argv[1]) if len(sys.argv) > 1 else 1000
    sizes = [n for n in range(7, largest + 1) if n % 6 in (1, 5)]
    failures = [n for n in sizes if not proof_holds(n)
                or n <= 250 and not (is_solution(family(n)) and is_orphan(family(n)))]
    print(f"{len(sizes)} board sizes up to {largest}, failures: {failures or 'none'}")
