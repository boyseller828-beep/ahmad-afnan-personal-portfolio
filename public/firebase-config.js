/* =========================================
   SELLER BOY - FIREBASE CONFIGURATION
   ========================================= */

// NOTE: Replace these placeholders with your actual Firebase project settings.
// You can get this from the Firebase Console (Settings -> Project Settings).
// For Vercel Deployment, set these as Environment Variables (e.g., SITE_FIREBASE_API_KEY).
const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "seller-boy-app.firebaseapp.com",
    projectId: "seller-boy-app",
    storageBucket: "seller-boy-app.appspot.com",
    messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
    appId: "YOUR_APP_ID"
};

// Initialize Firebase
let app, auth, db, storage;

try {
    // If we have actual keys, initialize
    if (firebaseConfig.apiKey !== "YOUR_API_KEY") {
        app = firebase.initializeApp(firebaseConfig);
        auth = firebase.auth();
        db = firebase.firestore();
        storage = firebase.storage();
        console.log("Firebase initialized successfully.");
    } else {
        console.warn("Firebase config not found. Using Mock Logic for demo.");
        // We will provide a Mock API in app.js for zero-setup demo
    }
} catch (error) {
    console.error("Firebase initialization failed:", error);
}

// Global reference for other scripts
window.sb_firebase = { app, auth, db, storage };
