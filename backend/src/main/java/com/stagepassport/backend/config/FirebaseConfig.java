package com.stagepassport.backend.config;

import com.google.auth.oauth2.GoogleCredentials;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

@Configuration
public class FirebaseConfig {

    @Value("${firebase.service-account-json:}")
    private String serviceAccountJson;

    @Value("${firebase.service-account-path}")
    private String serviceAccountPath;

    @PostConstruct
    public void initializeFirebase() throws Exception {
        if (!FirebaseApp.getApps().isEmpty()) {
            return;
        }

        if (serviceAccountJson != null && !serviceAccountJson.isBlank()) {
            try (InputStream serviceAccount = new ByteArrayInputStream(serviceAccountJson.getBytes(StandardCharsets.UTF_8))) {
                initializeFirebase(serviceAccount);
            }
            return;
        }

        File serviceAccountFile = new File(serviceAccountPath);

        if (!serviceAccountFile.exists()) {
            System.err.println(
                    "Firebase service account was not provided. Set FIREBASE_SERVICE_ACCOUNT_JSON or place a local file at " +
                            serviceAccountPath +
                            ". Firebase-protected API routes will reject requests until credentials are configured."
            );
            return;
        }

        try (FileInputStream serviceAccount = new FileInputStream(serviceAccountPath)) {
            initializeFirebase(serviceAccount);
        }
    }

    private void initializeFirebase(InputStream serviceAccount) throws Exception {
        FirebaseOptions options = FirebaseOptions.builder()
                .setCredentials(GoogleCredentials.fromStream(serviceAccount))
                .build();

        FirebaseApp.initializeApp(options);
    }
}
