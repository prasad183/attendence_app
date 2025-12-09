"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "../../components/Toast";
import Navigation from "../../components/Navigation";

export default function Settings() {
  const router = useRouter();
  const [settings, setSettings] = useState({
    notifications: true,
    autoRefresh: true,
    theme: "dark",
    language: "en",
  });

  useEffect(() => {
    const saved = localStorage.getItem("settings");
    if (saved) {
      setSettings(JSON.parse(saved));
    }
  }, []);

  const handleSave = () => {
    localStorage.setItem("settings", JSON.stringify(settings));
    toast.success("Settings saved successfully!");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900">
      <Navigation />
      <div className="p-6">
        <div className="mx-auto max-w-4xl">

        <div className="mb-6">
          <h1 className="text-4xl font-bold text-white">Settings</h1>
          <p className="mt-2 text-gray-400">Manage your application preferences</p>
        </div>

        <div className="space-y-6">
          {/* Notifications */}
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-white">Notifications</h3>
                <p className="mt-1 text-sm text-gray-400">
                  Enable toast notifications for actions
                </p>
              </div>
              <label className="relative inline-flex cursor-pointer items-center">
                <input
                  type="checkbox"
                  checked={settings.notifications}
                  onChange={(e) =>
                    setSettings({ ...settings, notifications: e.target.checked })
                  }
                  className="peer sr-only"
                />
                <div className="peer h-6 w-11 rounded-full bg-gray-700 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all after:content-[''] peer-checked:bg-purple-600 peer-checked:after:translate-x-full peer-checked:after:border-white peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-800"></div>
              </label>
            </div>
          </div>

          {/* Auto Refresh */}
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-white">Auto Refresh</h3>
                <p className="mt-1 text-sm text-gray-400">
                  Automatically refresh dashboard data
                </p>
              </div>
              <label className="relative inline-flex cursor-pointer items-center">
                <input
                  type="checkbox"
                  checked={settings.autoRefresh}
                  onChange={(e) =>
                    setSettings({ ...settings, autoRefresh: e.target.checked })
                  }
                  className="peer sr-only"
                />
                <div className="peer h-6 w-11 rounded-full bg-gray-700 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all after:content-[''] peer-checked:bg-purple-600 peer-checked:after:translate-x-full peer-checked:after:border-white peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-800"></div>
              </label>
            </div>
          </div>

          {/* Theme */}
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-xl">
            <h3 className="mb-4 text-lg font-semibold text-white">Theme</h3>
            <div className="grid gap-4 md:grid-cols-2">
              <button
                onClick={() => setSettings({ ...settings, theme: "dark" })}
                className={`rounded-lg border-2 p-4 text-left transition-all ${
                  settings.theme === "dark"
                    ? "border-purple-500 bg-purple-500/20"
                    : "border-white/10 bg-white/5 hover:border-white/20"
                }`}
              >
                <div className="font-medium text-white">Dark Mode</div>
                <div className="mt-1 text-sm text-gray-400">Default dark theme</div>
              </button>
              <button
                onClick={() => setSettings({ ...settings, theme: "light" })}
                className={`rounded-lg border-2 p-4 text-left transition-all ${
                  settings.theme === "light"
                    ? "border-purple-500 bg-purple-500/20"
                    : "border-white/10 bg-white/5 hover:border-white/20"
                }`}
              >
                <div className="font-medium text-white">Light Mode</div>
                <div className="mt-1 text-sm text-gray-400">Coming soon</div>
              </button>
            </div>
          </div>

          {/* Language */}
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-xl">
            <h3 className="mb-4 text-lg font-semibold text-white">Language</h3>
            <select
              value={settings.language}
              onChange={(e) =>
                setSettings({ ...settings, language: e.target.value })
              }
              className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white focus:border-purple-500/50 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
            >
              <option value="en">English</option>
              <option value="es">Spanish</option>
              <option value="fr">French</option>
              <option value="de">German</option>
            </select>
          </div>

          {/* Save Button */}
          <div className="flex justify-end gap-4">
            <button
              onClick={() => router.back()}
              className="rounded-lg border border-white/10 bg-white/5 px-6 py-3 text-white transition-all hover:bg-white/10"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="rounded-lg bg-gradient-to-r from-purple-600 to-blue-600 px-6 py-3 font-semibold text-white transition-all hover:from-purple-500 hover:to-blue-500"
            >
              Save Settings
            </button>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}

