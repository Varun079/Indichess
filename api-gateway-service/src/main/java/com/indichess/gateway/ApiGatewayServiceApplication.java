package com.indichess.gateway;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.web.reactive.config.EnableWebFlux;

@SpringBootApplication
public class ApiGatewayServiceApplication {

	public static void main(String[] args) {

		SpringApplication.run(ApiGatewayServiceApplication.class, args);
	}

}
