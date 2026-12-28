package com.ten31f.queens.boardtools;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.TreeSet;

/**
 * Finds every solution by placing one queen per row and abandoning a board as
 * soon as no square in the next row is safe. The columns and diagonals under
 * attack are held as bits, so finding the safe squares is a single operation.
 */
public class Backtracker {

	private Backtracker() {

	}

	/** Every solution for the board size, mirrors and rotations included. */
	public static List<Integer[]> solve(int n) {

		List<Integer[]> solutions = new ArrayList<>();
		place(n, 0, 0, 0, 0, new Integer[n], solutions);
		return solutions;
	}

	/** One board, the lowest ordered, for each set of mirrors and rotations. */
	public static List<Integer[]> solveFundamental(int n) {

		return fundamental(solve(n));
	}

	static List<Integer[]> fundamental(List<Integer[]> boards) {

		Comparator<Integer[]> order = new BoardComparator();
		TreeSet<Integer[]> unique = new TreeSet<>(order);
		boards.stream().map(Simplifiier::findLowestOrderBoard).forEach(unique::add);
		return new ArrayList<>(unique);
	}

	private static void place(int n, int row, int columns, int leftDiagonals, int rightDiagonals, Integer[] board,
			List<Integer[]> solutions) {

		if (row == n) {
			solutions.add(Arrays.copyOf(board, n));
			return;
		}

		int safe = ((1 << n) - 1) & ~(columns | leftDiagonals | rightDiagonals);

		while (safe != 0) {
			int queen = Integer.lowestOneBit(safe);
			safe ^= queen;
			board[row] = Integer.numberOfTrailingZeros(queen);
			place(n, row + 1, columns | queen, (leftDiagonals | queen) << 1, (rightDiagonals | queen) >> 1, board,
					solutions);
		}
	}

}
