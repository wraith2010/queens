package com.ten31f.queens.boardtools;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collection;
import java.util.List;

import org.junit.jupiter.api.Test;

import lombok.extern.slf4j.Slf4j;

@Slf4j
public class GrowerTest {

	/**
	 * Growing from n = 4 finds everything up to n = 6, misses 2 of the 6 fundamental
	 * solutions at n = 7, and dies out at n = 8.
	 */
	@Test
	public void growerTest() {

		int[] expectedSizes = { 1, 2, 1, 4, 0 };

		Integer[] board = { 1, 3, 0, 2 };

		List<Integer[]> currentTier = new ArrayList<>();
		currentTier.add(board);

		for (int index = 0; index < expectedSizes.length; index++) {

			printAllArrays(currentTier, String.format("n = %s", index + 4));

			assertEquals(expectedSizes[index], currentTier.size());

			currentTier = Grower.grow(currentTier);
		}

	}

	private void printAllArrays(Collection<Integer[]> boards, String note) {

		StringBuilder stringBuilder = new StringBuilder();

		boards.stream().map(Arrays::toString).forEach(stringBuilder::append);

		log.info(String.format("(%s)%s boards: %s", note, boards.size(), stringBuilder.toString()));

	}

}
