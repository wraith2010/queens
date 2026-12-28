package com.ten31f.queens.boardtools;

import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.TreeSet;

/**
 * Tests the ancestral idea: can the solutions for n be grown from the solutions
 * for n - 1? It works backwards. Removing a queen with its row and column leaves
 * a board one size smaller, and if that board is a solution it is a parent. A
 * solution with no parent cannot be grown by adding one queen anywhere.
 */
public class Ancestry {

	/**
	 * @param fundamental     fundamental solutions for n
	 * @param withParent      how many have a parent among all solutions for n - 1
	 * @param withFullLineage how many can be traced back to n = 4
	 */
	public record Tier(int n, int fundamental, int withParent, int withFullLineage) {
	}

	private Ancestry() {

	}

	/** Tiers for n = 5 up to the given size. */
	public static List<Tier> trace(int largest) {

		List<Tier> tiers = new ArrayList<>();
		TreeSet<Integer[]> lineage = boardSet(Backtracker.solveFundamental(4));

		for (int n = 5; n <= largest; n++) {

			List<Integer[]> boards = Backtracker.solveFundamental(n);
			TreeSet<Integer[]> nextLineage = boardSet(List.of());
			int withParent = 0;

			for (Integer[] board : boards) {
				List<Integer[]> parents = parents(board);
				if (!parents.isEmpty())
					withParent++;
				if (parents.stream().anyMatch(lineage::contains))
					nextLineage.add(board);
			}

			tiers.add(new Tier(n, boards.size(), withParent, nextLineage.size()));
			lineage = nextLineage;
		}

		return tiers;
	}

	/** The solutions one size smaller, in lowest order, that this board grows from. */
	public static List<Integer[]> parents(Integer[] board) {

		TreeSet<Integer[]> parents = boardSet(List.of());

		for (int row = 0; row < board.length; row++) {
			Integer[] smaller = removeQueen(board, row);
			if (Validator.validate(smaller))
				parents.add(Simplifiier.findLowestOrderBoard(smaller));
		}

		return new ArrayList<>(parents);
	}

	static Integer[] removeQueen(Integer[] board, int row) {

		Integer[] smaller = new Integer[board.length - 1];

		for (int index = 0; index < smaller.length; index++) {
			int column = board[index < row ? index : index + 1];
			smaller[index] = column > board[row] ? column - 1 : column;
		}

		return smaller;
	}

	private static TreeSet<Integer[]> boardSet(Collection<Integer[]> boards) {

		TreeSet<Integer[]> set = new TreeSet<>(new BoardComparator());
		set.addAll(boards);
		return set;
	}

}
