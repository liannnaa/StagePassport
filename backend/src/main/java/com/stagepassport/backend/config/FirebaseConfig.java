package com.stagepassport.backend.config;

import com.google.auth.oauth2.GoogleCredentials;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;

import java.io.File;
import java.io.FileInputStream;

@Configuration
public class FirebaseConfig {

    @Value("${firebase.service-account-path}")
    private String serviceAccountPath;

    @PostConstruct
    public void initializeFirebase() throws Exception {
        if (FirebaseApp.getApps().isEmpty()) {
            File serviceAccountFile = new File(serviceAccountPath);

            if (!serviceAccountFile.exists()) {
                System.err.println(
                        "Firebase service account not found at " + serviceAccountPath +
                                ". Firebase-protected API routes will reject requests until credentials are configured."
                );
                return;
            }

            try (FileInputStream serviceAccount = new FileInputStream(serviceAccountPath)) {
                FirebaseOptions options = FirebaseOptions.builder()
                        .setCredentials(GoogleCredentials.fromStream(serviceAccount))
                        .build();

                FirebaseApp.initializeApp(options);
            }
        }
    }
}
