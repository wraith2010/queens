package com.ten31f.queens.controller;

import java.util.Arrays;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.server.ResponseStatusException;

import com.ten31f.queens.boardtools.Permutator;
import com.ten31f.queens.boardtools.Simplifiier;
import com.ten31f.queens.boardtools.Validator;
import com.ten31f.queens.values.KNOWNSOLUTIONS;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Controller
public class BruteForceController {

	// every one of the n! boards is held in memory, so larger sizes run out of it
	static final int LARGEST = 9;

	@Value("${spring.application.name}")
	String appName;

	@GetMapping("/brute/{n}")
	public String brutePage(@PathVariable("n") int n, Model model) {

		if (n < 1 || n > LARGEST)
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "n must be from 1 to " + LARGEST);

		Set<List<Integer>> games = Permutator.permute(n).stream().filter(Validator::validate)
				.map(Simplifiier::findLowestOrderBoard).map(Arrays::asList).collect(Collectors.toSet());

		model.addAttribute("appName", appName);
		model.addAttribute("fundamental", KNOWNSOLUTIONS.FUNDAMENTAL);
		model.addAttribute("all", KNOWNSOLUTIONS.ALL);
		model.addAttribute("games", games);
		model.addAttribute("n", n);

		return "brute";
	}
}
