"use client";

import { useState, useEffect } from "react";
import { addOrganization, getOrganizations } from "@/services/organization.service";
import { useAuth } from "@/providers/authProvider";
import Link from "next/link";
import Notiflix from "notiflix";
import {
    LuBuilding2,
    LuPlus,
    LuSettings,
    LuMail,
    LuPhone,
    LuMapPin,
    LuUser,
    LuCircleCheck,
    LuActivity,
    LuDatabase,
    LuShieldCheck,
    LuTarget,
    LuFingerprint,
    LuGlobe,
    LuBriefcase,
    LuLock,
    LuChevronDown
} from "react-icons/lu";

export default function Organizations() {
    const { user, loading: authLoading } = useAuth();
    const [form, setForm] = useState({
        name: "",
        orgId: "",
        code: "",
        type: "college",
        email: "",
        phone: "",
        address: "",
        principalName: "",
        attendanceThreshold: 75,
        workingDays: 6,
        timezone: "Asia/Kolkata"
    });

    const [orgs, setOrgs] = useState([]);
    const [isSubmitting, setIsSubmitting] = useState(false);

    async function load() {
        if (!user || user.role !== "SUPERADMIN") return;
        setOrgs(await getOrganizations());
    }

    useEffect(() => {
        if (!authLoading && user) {
            load();
        }
    }, [user, authLoading]);

    function handleChange(e) {
        setForm({
            ...form,
            [e.target.name]: e.target.value
        });
    }

    async function save() {
        if (!form.orgId) {
            Notiflix.Notify.warning("Identification Required: Please provide a unique Organization ID.");
            return;
        }

        setIsSubmitting(true);
        try {
            await addOrganization({
                ...form,
                status: "active",
                createdAt: new Date()
            });

            Notiflix.Notify.success("Institutional Ecosystem Provisioned Successfully!");

            setForm({
                name: "",
                orgId: "",
                code: "",
                type: "college",
                email: "",
                phone: "",
                address: "",
                principalName: "",
                attendanceThreshold: 75,
                workingDays: 6,
                timezone: "Asia/Kolkata"
            });

            load();
        } catch (error) {
            Notiflix.Notify.failure("Provisioning Error: " + error.message);
        } finally {
            setIsSubmitting(false);
        }
    }


    if (authLoading) return (
        <div className="p-40 text-center flex flex-col items-center gap-6">
            <LuActivity className="h-10 w-10 text-blue-600 animate-spin" />
            <p className="font-black text-slate-500 uppercase tracking-[0.3em] text-[10px] animate-pulse">Authenticating Portal Access...</p>
        </div>
    );
    if (!user || user.role !== "SUPERADMIN") return (
        <div className="p-40 text-center flex flex-col items-center gap-6">
            <div className="bg-rose-50 h-20 w-20 rounded-[2rem] flex items-center justify-center">
                <LuLock className="h-10 w-10 text-rose-500" />
            </div>
            <p className="font-black text-rose-500 uppercase tracking-[0.3em] text-[10px]">Restricted Domain: Super Administrators Only</p>
        </div>
    );

    return (
        <div className="container max-w-[90rem] mx-auto px-6 py-12 pb-32">
            <header className="mb-16 flex flex-col md:flex-row justify-between items-start md:items-end gap-10 animate-in fade-in slide-in-from-top-6 duration-1000">
                <div className="space-y-3">
                    <div className="flex items-center gap-5">
                        <div className="bg-blue-600 h-12 w-12 rounded-[1.5rem] flex items-center justify-center shadow-xl shadow-blue-200">
                            <LuBuilding2 className="h-6 w-6 text-white" />
                        </div>
                        <h1 className="text-6xl font-black text-slate-900 tracking-tighter">Campus Ecosystems</h1>
                    </div>
                    <p className="text-slate-500 font-bold italic ml-20 text-lg">Manage institutional profiles and global administrative configurations</p>
                </div>
                <div className="bg-slate-900 text-white py-5 px-8 rounded-3xl flex justify-between items-center shadow-2xl shadow-slate-300 gap-8">
                    <div className="flex flex-col">
                        <span className="text-[8px] font-black uppercase tracking-[0.3em] opacity-40 leading-none mb-1">Provisioned Units</span>
                        <span className="font-black text-3xl tracking-tighter leading-none">{orgs.length}</span>
                    </div>
                    <LuDatabase className="h-6 w-6 text-blue-400 opacity-50" />
                </div>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                {/* Provisioning Form */}
                <aside className="lg:col-span-4 animate-in fade-in slide-in-from-left-8 duration-1000">
                    <div className="bg-white p-10 rounded-[3.5rem] shadow-[0_40px_100px_rgba(0,0,0,0.04)] border border-slate-100/50 relative overflow-hidden group sticky top-12">
                        <LuPlus className="absolute -right-6 -top-6 h-24 w-24 text-blue-500 opacity-5 group-hover:rotate-12 transition-transform duration-700" />
                        <h2 className="text-[10px] font-black text-blue-600 uppercase tracking-[0.3em] mb-10 pb-4 border-b border-slate-50 flex items-center gap-3">
                            <LuTarget className="h-3 w-3" /> Initialize Institution
                        </h2>

                        <div className="space-y-8">
                            <div className="space-y-3">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Display Nomenclature</label>
                                <input name="name" placeholder="MIT Institute of Technology" value={form.name} onChange={handleChange} className="w-full bg-slate-50 border-none rounded-2xl px-6 py-5 text-sm font-black text-slate-800 focus:ring-4 focus:ring-blue-500/10 transition-all outline-none" />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-3">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">System ID</label>
                                    <input name="orgId" placeholder="GCE-01" value={form.orgId} onChange={handleChange} className="w-full bg-slate-50 border-none rounded-2xl px-6 py-5 text-sm font-black text-slate-800 focus:ring-4 focus:ring-blue-500/10 transition-all outline-none" />
                                </div>
                                <div className="space-y-3">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Institution Code</label>
                                    <input name="code" placeholder="MIT-101" value={form.code} onChange={handleChange} className="w-full bg-slate-50 border-none rounded-2xl px-6 py-5 text-sm font-black text-slate-800 focus:ring-4 focus:ring-blue-500/10 transition-all outline-none" />
                                </div>
                            </div>

                            <div className="space-y-3">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Institution Type</label>
                                <div className="relative group">
                                    <select name="type" value={form.type} onChange={handleChange} className="w-full bg-slate-50 border-none rounded-2xl px-6 py-5 text-sm font-black text-slate-800 focus:ring-4 focus:ring-blue-500/10 transition-all appearance-none cursor-pointer outline-none">
                                        <option value="school">K-12 Academy (School)</option>
                                        <option value="college">Higher Education (College)</option>
                                    </select>
                                    <LuChevronDown className="absolute right-6 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300 group-hover:text-blue-500 transition-colors pointer-events-none" />
                                </div>
                            </div>

                            <div className="space-y-3">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Communications</label>
                                <div className="space-y-4">
                                    <div className="relative">
                                        <LuMail className="absolute left-6 top-1/2 -translate-y-1/2 h-4 w-4 text-blue-500/30" />
                                        <input name="email" placeholder="official@institution.edu" value={form.email} onChange={handleChange} className="w-full bg-slate-50 border-none rounded-2xl px-14 py-5 text-sm font-black text-slate-800 focus:ring-4 focus:ring-blue-500/10 transition-all outline-none" />
                                    </div>
                                    <div className="relative">
                                        <LuPhone className="absolute left-6 top-1/2 -translate-y-1/2 h-4 w-4 text-blue-500/30" />
                                        <input name="phone" placeholder="+1 XXXXX XXXXX" value={form.phone} onChange={handleChange} className="w-full bg-slate-50 border-none rounded-2xl px-14 py-5 text-sm font-black text-slate-800 focus:ring-4 focus:ring-blue-500/10 transition-all outline-none" />
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-3">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Head of Institution</label>
                                <div className="relative">
                                    <LuUser className="absolute left-6 top-1/2 -translate-y-1/2 h-4 w-4 text-blue-500/30" />
                                    <input name="principalName" placeholder="Dr. Sarah Mitchell" value={form.principalName} onChange={handleChange} className="w-full bg-slate-50 border-none rounded-2xl px-14 py-5 text-sm font-black text-slate-800 focus:ring-4 focus:ring-blue-500/10 transition-all outline-none" />
                                </div>
                            </div>

                            <button
                                onClick={save}
                                disabled={isSubmitting}
                                className="w-full bg-slate-900 hover:bg-black text-white py-8 rounded-[2.5rem] font-black uppercase tracking-[0.5em] text-[10px] transition-all shadow-2xl shadow-slate-200 disabled:opacity-20 flex items-center justify-center gap-6 group hover:-translate-y-1 active:scale-95"
                            >
                                {isSubmitting ? (
                                    <>
                                        <LuActivity className="h-5 w-5 animate-spin" /> Provisioning...
                                    </>
                                ) : (
                                    <>
                                        <LuCircleCheck className="h-5 w-5 text-blue-400 group-hover:scale-125 transition-transform" /> Create Organization
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </aside>

                {/* Ecosystem Registry */}
                <main className="lg:col-span-8 animate-in fade-in slide-in-from-right-8 duration-1000">
                    <div className="space-y-8">
                        {orgs.length === 0 ? (
                            <div className="text-center py-40 bg-white rounded-[4rem] border-2 border-dashed border-slate-100 shadow-[0_40px_100px_rgba(0,0,0,0.02)]">
                                <div className="flex flex-col items-center gap-8">
                                    <div className="bg-slate-50 h-24 w-24 rounded-[3rem] flex items-center justify-center">
                                        <LuGlobe className="h-12 w-12 text-slate-200" />
                                    </div>
                                    <p className="font-black text-2xl tracking-tighter text-slate-300 uppercase tracking-[0.2em]">Institutional network is empty</p>
                                </div>
                            </div>
                        ) : (
                            orgs.map(org => (
                                <div key={org.id} className="bg-white p-10 rounded-[3.5rem] shadow-[0_20px_60px_rgba(0,0,0,0.02)] border border-slate-100/50 hover:border-blue-100 hover:shadow-[0_40px_100px_rgba(0,0,0,0.05)] transition-all duration-700 group flex flex-col md:flex-row justify-between items-center gap-10">
                                    <div className="flex items-center gap-8 flex-1">
                                        <div className="h-24 w-24 bg-gradient-to-br from-slate-800 to-slate-900 text-white rounded-[2rem] flex items-center justify-center font-black text-3xl shadow-2xl shadow-slate-200 group-hover:scale-110 group-hover:rotate-3 group-hover:from-blue-600 group-hover:to-indigo-700 transition-all duration-700 uppercase">
                                            {org.name.substring(0, 2)}
                                        </div>
                                        <div>
                                            <h3 className="font-black text-slate-900 text-3xl tracking-tight mb-2 group-hover:text-blue-600 transition-colors">{org.name}</h3>
                                            <div className="flex flex-wrap items-center gap-3">
                                                <span className="text-[10px] font-black text-slate-400 font-mono bg-slate-50 px-4 py-1.5 rounded-full border border-slate-100 group-hover:bg-white transition-colors tracking-widest">{org.orgId}</span>
                                                <span className="text-[10px] font-black text-blue-600 uppercase tracking-[0.2em] bg-blue-50 px-4 py-1.5 rounded-full border border-blue-100/50 flex items-center gap-2">
                                                    <LuBriefcase className="h-3 w-3" /> {org.type}
                                                </span>
                                                <span className="text-[10px] font-black text-emerald-600 uppercase tracking-[0.2em] bg-emerald-50 px-4 py-1.5 rounded-full border border-emerald-100/50 flex items-center gap-2">
                                                    <LuShieldCheck className="h-3 w-3" /> Active
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-10">
                                        <div className="hidden xl:flex flex-col items-end text-right gap-1">
                                            <div className="flex items-center gap-2 text-slate-400 text-[10px] font-bold">
                                                <LuMapPin className="h-3 w-3" /> {org.address?.substring(0, 20) || "Primary Campus"}...
                                            </div>
                                            <div className="flex items-center gap-2 text-slate-400 text-[10px] font-bold">
                                                <LuUser className="h-3 w-3" /> {org.principalName || "Admin Head"}
                                            </div>
                                        </div>
                                        <button className="bg-white border border-slate-200 text-slate-600 px-10 py-5 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] shadow-sm flex items-center gap-4 active:scale-95 hover:bg-slate-900 hover:text-white hover:border-slate-900 transition-all group-hover:shadow-xl group-hover:shadow-blue-100">
                                            <LuSettings className="h-4 w-4" /> Management Console
                                        </button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </main>
            </div>
        </div>
    );
}
