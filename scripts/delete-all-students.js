/**
 * HARD DELETE ALL STUDENT USERS
 * 
 * This script permanently removes all student users from:
 *   1. Firestore  → "users" collection (documents with role === "STUDENT")
 *   2. Firebase Auth → the corresponding Auth account (by doc ID = UID)
 *
 * Usage:
 *   node scripts/delete-all-students.js
 *
 * ⚠️  THIS IS IRREVERSIBLE. Double-check before running.
 */

const admin = require("firebase-admin");
const path = require("path");

// ── Load env vars from .env ──────────────────────────────────────
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

// ── Initialise Firebase Admin ────────────────────────────────────
if (!admin.apps.length) {
    admin.initializeApp({
        credential: admin.credential.cert({
            projectId: process.env.FIREBASE_PROJECT_ID,
            clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
            privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
        }),
    });
}

const db = admin.firestore();
const auth = admin.auth();

async function deleteAllStudents() {
    console.log("\n🔍  Querying Firestore for all STUDENT users...\n");

    const snapshot = await db
        .collection("users")
        .where("role", "==", "STUDENT")
        .get();

    if (snapshot.empty) {
        console.log("✅  No student users found. Nothing to delete.");
        return;
    }

    console.log(`⚠️   Found ${snapshot.size} student user(s). Starting hard delete...\n`);

    let successCount = 0;
    let authFailCount = 0;
    let firestoreFailCount = 0;

    for (const doc of snapshot.docs) {
        const data = doc.data();
        const uid = doc.id;
        const name = data.name || "Unknown";
        const email = data.email || "N/A";

        process.stdout.write(`  → Deleting "${name}" (${email}) [${uid}] ... `);

        // 1. Delete from Firebase Auth
        try {
            await auth.deleteUser(uid);
        } catch (authErr) {
            if (authErr.code === "auth/user-not-found") {
                process.stdout.write("[Auth: not found, skipping] ");
            } else {
                process.stdout.write(`[Auth ERROR: ${authErr.message}] `);
                authFailCount++;
            }
        }

        // 2. Delete Firestore document
        try {
            await doc.ref.delete();
            successCount++;
            console.log("✅ DONE");
        } catch (fsErr) {
            firestoreFailCount++;
            console.log(`❌ Firestore ERROR: ${fsErr.message}`);
        }
    }

    console.log("\n────────────────────────────────────────");
    console.log(`  Total found:            ${snapshot.size}`);
    console.log(`  Successfully deleted:   ${successCount}`);
    console.log(`  Auth failures:          ${authFailCount}`);
    console.log(`  Firestore failures:     ${firestoreFailCount}`);
    console.log("────────────────────────────────────────\n");
}

deleteAllStudents()
    .then(() => {
        console.log("🏁  Script finished.\n");
        process.exit(0);
    })
    .catch((err) => {
        console.error("💥  Fatal error:", err);
        process.exit(1);
    });
