package com.ten31f.queens.controller;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest
public class PagesTest {

	@Autowired
	MockMvc mockMvc;

	@Test
	public void pagesRender() throws Exception {

		mockMvc.perform(get("/")).andExpect(status().isOk());
		mockMvc.perform(get("/growth")).andExpect(status().isOk()).andExpect(content().string(containsString("No parent")));
		mockMvc.perform(get("/brute/8")).andExpect(status().isOk())
				.andExpect(content().string(containsString("12 fundamental, 92 in total")));
		mockMvc.perform(get("/solve/8")).andExpect(status().isOk())
				.andExpect(content().string(containsString("12 fundamental, 92 in total")));
	}

	@Test
	public void rejectsSizesOutOfRange() throws Exception {

		for (String path : new String[] { "/brute/0", "/brute/10", "/solve/0", "/solve/13" })
			mockMvc.perform(get(path)).andExpect(status().isBadRequest());
	}

}
