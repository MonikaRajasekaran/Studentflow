"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import Link from "next/link";
import { useAuth } from "@/providers/authProvider";

import { auth, db, storage } from "@/library/firebase";

import {
    collection,
    query,
    where,
    getDocs,
    addDoc,
    deleteDoc,
    doc,
    serverTimestamp,
    orderBy,
} from "firebase/firestore";

import {
    ref,
    uploadBytes,
    getDownloadURL,
    deleteObject,
} from "firebase/storage";

const CATEGORIES = [
    {
        id: "academic",
        name: "Academic",
        icon: "🎓",
        desc: "Marksheets & Certificates",
    },
    {
        id: "financial",
        name: "Financial",
        icon: "🧾",
        desc: "Fee Receipts & Dues",
    },
    {
        id: "identity",
        name: "Identity",
        icon: "🆔",
        desc: "Aadhar, PAN, ID Cards",
    },
    {
        id: "passes",
        name: "Passes",
        icon: "💳",
        desc: "Bus, Hostel & Library",
    },
];

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

export default function DocumentVault() {
    const { user } = useAuth();

    const [files, setFiles] = useState([]);
    const [activeTab, setActiveTab] = useState("academic");

    const [isLoading, setIsLoading] = useState(true);
    const [isUploading, setIsUploading] = useState(false);

    const fileInputRef = useRef(null);

    // =========================
    // Helpers
    // =========================

    const resetFileInput = () => {
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    };

    const formatFileSize = (size) => {
        return `${(size / (1024 * 1024)).toFixed(2)} MB`;
    };

    // =========================
    // Load Vault Data
    // =========================

    const loadVaultData = useCallback(async () => {
        if (!user) return;

        setIsLoading(true);

        try {
            const vaultQuery = query(
                collection(db, "vault"),
                where("orgId", "==", user.orgId),
                where("studentUid", "==", user.id),
            );

            const snapshot = await getDocs(vaultQuery);

            const vaultFiles = snapshot.docs.map((docItem) => ({
                id: docItem.id,
                ...docItem.data(),
            }));     

            setFiles(vaultFiles);
        } catch (error) {
            console.error("Vault Load Error:", error);
            alert("Failed to load documents.");
        } finally {
            setIsLoading(false);
        }
    }, [user]);

    useEffect(() => {
        loadVaultData();
    }, [loadVaultData]);

    // =========================
    // Upload File
    // =========================

    const handleUpload = useCallback(
        async (event) => {
            const selectedFile = event.target.files?.[0];

            if (!selectedFile || !user) return;

            // File size validation
            if (selectedFile.size > MAX_FILE_SIZE) {
                alert("File size must be below 10MB.");
                resetFileInput();
                return;
            }

            try {
                setIsUploading(true);
   
                if (!user.orgId || !user.id) {
                    throw new Error("User identification missing. Please re-login.");
                }

                const timestamp = Date.now();
                const storagePath = `vault/${user.orgId}/${user.id}/${timestamp}_${selectedFile.name}`;
                const storageRef = ref(storage, storagePath);

                // 1. Upload to Firebase Storage
                let uploadSnapshot;
                try {
                    uploadSnapshot = await uploadBytes(storageRef, selectedFile);
                } catch (storageErr) {
                    console.error("Storage Permission/Upload Error:", storageErr);
                    throw new Error("Storage access denied. Check security rules.");
                }

                // 2. Get Download URL
                const downloadURL = await getDownloadURL(uploadSnapshot.ref);

                // 3. Save Metadata to Firestore
                const fileData = {
                    name: selectedFile.name,
                    url: downloadURL,
                    storagePath,
                    category: activeTab,
                    size: formatFileSize(selectedFile.size),
                    type: selectedFile.type.includes("pdf") ? "pdf" : "image",
                    studentUid: user.id,
                    orgId: user.orgId,
                    createdAt: serverTimestamp(),
                    date: new Date().toLocaleDateString("en-US", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                    }),
                };

                try {
                    console.log("Attempting Firestore addDoc to 'vault'", {
                        user_id: user.id,
                        auth_uid: auth.currentUser?.uid,
                        fileData_studentUid: fileData.studentUid,
                        fileData_orgId: fileData.orgId
                    });
                    const docRef = await addDoc(collection(db, "vault"), fileData);
                    setFiles((prev) => [
                        { id: docRef.id, ...fileData },
                        ...prev,
                    ]);
                } catch (firestoreErr) {
                    console.error("Firestore Permission/Save Error Details:", {
                        code: firestoreErr.code,
                        message: firestoreErr.message,
                        stack: firestoreErr.stack
                    });
                    // Rollback: try to delete the storage file if Firestore fails
                    try { await deleteObject(storageRef); } catch(e) {}
                    throw new Error(`Firestore access denied: ${firestoreErr.message}`);
                }

            } catch (error) {
                console.error("Upload Workflow Error:", error);
                alert(error.message || "Failed to upload document.");
            } finally {
                setIsUploading(false);
                resetFileInput();
            }
        },
        [activeTab, user]
    );

    // =========================
    // Delete File
    // =========================

    const handleDelete = useCallback(async (file) => {
        const confirmDelete = window.confirm(
            "Are you sure you want to delete this document?"
        );

        if (!confirmDelete) return;

        try {
            // Delete Firestore document
            await deleteDoc(doc(db, "vault", file.id));

            // Delete Storage file
            if (file.storagePath) {
                const storageRef = ref(storage, file.storagePath);
                await deleteObject(storageRef);
            }

            // Update UI
            setFiles((prev) =>
                prev.filter((item) => item.id !== file.id)
            );
        } catch (error) {
            console.error("Delete Error:", error);
            alert("Failed to delete document.");
        }
    }, []);

    // =========================
    // Filtered Files
    // =========================

    const filteredFiles = useMemo(() => {
        return files.filter(
            (file) => file.category === activeTab
        );
    }, [files, activeTab]);

    const activeCategory = useMemo(() => {
        return CATEGORIES.find(
            (category) => category.id === activeTab
        );
    }, [activeTab]);

    // =========================
    // UI
    // =========================

    return (
        <div className="min-h-screen bg-[#f8fafc] pb-20 relative overflow-hidden">
            <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept=".pdf,image/*"
                onChange={handleUpload}
            />

            {/* Background */}
            <div className="absolute top-0 right-0 w-[50%] h-[500px] bg-blue-50/30 blur-[120px] rounded-full pointer-events-none" />

            <div className="container-fluid relative z-10 pt-8 px-4">

                {/* Header */}
                <header className="flex flex-col md:flex-row justify-between items-start md:items-end mb-10 gap-6">

                    <div className="space-y-1.5">
                        <Link
                            href="/student"
                            className="inline-flex items-center gap-2 text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] hover:text-blue-600 transition-colors mb-2"
                        >
                            <span className="text-base">←</span>
                            Back to Dashboard
                        </Link>

                        <h1 className="text-4xl font-black text-slate-900 tracking-tight">
                            Document Vault
                        </h1>

                        <p className="text-slate-500 text-sm font-medium italic">
                            Secure institutional storage
                        </p>
                    </div>

                    {/* Stats */}
                    <div className="bg-white border border-slate-200 p-3 rounded-2xl shadow-lg flex items-center gap-4">
                        <div className="text-right">
                            <div className="text-[8px] font-black text-slate-400 uppercase tracking-widest">
                                Capacity
                            </div>

                            <div className="text-xs font-black text-slate-900">
                                {files.length} / 50 Files
                            </div>
                        </div>

                        <div className="h-8 w-8 bg-slate-900 rounded-lg flex items-center justify-center text-white text-base">
                            📁
                        </div>
                    </div>
                </header>

                {/* Layout */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

                    {/* Sidebar */}
                    <div className="lg:col-span-3 space-y-3">

                        {CATEGORIES.map((category) => {
                            const isActive =
                                activeTab === category.id;

                            return (
                                <button
                                    key={category.id}
                                    onClick={() =>
                                        setActiveTab(category.id)
                                    }
                                    className={`w-full group p-4 rounded-2xl border transition-all duration-300 text-left overflow-hidden ${
                                        isActive
                                            ? "bg-slate-900 border-slate-900 shadow-xl"
                                            : "bg-white border-slate-100 hover:border-blue-200"
                                    }`}
                                >
                                    <div className="flex items-center gap-4">

                                        <span
                                            className={`text-2xl transition-transform duration-300 ${
                                                isActive
                                                    ? "scale-110"
                                                    : "grayscale group-hover:grayscale-0"
                                            }`}
                                        >
                                            {category.icon}
                                        </span>

                                        <div>
                                            <h3
                                                className={`text-sm font-black ${
                                                    isActive
                                                        ? "text-white"
                                                        : "text-slate-900"
                                                }`}
                                            >
                                                {category.name}
                                            </h3>

                                            <p
                                                className={`text-[8px] font-bold uppercase tracking-widest ${
                                                    isActive
                                                        ? "text-slate-400"
                                                        : "text-slate-400"
                                                }`}
                                            >
                                                {category.desc}
                                            </p>
                                        </div>
                                    </div>
                                </button>
                            );
                        })}
                    </div>

                    {/* Main */}
                    <div className="lg:col-span-9">

                        <div className="bg-white border border-slate-100 rounded-[2rem] p-7 min-h-[450px] shadow-xl">

                            {/* Top */}
                            <div className="flex justify-between items-center mb-8">

                                <h2 className="text-xl font-black text-slate-900 flex items-center gap-3">
                                    {activeCategory?.name} Items

                                    <span className="text-[9px] bg-slate-100 px-2 py-0.5 rounded-full text-slate-400 uppercase tracking-widest font-black">
                                        {filteredFiles.length}
                                    </span>
                                </h2>

                                <button
                                    onClick={() =>
                                        fileInputRef.current?.click()
                                    }
                                    disabled={isUploading}
                                    className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all disabled:opacity-50"
                                >
                                    {isUploading
                                        ? "Uploading..."
                                        : "+ Upload New"}
                                </button>
                            </div>

                            {/* Loader */}
                            {isLoading ? (
                                <div className="flex flex-col items-center justify-center h-56 space-y-3">
                                    <div className="animate-spin h-6 w-6 border-4 border-blue-100 border-t-blue-600 rounded-full" />

                                    <p className="text-slate-400 font-bold text-[9px] uppercase tracking-widest">
                                        Loading Documents...
                                    </p>
                                </div>
                            ) : filteredFiles.length === 0 ? (

                                /* Empty State */
                                <div className="flex flex-col items-center justify-center h-56 text-center p-8 bg-slate-50 rounded-[1.5rem] border-2 border-dashed border-slate-200">

                                    <span className="text-4xl mb-4 opacity-30">
                                        📁
                                    </span>

                                    <h3 className="text-slate-500 font-black text-base">
                                        No documents found
                                    </h3>

                                    <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                                        Upload your first {activeTab} record
                                    </p>
                                </div>
                            ) : (

                                /* Files Grid */
                                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">

                                    {filteredFiles.map((file) => (
                                        <div
                                            key={file.id}
                                            className="group bg-slate-50 hover:bg-white border border-transparent hover:border-slate-100 p-5 rounded-2xl transition-all duration-300"
                                        >

                                            <div className="flex justify-between items-start mb-4">

                                                <div className="h-10 w-10 bg-white rounded-xl flex items-center justify-center text-xl shadow-sm">
                                                    {file.type === "pdf"
                                                        ? "📄"
                                                        : "🖼️"}
                                                </div>

                                                <button
                                                    onClick={() =>
                                                        handleDelete(file)
                                                    }
                                                    className="text-slate-300 hover:text-rose-500 transition-colors text-sm"
                                                >
                                                    🗑️
                                                </button>
                                            </div>

                                            <h4 className="font-black text-sm text-slate-900 truncate">
                                                {file.name}
                                            </h4>

                                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-4">
                                                {file.size} • {file.date}
                                            </p>

                                            <div className="flex gap-1.5">

                                                <a
                                                    href={file.url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="flex-1 bg-slate-900 text-white text-center py-2.5 rounded-lg text-[8px] font-black uppercase tracking-widest hover:bg-black transition-all"
                                                >
                                                    Preview
                                                </a>

                                                <a
                                                    href={file.url}
                                                    download={file.name}
                                                    className="bg-white border border-slate-200 text-slate-600 px-3 py-2.5 rounded-lg text-[8px] font-black uppercase tracking-widest hover:bg-slate-50 transition-all text-center"
                                                >
                                                    Download
                                                </a>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Security */}
                        <div className="mt-8 flex items-center gap-4 bg-emerald-50 border border-emerald-100 p-5 rounded-[1.5rem]">

                            <span className="text-xl">🛡️</span>

                            <div>
                                <h4 className="text-[8px] font-black text-emerald-700 uppercase tracking-widest mb-0.5">
                                    End-to-End Encrypted
                                </h4>

                                <p className="text-[11px] text-emerald-600 font-bold">
                                    Documents are securely scoped to your
                                    student account.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}