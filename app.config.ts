import 'dotenv/config';

const PRODUCTION_FIREBASE_PROJECT = 'stage-passport';

const appEnv = process.env.APP_ENV === 'production' ? 'production' : 'development';
const firebaseProjectId = process.env.FIREBASE_PROJECT_ID;
const usesProductionFirebase = firebaseProjectId === PRODUCTION_FIREBASE_PROJECT;

// EAS reads this config once before loading its variables, so a missing project is allowed.
if (firebaseProjectId) {
  if (appEnv === 'production' && !usesProductionFirebase) {
    throw new Error(
      `Production builds must use the ${PRODUCTION_FIREBASE_PROJECT} Firebase project, not ${firebaseProjectId}. See docs/environments.md.`
    );
  }

  if (
    appEnv === 'development' &&
    usesProductionFirebase &&
    process.env.ALLOW_PRODUCTION_FIREBASE !== '1'
  ) {
    throw new Error(
      `Only production builds can use the ${PRODUCTION_FIREBASE_PROJECT} Firebase project. See docs/environments.md.`
    );
  }
}

export default {
  expo: {
    name: 'StagePassport',
    slug: 'StagePassport',
    version: '1.2.0',
    orientation: 'portrait',
    icon: './assets/icon.png',
    userInterfaceStyle: 'dark',
    splash: {
      image: './assets/icon.png',
      resizeMode: 'contain',
      backgroundColor: '#ffffff',
    },
    ios: {
      supportsTablet: true,
      bundleIdentifier: 'com.liannaa.stagepassport',
      infoPlist: {
        ITSAppUsesNonExemptEncryption: false
      }
    },
    android: {
      package: 'com.liannaa.stagepassport',
      adaptiveIcon: {
        backgroundColor: '#E6F4FE',
        foregroundImage: './assets/icon.png',
        backgroundImage: './assets/icon.png',
        monochromeImage: './assets/icon.png',
      },
      predictiveBackGestureEnabled: false,
    },
    web: {
      favicon: './assets/icon.png',
    },
    plugins: [
      '@react-native-community/datetimepicker',
      [
        'expo-build-properties',
        {
          ios: {
            useFrameworks: 'static',
          },
        },
      ],
    ],
    extra: {
      eas: {
        projectId: '50a0cf70-17b1-4829-8e76-127fdf0da0f8',
      },
      appEnv,
      firebaseApiKey: process.env.FIREBASE_API_KEY,
      firebaseAuthDomain: process.env.FIREBASE_AUTH_DOMAIN,
      firebaseProjectId,
      firebaseStorageBucket: process.env.FIREBASE_STORAGE_BUCKET,
      firebaseMessagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID,
      firebaseAppId: process.env.FIREBASE_APP_ID,
      firebaseMeasurementId: process.env.FIREBASE_MEASUREMENT_ID,
      googleWebClientId: process.env.GOOGLE_WEB_CLIENT_ID,
    },
  },
};