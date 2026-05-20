import {
    signInWithEmailAndPassword,
    signOut
}
    from "firebase/auth";

import {
    doc,
    getDoc
}
    from "firebase/firestore";

import {
    auth,
    db
}
    from "@/library/firebase";


export async function login(
    email,
    password
) {

    const userCredential =
        await signInWithEmailAndPassword(
            auth,
            email,
            password
        );

    const uid =
        userCredential.user.uid;


    const userDoc =
        await getDoc(
            doc(
                db,
                "users",
                uid
            )
        );

    return userDoc.data();

}


export async function logout() {

    await signOut(auth);

}