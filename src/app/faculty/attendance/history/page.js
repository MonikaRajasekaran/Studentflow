"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/providers/authProvider";
import { getAttendance } from "@/services/attendance.service";
import { getMappingsByFaculty } from "@/services/mapping.service";
import { getClassById } from "@/services/class.service";
import { getSubjectById } from "@/services/subject.service";
import Link from "next/link";
import { LuChevronDown, LuFolderOpen } from "react-icons/lu";

export default function AttendanceHistory() {
    const { user, loading } = useAuth();
    const [logs, setLogs] = useState([]);
    const [expandedSession, setExpandedSession] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [sessions, setSessions] = useState([]);

    async function loadHistory() {
        if (!user) return;
        setIsLoading(true);
        try {
            // 1. Fetch raw logs for this faculty
            const rawLogs = await getAttendance(user.orgId, { facultyUid: user.id });

            // 2. Group logs by session (Date + Class + Subject + SessionId)
            const grouped = {};

            for (const log of rawLogs) {
                const sId = log.sessionId || 'legacy';
                const sessionKey = `${log.date}_${log.classId}_${log.subjectId}_${sId}`;
                if (!grouped[sessionKey]) {
                    grouped[sessionKey] = {
                        sessionId: sId,
                        date: log.date,
                        timestamp: log.timestamp?.toMillis ? log.timestamp.toMillis() : new Date(log.date).getTime(),
                        classId: log.classId,
                        subjectId: log.subjectId,
                        subjectName: log.subjectName,
                        total: 0,
                        present: 0,
                        students: []
                    };
                }
                grouped[sessionKey].total++;
                if (log.isPresent) grouped[sessionKey].present++;
                grouped[sessionKey].students.push(log);
            }

            // 3. Resolve Class Names (parallel)
            const sessionList = Object.values(grouped).sort((a, b) => b.timestamp - a.timestamp);
            const uniqueClassIds = [...new Set(sessionList.map(s => s.classId))];
            const classDetails = await Promise.all(uniqueClassIds.map(id => getClassById(id)));
            const classMap = {};
            classDetails.forEach(c => { if (c) classMap[c.id] = c; });

            const finalSessions = sessionList.map(s => ({
                ...s,
                className: classMap[s.classId] ? `${classMap[s.classId].name} (${classMap[s.classId].section})` : "Unknown Class"
            }));

            setSessions(finalSessions);
        } catch (error) {
            console.error("History Load Error:", error);
        } finally {
            setIsLoading(false);
        }
    }

    useEffect(() => {
        if (user) loadHistory();
    }, [user]);

    if (loading || isLoading) return <div className="p-12 text-center text-slate-500 font-bold animate-pulse">Finding your attendance records...</div>;
    if (!user) return null;

    return (
        <div className="container max-w-5xl mx-auto px-4 py-8">
            <header className="mb-12 flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
                <div>
                    <div className="flex items-center gap-2 mb-2">
                        <Link href="/faculty/attendance" className="text-blue-600 font-black text-[10px] uppercase tracking-widest hover:underline">← Back to Session</Link>
                    </div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight">Attendance History</h1>
                    <p className="text-slate-500 font-medium italic">Audit and review your submitted academic sessions</p>
                </div>
                <div className="bg-slate-900 text-white px-6 py-4 rounded-[2rem] shadow-xl shadow-slate-200">
                    <div className="text-[10px] font-black text-blue-400 uppercase tracking-widest mb-1">Total Sessions</div>
                    <div className="text-2xl font-black text-center">{sessions.length}</div>
                </div>
            </header>

            <div className="space-y-4">
                {sessions.length === 0 ? (
                    <div className="card py-32 text-center border-dashed border-2 border-slate-200 bg-slate-50/50 rounded-[3rem]">
                        <LuFolderOpen className="h-20 w-20 mx-auto mb-6 text-slate-200" />
                        <p className="text-slate-400 font-bold italic">No attendance records found for your account.</p>
                    </div>
                ) : (
                    sessions.map((session, idx) => {
                        const percentage = Math.round((session.present / session.total) * 100);
                        const isExpanded = expandedSession === session.sessionId;

                        return (
                            <div key={idx} className={`bg-white rounded-[2.5rem] p-8 border ${isExpanded ? 'border-blue-200 shadow-xl' : 'border-slate-100 shadow-sm hover:shadow-xl hover:border-blue-100'} transition-all group`}>
                                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                                    <div className="flex items-center gap-6">
                                        <div className={`h-20 w-20 rounded-[2rem] flex flex-col items-center justify-center border transition-colors ${isExpanded ? 'bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-200' : 'bg-slate-50 border-slate-100 group-hover:bg-blue-50 group-hover:border-blue-100 text-slate-800'}`}>
                                            <span className={`text-[10px] font-black uppercase tracking-widest leading-none mb-1 ${isExpanded ? 'text-blue-200' : 'text-slate-400'}`}>
                                                {new Date(session.date).toLocaleDateString('en-US', { month: 'short' })}
                                            </span>
                                             <span className="text-2xl font-black leading-none">
                                                {new Date(session.date).getDate()}
                                            </span>
                                        </div>
                                        <div>
                                            <h3 className="text-xl font-black text-slate-800 leading-tight mb-1">{session.subjectName || "Unknown Subject"}</h3>
                                            <div className="flex flex-wrap gap-3">
                                                <span className="text-[10px] font-bold text-blue-600 uppercase tracking-widest bg-blue-50 px-3 py-1 rounded-full">
                                                    {session.className}
                                                </span>
                                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest bg-slate-50 px-3 py-1 rounded-full border border-slate-100">
                                                    {session.present} / {session.total} Present
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-8">
                                        <div className="text-right">
                                            <div className="text-2xl font-black text-slate-900">{percentage}%</div>
                                            <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Attendance</div>
                                        </div>
                                        <div className="h-16 w-[1px] bg-slate-50 hidden md:block"></div>
                                        <div className="flex gap-2">
                                            <button
                                                onClick={() => setExpandedSession(isExpanded ? null : session.sessionId)}
                                                className="h-10 w-10 flex items-center justify-center rounded-2xl bg-slate-100 text-slate-500 hover:bg-blue-100 hover:text-blue-600 transition-all active:scale-90"
                                            >
                                                <LuChevronDown className={`h-5 w-5 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`} />
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                {isExpanded && (
                                    <div className="mt-8 pt-8 border-t border-slate-100 animate-in fade-in slide-in-from-top-4 duration-300">
                                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Session Roster Details</h4>
                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                            {session.students.map((student, sIdx) => (
                                                <div key={sIdx} className={`flex items-center justify-between p-3 rounded-2xl border ${student.isPresent ? 'bg-green-50/50 border-green-100' : 'bg-rose-50/50 border-rose-100'}`}>
                                                    <div className="flex items-center gap-3">
                                                        <div className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-black ${student.isPresent ? 'bg-green-100 text-green-600' : 'bg-rose-100 text-rose-600'}`}>
                                                            {student.studentName?.[0]?.toUpperCase()}
                                                        </div>
                                                        <div>
                                                            <div className="text-sm font-bold text-slate-800">{student.studentName}</div>
                                                        </div>
                                                    </div>
                                                    <div>
                                                        {student.isPresent ? (
                                                               <span className="text-[10px] font-black text-green-600 uppercase tracking-widest px-2 py-1 bg-green-100 rounded-lg">Present</span>
                                                        ) : (
                                                            <span className="text-[10px] font-black text-rose-600 uppercase tracking-widest px-2 py-1 bg-rose-100 rounded-lg">Absent</span>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })
                )}
            </div>

            <footer className="mt-20 pt-10 border-t border-slate-100 text-center">
                <p className="text-[10px] font-black text-slate-300 uppercase tracking-[0.3em]">Institutional Record System • Powered by CampusFlow</p>
            </footer>
        </div>
    );
}
