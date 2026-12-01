package com.jobhub.jobhub.scheduler;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

@Component
public class KeepAliveScheduler {

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    @Value("${RAILWAY_PUBLIC_DOMAIN:}")
    private String railwayPublicDomain;

    @Value("${APP_KEEPALIVE_URL:}")
    private String customKeepAliveUrl;

    // Self-ping backend every 2 minutes (120,000 ms) when public domain is configured
    @Scheduled(fixedRate = 120000, initialDelay = 15000)
    public void keepAliveSelfPing() {
        String targetUrl = (customKeepAliveUrl != null && !customKeepAliveUrl.isBlank())
                ? customKeepAliveUrl
                : (railwayPublicDomain != null && !railwayPublicDomain.isBlank()
                    ? "https://" + railwayPublicDomain + "/api/home/ping"
                    : "");

        if (targetUrl.isBlank()) {
            return;
        }

        try {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(targetUrl))
                    .timeout(Duration.ofSeconds(10))
                    .GET()
                    .build();
            httpClient.sendAsync(request, HttpResponse.BodyHandlers.discarding());
        } catch (Exception e) {
            // Ignore background self-ping exceptions silently
        }
    }
}
