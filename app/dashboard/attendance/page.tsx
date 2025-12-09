"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Navigation from "../../components/Navigation";

interface AttendanceRecord {
  _id: string;
  studentId: string;
  date: string;
  time: string;
  status: "present" | "absent" | "unknown";
  confidence?: number;
  student?: {
    name: string;
    rollNo: string;
    class: string;
  };
}

export default function AttendanceReports() {
  const router = useRouter();
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    from: new Date().toISOString().split("T")[0],
    to: new Date().toISOString().split("T")[0],
    status: "",
  });

  useEffect(() => {
    fetchReport();
  }, []);

  const fetchReport = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const params = new URLSearchParams();
      if (filters.from) params.append("from", filters.from);
      if (filters.to) params.append("to", filters.to);
      if (filters.status) params.append("status", filters.status);

      const response = await fetch(
        `http://localhost:5000/api/attendance/report?${params}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setRecords(data.report || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    try {
      const token = localStorage.getItem("token");
      const params = new URLSearchParams();
      if (filters.from) params.append("from", filters.from);
      if (filters.to) params.append("to", filters.to);

      const response = await fetch(
        `http://localhost:5000/api/attendance/export?${params}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `attendance-${filters.from}-${filters.to}.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }
    } catch (err) {
      console.error(err);
      alert("Failed to export CSV");
    }
  };

  // Calculate daily attendance for chart
  const getDailyAttendance = () => {
    const dailyMap: Record<string, { present: number; absent: number; unknown: number }> = {};
    
    records.forEach((record) => {
      if (!dailyMap[record.date]) {
        dailyMap[record.date] = { present: 0, absent: 0, unknown: 0 };
      }
      if (record.status === "present") dailyMap[record.date].present++;
      else if (record.status === "absent") dailyMap[record.date].absent++;
      else dailyMap[record.date].unknown++;
    });

    return Object.entries(dailyMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-7); // Last 7 days
  };

  const dailyData = getDailyAttendance();
  const maxValue = Math.max(
    ...dailyData.map(([, data]) => data.present + data.absent + data.unknown),
    1
  );

  const stats = {
    present: records.filter((r) => r.status === "present").length,
    absent: records.filter((r) => r.status === "absent").length,
    unknown: records.filter((r) => r.status === "unknown").length,
    total: records.length,
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900">
      <Navigation />
      <div className="p-6">
        <div className="mx-auto max-w-7xl">

        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-3xl font-bold text-white">Attendance Reports</h1>
          <button
            onClick={handleExport}
            className="rounded-lg bg-green-600 px-6 py-3 font-semibold text-white transition-all hover:bg-green-500"
          >
            Export CSV
          </button>
        </div>

        {/* Statistics Cards */}
        <div className="mb-6 grid gap-4 md:grid-cols-4">
          <div className="group relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-blue-500/20 to-blue-600/20 p-6 backdrop-blur-xl transition-all hover:scale-105 hover:border-blue-500/50">
            <div className="text-sm text-gray-400">Total Records</div>
            <div className="mt-2 text-3xl font-bold text-white">{stats.total}</div>
            <div className="mt-2 text-xs text-gray-400">All attendance entries</div>
          </div>
          <div className="group relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-green-500/20 to-green-600/20 p-6 backdrop-blur-xl transition-all hover:scale-105 hover:border-green-500/50">
            <div className="text-sm text-gray-400">Present</div>
            <div className="mt-2 text-3xl font-bold text-green-400">
              {stats.present}
            </div>
            <div className="mt-2 text-xs text-gray-400">
              {stats.total > 0 ? ((stats.present / stats.total) * 100).toFixed(1) : 0}% of total
            </div>
          </div>
          <div className="group relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-red-500/20 to-red-600/20 p-6 backdrop-blur-xl transition-all hover:scale-105 hover:border-red-500/50">
            <div className="text-sm text-gray-400">Absent</div>
            <div className="mt-2 text-3xl font-bold text-red-400">{stats.absent}</div>
            <div className="mt-2 text-xs text-gray-400">
              {stats.total > 0 ? ((stats.absent / stats.total) * 100).toFixed(1) : 0}% of total
            </div>
          </div>
          <div className="group relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-yellow-500/20 to-yellow-600/20 p-6 backdrop-blur-xl transition-all hover:scale-105 hover:border-yellow-500/50">
            <div className="text-sm text-gray-400">Unknown</div>
            <div className="mt-2 text-3xl font-bold text-yellow-400">
              {stats.unknown}
            </div>
            <div className="mt-2 text-xs text-gray-400">
              {stats.total > 0 ? ((stats.unknown / stats.total) * 100).toFixed(1) : 0}% of total
            </div>
          </div>
        </div>

        {/* Attendance Chart */}
        {dailyData.length > 0 && (
          <div className="mb-6 rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-xl">
            <h3 className="mb-4 text-xl font-semibold text-white">Attendance Trend (Last 7 Days)</h3>
            <div className="flex items-end justify-between gap-2" style={{ height: "200px" }}>
              {dailyData.map(([date, data], index) => {
                const presentHeight = (data.present / maxValue) * 100;
                const absentHeight = (data.absent / maxValue) * 100;
                const unknownHeight = (data.unknown / maxValue) * 100;
                
                return (
                  <div key={date} className="flex-1 flex flex-col items-center gap-1">
                    <div className="relative w-full" style={{ height: "160px" }}>
                      <div className="absolute bottom-0 left-0 right-0 flex flex-col-reverse gap-0.5">
                        {unknownHeight > 0 && (
                          <div
                            className="bg-yellow-500/60 rounded-t transition-all hover:bg-yellow-500/80"
                            style={{ height: `${unknownHeight}%` }}
                            title={`Unknown: ${data.unknown}`}
                          />
                        )}
                        {absentHeight > 0 && (
                          <div
                            className="bg-red-500/60 transition-all hover:bg-red-500/80"
                            style={{ height: `${absentHeight}%` }}
                            title={`Absent: ${data.absent}`}
                          />
                        )}
                        {presentHeight > 0 && (
                          <div
                            className="bg-green-500/60 rounded-t transition-all hover:bg-green-500/80"
                            style={{ height: `${presentHeight}%` }}
                            title={`Present: ${data.present}`}
                          />
                        )}
                      </div>
                    </div>
                    <div className="mt-2 text-xs text-gray-400 text-center">
                      {new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-4 flex items-center justify-center gap-6 text-xs text-gray-400">
              <div className="flex items-center gap-2">
                <div className="h-3 w-3 rounded bg-green-500/60" />
                <span>Present</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-3 w-3 rounded bg-red-500/60" />
                <span>Absent</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-3 w-3 rounded bg-yellow-500/60" />
                <span>Unknown</span>
              </div>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="mb-6 rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-xl">
          <div className="grid gap-4 md:grid-cols-4">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-300">
                From Date
              </label>
              <input
                type="date"
                value={filters.from}
                onChange={(e) =>
                  setFilters({ ...filters, from: e.target.value })
                }
                className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-white focus:border-purple-500/50 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-300">
                To Date
              </label>
              <input
                type="date"
                value={filters.to}
                onChange={(e) =>
                  setFilters({ ...filters, to: e.target.value })
                }
                className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-white focus:border-purple-500/50 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-300">
                Status
              </label>
              <select
                value={filters.status}
                onChange={(e) =>
                  setFilters({ ...filters, status: e.target.value })
                }
                className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-white focus:border-purple-500/50 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
              >
                <option value="">All</option>
                <option value="present">Present</option>
                <option value="absent">Absent</option>
                <option value="unknown">Unknown</option>
              </select>
            </div>
            <div className="flex items-end">
              <button
                onClick={fetchReport}
                className="w-full rounded-lg bg-gradient-to-r from-purple-600 to-blue-600 px-6 py-2 font-semibold text-white transition-all hover:from-purple-500 hover:to-blue-500"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>

        {/* Records Table */}
        <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-white/10 bg-white/5">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">
                    Date
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">
                    Time
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">
                    Student
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">
                    Roll No
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">
                    Status
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">
                    Confidence
                  </th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-gray-400">
                      Loading...
                    </td>
                  </tr>
                ) : records.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-gray-400">
                      No attendance records found
                    </td>
                  </tr>
                ) : (
                  records.map((record) => (
                    <tr
                      key={record._id}
                      className="border-b border-white/5 hover:bg-white/5 transition-colors"
                    >
                      <td className="px-6 py-4 text-white">{record.date}</td>
                      <td className="px-6 py-4 text-gray-300">
                        {new Date(record.time).toLocaleTimeString()}
                      </td>
                      <td className="px-6 py-4 text-white">
                        {record.student?.name || "Unknown"}
                      </td>
                      <td className="px-6 py-4 text-gray-300">
                        {record.student?.rollNo || "-"}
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

