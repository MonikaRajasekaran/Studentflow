import {
    collection,
    addDoc,
    getDocs
}
    from "firebase/firestore";

import { db }
    from "@/library/firebase";


export async function addOrganization(
    data
) {

    await addDoc(
        collection(
            db,
            "organizations"
        ),
        data
    );

}


export async function getOrganizations() {

    const snap =
        await getDocs(
            collection(
                db,
                "organizations"
            )
        );

    return snap.docs.map(
        d => ({
            id: d.id,
            ...d.data()
        })
    );

}