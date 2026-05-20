"use client";

import { useState } from "react";
import { useAuth } from "@/providers/authProvider";
import { handleGlobalError } from "@/providers/ErrorProvider";
import { db } from "@/library/firebase";
import { collection, getDocs, limit, query } from "firebase/firestore";
import Link from "next/link";

/**
 * Buggy component used to test the Error Boundary
 */
function BuggyComponent() {
  throw new Error("Simulated UI Crash for Testing Error Boundary");
  return null;
}

export default function DiagnosticsPage() {
  const { user, loading } = useAuth();
  const [triggerCrash, setTriggerCrash] = useState(false);
  const [testResult, setTestResult] = useState("");
  const [isTesting, setIsTesting] = useState(false);

  const testFirestore = async () => {
    setIsTesting(true);
    setTestResult("Initializing Security Test...");
    try {
      // Attempt to read a collection that might be restricted
      const q = query(collection(db, "vault"), limit(1));
      await getDocs(q);
      setTestResult("✅ Firestore Read Success: You have access to vault records.");
    } catch (err) {
      setTestResult(`❌ Firestore Access Denied: ${err.message}`);
    } finally {
      setIsTesting(false);
    }
  };

  const testGlobalError = () => {
    handleGlobalError(new Error("Simulated API Error"), "This is a manual test of the notification system.");
  };

  if (triggerCrash) {
    return <BuggyComponent />;
  }

  return (
    <div className="min-h-screen bg-slate-50 p-10 font-sans">
      <div className="max-w-4xl mx-auto">
        <header className="mb-12">
          <Link href="/" className="text-blue-600 text-xs font-black uppercase tracking-widest mb-4 inline-block hover:underline">
            ← Back to App
          </Link>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight">System Diagnostics</h1>
          <p className="text-slate-500 font-medium italic mt-2">Flow Testing & Validation Environment</p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          
          {/* Auth Flow Card */}
          <section className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
            <h2 className="text-xl font-black text-slate-900 mb-6 flex items-center gap-2">
              <span className="h-2 w-2 bg-blue-500 rounded-full"></span>
              Identity Flow
            </h2>
            <div className="space-y-4">
              <div className="p-4 bg-slate-50 rounded-2xl">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Status</p>
                <p className="text-sm font-bold text-slate-700">{loading ? "Synchronizing..." : "Active Session"}</p>
              </div>
              <div className="p-4 bg-slate-50 rounded-2xl">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Assigned Role</p>
                <p className="text-sm font-black text-blue-600">{user?.role || "GUEST"}</p>
              </div>
              <div className="p-4 bg-slate-50 rounded-2xl">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Organization ID</p>
                <p className="text-sm font-bold text-slate-700 font-mono">{user?.orgId || "N/A"}</p>
              </div>
            </div>
          </section>

          {/* Error Handling Flow */}
          <section className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
            <h2 className="text-xl font-black text-slate-900 mb-6 flex items-center gap-2">
              <span className="h-2 w-2 bg-rose-500 rounded-full"></span>
              Fault Tolerance
            </h2>
            <div className="space-y-4">
              <button 
                onClick={() => setTriggerCrash(true)}
                className="w-full text-left p-5 rounded-2xl border border-slate-100 hover:border-rose-200 transition-all group"
              >
                <h3 className="font-bold text-slate-900 group-hover:text-rose-600">Trigger UI Crash</h3>
                <p className="text-xs text-slate-400 mt-1">Tests the React Error Boundary fallback UI.</p>
              </button>

              <button 
                onClick={testGlobalError}
                className="w-full text-left p-5 rounded-2xl border border-slate-100 hover:border-blue-200 transition-all group"
              >
                <h3 className="font-bold text-slate-900 group-hover:text-blue-600">Test Notification</h3>
                <p className="text-xs text-slate-400 mt-1">Tests the Global Error Handler & Notiflix.</p>
              </button>
            </div>
          </section>

          {/* Security Rule Validation */}
          <section className="md:col-span-2 bg-slate-900 p-10 rounded-[2.5rem] text-white shadow-2xl relative overflow-hidden">
             <div className="absolute top-0 right-0 p-10 opacity-10 text-8xl">🛡️</div>
             <div className="relative z-10">
                <h2 className="text-2xl font-black mb-2">Firestore Permission Test</h2>
                <p className="text-slate-400 text-sm mb-8 max-w-md">Validate that your current role matches the security rules defined in firestore.rules.</p>
                
                <div className="flex flex-col md:flex-row items-center gap-6">
                  <button 
                    onClick={testFirestore}
                    disabled={isTesting}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 rounded-2xl font-black uppercase tracking-widest text-xs transition-all disabled:opacity-50"
                  >
                    {isTesting ? "Testing..." : "Verify Rules"}
                  </button>
                  
                  <div className={`flex-1 p-4 rounded-2xl border ${testResult ? 'bg-white/5 border-white/10' : 'border-transparent'}`}>
                    <p className="text-sm font-bold">{testResult || "Click 'Verify Rules' to begin security check."}</p>
                  </div>
                </div>
             </div>
          </section>

        </div>

        <footer className="mt-12 text-center text-slate-400 text-[10px] font-bold uppercase tracking-widest">
           CampusFlow Debug Tool v1.0 • For Internal Testing Only
        </footer>
      </div>
    </div>
  );
}
