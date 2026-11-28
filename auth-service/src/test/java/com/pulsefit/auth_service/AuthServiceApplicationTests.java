package com.pulsefit.auth_service;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpHeaders;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest
class AuthServiceApplicationTests {

	@Test
	void contextLoads() {
	}

	@Test
	void loginAllowsPreflightRequestsFromLocalFrontend() throws Exception {
		CorsConfigurationSource source = new SecurityConfig().corsConfigurationSource();
		MockHttpServletRequest request = new MockHttpServletRequest(HttpMethod.OPTIONS.name(), "/login");
		request.addHeader(HttpHeaders.ORIGIN, "http://127.0.0.1:5500");

		CorsConfiguration configuration = source.getCorsConfiguration(request);

		assertNotNull(configuration);
		assertEquals("http://127.0.0.1:5500", configuration.checkOrigin("http://127.0.0.1:5500"));
		assertTrue(configuration.getAllowedMethods().contains(HttpMethod.POST.name()));
		assertTrue(configuration.getAllowedMethods().contains(HttpMethod.OPTIONS.name()));
		assertTrue(configuration.checkHeaders(List.of("content-type")).contains("content-type"));
	}

}
