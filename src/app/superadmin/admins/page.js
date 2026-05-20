"use client";

import { useState, useEffect } from "react";
import { auth } from "@/library/firebase";
import { getOrganizations } from "@/services/organization.service";
import { useAuth } from "@/providers/authProvider";
import { notifySuccess, notifyError, notifyWarning } from "@/utils/notifications";

export default function InstitutionAdmins() {
    const { user, loading: authLoading } = useAuth();
    const [orgs, setOrgs] = useState([]);
    const [form, setForm] = useState({
        name: "",
        email: "",
        password: "",
        phone: "",
        designation: "Administrator",
        employeeId: "",
        orgId: ""
    });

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

    async function createAdmin() {
        try {
            const token = await auth.currentUser?.getIdToken();
            const response = await fetch("/api/users/create", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({
                    ...form,
                    role: "ADMIN"
                })
            });
            if (response.ok) {
                notifySuccess("Institution Administrator Account Created!");
                setForm({
                    name: "",
                    email: "",
                    password: "",
                    phone: "",
                    designation: "Administrator",
                    employeeId: "",
                    orgId: ""
                });
            } else {
                const error = await response.json();
                notifyError(error.error || "Failed to create admin account");
            }
        } catch (error) {
            notifyError(error.message || "An error occurred while creating the admin account");
        }
    }

    if (authLoading) return <div className="p-8 text-center text-slate-500 italic">Validating administrator session...</div>;
    if (!user || user.role !== "SUPERADMIN") return <div className="p-12 text-center text-red-600 bg-red-50 rounded-xl m-10 border border-red-100 italic">Restricted Access. Super Admin login required.</div>;

    return (
        <div className="container max-w-2xl px-4">
            <div className="text-center mb-10">
                <h1>Create Institution Admin</h1>
                <p className="text-slate-500">Authorize a new administrator for a specific institution</p>
            </div>

            <div className="card space-y-6">
                <div>
                    <h2 className="text-lg mb-4 text-blue-600">Personal Details</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
                        <div className="space-y-1">
                            <label className="text-xs font-bold text-slate-400 uppercase">Full Name</label>
                            <input name="name" placeholder="John Doe" onChange={handleChange} />
                        </div>
                        <div className="space-y-1">
                            <label className="text-xs font-bold text-slate-400 uppercase">Employee ID</label>
                            <input name="employeeId" placeholder="EMP-1234" onChange={handleChange} />
                        </div>
                    </div>
                </div>

                <div className="border-t border-slate-100 pt-6">
                    <h2 className="text-lg mb-4 text-blue-600">Access Credentials</h2>
                    <div className="space-y-4">
                        <div className="space-y-1">
                            <label className="text-xs font-bold text-slate-400 uppercase">Email Address</label>
                            <input name="email" placeholder="admin@institution.com" onChange={handleChange} />
                        </div>
                        <div className="space-y-1">
                            <label className="text-xs font-bold text-slate-400 uppercase">Security Password</label>
                            <input name="password" type="password" placeholder="••••••••" onChange={handleChange} />
                        </div>
                    </div>
                </div>

                <div className="border-t border-slate-100 pt-6">
                    <h2 className="text-lg mb-4 text-blue-600">Institution Assignment</h2>
                    <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-400 uppercase">Target Organization</label>
                        <select name="orgId" onChange={handleChange}>
                            <option>Select an Organization</option>
                            {orgs.map(org => (
                                <option value={org.orgId} key={org.id}>
                                    {org.name} ({org.code})
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <button onClick={createAdmin} className="w-full py-4 text-lg mt-4 shadow-lg shadow-blue-100">
                    Create Admin Account
                </button>
            </div>
        </div>
    );
}
