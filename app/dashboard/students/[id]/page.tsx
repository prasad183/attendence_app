"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { toast } from "../../../components/Toast";
import Navigation from "../../../components/Navigation";

interface Student {
  _id: string;
  studentId: string;
  name: string;
  rollNo: string;
  class: string;
  email?: string;
  phone?: string;
  faces: Array<{ faceId: string; storagePath: string }>;
}

interface AttendanceRecord {
  _id: string;
  date: string;
  time: string;
  status: "present" | "absent" | "unknown";
  confidence?: number;
}

export default function StudentProfile() {
  const router = useRouter();
  const params = useParams();
  const studentId = params.id as string;
  const [student, setStudent] = useState<Student | null>(null);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalDays: 0,
    presentDays: 0,
    absentDays: 0,
    attendanceRate: 0,
  });

  useEffect(() => {
    if (studentId) {
      fetchStudentData();
    }
  }, [studentId]);

  const fetchStudentData = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        router.push("/");
        return;
      }

      // Fetch student details
      const studentRes = await fetch(`http://localhost:5000/api/students/${studentId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (studentRes.ok) {
        const studentData = await studentRes.json();
        setStudent(studentData);

        // Fetch attendance history
        const attendanceRes = await fetch(
          `http://localhost:5000/api/attendance/report?studentId=${studentId}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        if (attendanceRes.ok) {
          const attendanceData = await attendanceRes.json();
          const records = attendanceData.report || [];
          setAttendance(records);

          // Calculate stats
          const present = records.filter((r: AttendanceRecord) => r.status === "present").length;
          const absent = records.filter((r: AttendanceRecord) => r.status === "absent").length;
          const total = records.length;

          setStats({
            totalDays: total,
            presentDays: present,
            absentDays: absent,
            attendanceRate: total > 0 ? (present / total) * 100 : 0,
          });
        }
      } else {
        toast.error("Student not found");
        router.push("/dashboard/students");
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to load student data");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm(`Are you sure you want to delete ${student?.name}?`)) return;

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`http://localhost:5000/api/students/${studentId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        toast.success("Student deleted successfully");
        router.push("/dashboard/students");
      } else {
        toast.error("Failed to delete student");
      }
    } catch (err) {
      console.error(err);
      toast.error("Error deleting student");
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-gray-900 via-black to-gray-900">
        <div className="text-white">Loading...</div>
      </div>
    );
  }

  if (!student) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900">
      <Navigation />
      <div className="p-6">
        <div className="mx-auto max-w-7xl">

        {/* Student Header Card */}
        <div className="mb-6 rounded-2xl border border-white/10 bg-gradient-to-br from-purple-500/20 to-blue-500/20 p-8 backdrop-blur-xl">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-4xl font-bold text-white">{student.name}</h1>
              <div className="mt-4 flex flex-wrap gap-4 text-gray-300">
                <div className="flex items-center gap-2">
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                  </svg>
                  <span>Roll No: {student.rollNo}</span>
                </div>
                <div className="flex items-center gap-2">
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                  <span>Class: {student.class}</span>
                </div>
                {student.email && (
                  <div className="flex items-center gap-2">
                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    <span>{student.email}</span>
                  </div>
                )}
                {student.phone && (
                  <div className="flex items-center gap-2">
                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                    </svg>
                    <span>{student.phone}</span>
                  </div>
                )}
              </div>
            </div>
            <div className="mt-4 flex gap-3 md:mt-0">
              <button
                onClick={() => router.push(`/dashboard/students/${studentId}/edit`)}
                className="rounded-lg border border-white/10 bg-white/5 px-6 py-3 text-white transition-all hover:bg-white/10"
              >
                Edit
              </button>
              <button
                onClick={handleDelete}
                className="rounded-lg bg-red-600/20 border border-red-500/50 px-6 py-3 text-red-300 transition-all hover:bg-red-600/30"
              >
                Delete
              </button>
            </div>
          </div>
        </div>

        {/* Statistics Cards */}
        <div className="mb-6 grid gap-6 md:grid-cols-4">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-xl">
            <div className="text-sm text-gray-400">Total Days</div>
            <div className="mt-2 text-3xl font-bold text-white">{stats.totalDays}</div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-xl">
            <div className="text-sm text-gray-400">Present</div>
            <div className="mt-2 text-3xl font-bold text-green-400">{stats.presentDays}</div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-xl">
            <div className="text-sm text-gray-400">Absent</div>
            <div className="mt-2 text-3xl font-bold text-red-400">{stats.absentDays}</div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-xl">
            <div className="text-sm text-gray-400">Attendance Rate</div>
            <div className="mt-2 text-3xl font-bold text-blue-400">
              {stats.attendanceRate.toFixed(1)}%
            </div>
          </div>
        </div>

        {/* Attendance History */}
        <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl overflow-hidden">
          <div className="border-b border-white/10 bg-white/5 p-6">
            <h2 className="text-2xl font-bold text-white">Attendance History</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-white/10 bg-white/5">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Date</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Time</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Status</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Confidence</th>
                </tr>
              </thead>
              <tbody>
                {attendance.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-12 text-center text-gray-400">
                      No attendance records found
                    </td>
                  </tr>
                ) : (
                  attendance.map((record) => (
                    <tr
                      key={record._id}
                      className="border-b border-white/5 hover:bg-white/5 transition-colors"
                    >
                      <td className="px-6 py-4 text-white">{record.date}</td>
                      <td className="px-6 py-4 text-gray-300">
                        {new Date(record.time).toLocaleTimeString()}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            record.status === "present"
                              ? "bg-green-500/20 text-green-400"
                              : record.status === "absent"
                              ? "bg-red-500/20 text-red-400"
                              : "bg-yellow-500/20 text-yellow-400"
                          }`}
                        >
                          {record.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-gray-300">
                        {record.confidence
                          ? `${(record.confidence * 100).toFixed(1)}%`
                          : "-"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}

