package com.ten31f.queens.controller;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

import com.ten31f.queens.boardtools.Ancestry;
import com.ten31f.queens.boardtools.Backtracker;

@Controller
public class GrowthController {

	private static final int LARGEST_TRACED = 10;
	private static final int LARGEST_DRAWN = 8;

	public record GrownBoard(List<Integer> queens, int parents) {
	}

	public record BoardSet(int n, List<GrownBoard> boards) {
	}

	@Value("${spring.application.name}")
	String appName;

	@GetMapping("/growth")
	public String growth(Model model) {

		List<BoardSet> sets = new ArrayList<>();

		for (int n = 5; n <= LARGEST_DRAWN; n++) {
			sets.add(new BoardSet(n, Backtracker.solveFundamental(n).stream()
					.map(board -> new GrownBoard(Arrays.asList(board), Ancestry.parents(board).size())).toList()));
		}

		model.addAttribute("appName", appName);
		model.addAttribute("tiers", Ancestry.trace(LARGEST_TRACED));
		model.addAttribute("sets", sets);

		return "growth";
	}

}
