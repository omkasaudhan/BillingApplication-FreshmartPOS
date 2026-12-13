package com.freshmart.pos.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

/**
 * HTTP RestClient communicating with the FreshMart Admin Backend (:8082).
 */
@Configuration
public class AdminRestClientConfig {

    @Bean
    public RestClient adminBackendRestClient(
        @Value("${freshmart.admin.base-url:http://localhost:8082}") String adminBaseUrl
    ) {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(15000);
        factory.setReadTimeout(30000);
        return RestClient.builder()
            .baseUrl(adminBaseUrl)
            .requestFactory(factory)
            .build();
    }
}
