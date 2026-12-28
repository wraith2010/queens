package com.ten31f.queens.controller;

import java.util.Arrays;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.server.ResponseStatusException;

import com.ten31f.queens.boardtools.Backtracker;

@Controller
public class SolveController {

	static final int LARGEST = 12;
	private static final int MOST_DRAWN = 100;

	@Value("${spring.application.name}")
	String appName;

	@GetMapping("/solve/{n}")
	public String solvePage(@PathVariable("n") int n, Model model) {

		if (n < 1 || n > LARGEST)
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "n must be from 1 to " + LARGEST);

		int all = Backtracker.solve(n).size();
		List<Integer[]> fundamental = Backtracker.solveFundamental(n);

		model.addAttribute("appName", appName);
		model.addAttribute("n", n);
		model.addAttribute("all", all);
		model.addAttribute("fundamental", fundamental.size());
		model.addAttribute("games", fundamental.stream().limit(MOST_DRAWN).map(Arrays::asList).toList());

		return "solve";
	}

}
