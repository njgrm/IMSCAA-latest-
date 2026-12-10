import Constants from 'expo-constants';

/** Version comes from app.json so the About screens never go stale again. */
export const APP_VERSION = Constants.expoConfig?.version ?? '1.2.0';

export const APP_NAME = 'IMSCCA Mobile';

export const APP_VERSION_LABEL = `${APP_NAME} · v${APP_VERSION}`;

export const APP_ABOUT_LINE = `Version ${APP_VERSION} · Expo SDK 58 · React Native 0.88`;
