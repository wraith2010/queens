package com.ten31f.queens.boardtools;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.List;

import org.junit.jupiter.api.Test;

import com.ten31f.queens.values.KNOWNSOLUTIONS;

public class BacktrackerTest {

	@Test
	public void findsEveryKnownSolution() {

		for (int n = 1; n <= 12; n++) {
			assertEquals(KNOWNSOLUTIONS.ALL[n - 1], Backtracker.solve(n).size(), "all, n = " + n);
			assertEquals(KNOWNSOLUTIONS.FUNDAMENTAL[n - 1], Backtracker.solveFundamental(n).size(),
					"fundamental, n = " + n);
		}
	}

	@Test
	public void matchesBruteForce() {

		for (int n = 4; n <= 8; n++) {
			List<Integer[]> expected = Permutator.permute(n).stream().filter(Validator::validate)
					.sorted(new BoardComparator()).toList();

			assertArrayEquals(expected.toArray(), Backtracker.solve(n).toArray());
		}
	}

}
