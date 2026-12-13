package com.freshmart.admin.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

@Configuration
public class RestClientConfig {

    @Bean
    public RestClient clientPosRestClient(
        @Value("${freshmart.client.base-url:http://localhost:8081}") String clientBaseUrl
    ) {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(15000);
        factory.setReadTimeout(30000);
        return RestClient.builder()
            .baseUrl(clientBaseUrl)
            .requestFactory(factory)
            .build();
    }
}
