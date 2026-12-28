package com.ten31f.queens.boardtools;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.List;

import org.junit.jupiter.api.Test;

import com.ten31f.queens.boardtools.Ancestry.Tier;

public class AncestryTest {

	@Test
	public void removesQueenWithItsRowAndColumn() {

		assertArrayEquals(new Integer[] { 0, 2, 1 }, Ancestry.removeQueen(new Integer[] { 1, 3, 0, 2 }, 2));
	}

	@Test
	public void lineageDiesOutAtEight() {

		List<Tier> expected = List.of(new Tier(5, 2, 2, 2), new Tier(6, 1, 1, 1), new Tier(7, 6, 3, 3),
				new Tier(8, 12, 3, 0), new Tier(9, 46, 22, 0), new Tier(10, 92, 45, 0));

		assertEquals(expected, Ancestry.trace(10));
	}

}
