"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "@/library/firebase";
import { logout as firebaseLogout } from "@/services/auth.service";


const AuthContext =
    createContext();

export function AuthProvider(
    { children }
) {
    const [user, setUser] =
        useState(null);
    const [loading, setLoading] =
        useState(true);

    const logout = async () => {
        setLoading(true);
        await firebaseLogout();
        setUser(null);
        setLoading(false);
    };

    useEffect(() => {
        const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
            if (firebaseUser) {
                try {
                    const userRef = doc(db, "users", firebaseUser.uid);
                    const snap = await getDoc(userRef);
                    if (snap.exists()) {
                        setUser({
                            uid: firebaseUser.uid,
                            id: firebaseUser.uid, // alias so user.id and user.uid both work
                            ...snap.data()
                        });
                    } else {
                        console.error("User profile document not found!");
                        setUser({ uid: firebaseUser.uid });
                    }
                } catch (error) {
                    console.error("Error fetching user session data:", error);
                    setUser(null);
                }
            } else {
                setUser(null);
            }
            setLoading(false);
        });

        return () => unsub();

    }, []);

    return (
        <AuthContext.Provider
            value={{
                user,
                loading,
                logout
            }}
        >
            {children}
        </AuthContext.Provider>
    )
}

export function useAuth() {

    return useContext(
        AuthContext
    );

}