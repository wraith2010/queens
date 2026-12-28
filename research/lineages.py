"""Follows n-queens solutions from one board size to the next.

    python3 lineages.py 11

Works on fundamental solutions, so mirrors and rotations count once. Prints, for
each n:
  solutions   fundamental solutions
  parent      those with a parent at n - 1
  from n=4    those traced back to n = 4 through parents alone
  chain       the most generations of parents behind any solution
  rotation    those reached by rotating the rows of some solution for n - 1 and
              then adding a queen in the last column (the ExpanderV1 step, applied
              to every solution for n - 1 in every orientation)
  rot. n=4    those traced back to n = 4 by the rotation step alone
"""
import sys


def solve(n):
    found, board = [], []

    def place(columns, left, right):
        if len(board) == n:
            found.append(tuple(board))
            return
        safe = ((1 << n) - 1) & ~(columns | left | right)
        while safe:
            queen = safe & -safe
            safe ^= queen
            board.append(queen.bit_length() - 1)
            place(columns | queen, (left | queen) << 1, (right | queen) >> 1)
            board.pop()

    place(0, 0, 0)
    return found


def is_solution(board):
    n = len(board)
    return len({c + r for r, c in enumerate(board)}) == n == len({c - r for r, c in enumerate(board)})


def symmetries(board):
    n, images = len(board), []
    for _ in range(4):
        turned = [0] * n
        for row, column in enumerate(board):
            turned[column] = n - 1 - row
        board = tuple(turned)
        images += [board, board[::-1]]
    return images


def canonical(board):
    return min(symmetries(board))


def remove(board, row):
    gone = board[row]
    return tuple(c - (c > gone) for r, c in enumerate(board) if r != row)


def rotation_parents(board):
    """Solutions that become this board by a row rotation and a last-column queen."""
    n = len(board)
    parents = set()
    for image in symmetries(board):
        smaller = remove(image, image.index(n - 1))
        for shift in range(n - 1):
            rotated = smaller[shift:] + smaller[:shift]
            if is_solution(rotated):
                parents.add(canonical(rotated))
    return parents


def main(largest):
    print("   n solutions   parent from n=4    chain rotation rot. n=4")
    chain, line, rotation_line = {}, set(), set()
    for n in range(4, largest + 1):
        boards = {canonical(b) for b in solve(n)}
        if n == 4:
            chain, line, rotation_line = dict.fromkeys(boards, 0), boards, boards
            continue
        next_chain, next_line, next_rotation, rotation = {}, set(), set(), 0
        for board in boards:
            parents = {canonical(s) for s in (remove(board, r) for r in range(n)) if is_solution(s)}
            next_chain[board] = max((chain[p] + 1 for p in parents), default=0)
            if parents & line:
                next_line.add(board)
            by_rotation = rotation_parents(board)
            rotation += bool(by_rotation)
            if by_rotation & rotation_line:
                next_rotation.add(board)
        chain, line, rotation_line = next_chain, next_line, next_rotation
        with_parent = sum(1 for length in chain.values() if length)
        print(f"{n:4}{len(boards):10}{with_parent:9}{len(line):9}{max(chain.values()):9}{rotation:9}{len(rotation_line):9}",
              flush=True)


if __name__ == "__main__":
    main(int(sys.argv[1]) if len(sys.argv) > 1 else 10)
