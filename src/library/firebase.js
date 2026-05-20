import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";


const firebaseConfig = {
  apiKey: "AIzaSyDzzqoUdqx_v4uZdcSx15ccNhtCz8K-bDw",
  authDomain: "journalflow-admin.firebaseapp.com",
  projectId: "journalflow-admin",
  storageBucket: "journalflow-admin.firebasestorage.app",
  messagingSenderId: "525860073565",
  appId: "1:525860073565:web:0377d61c911805a2565db4"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);