import React, { useState } from "react";
import { useAuthStore } from "../context/useAuthStore";
import api from "../services/api";

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const seal = "../assets/seal.png";

  const loginStore = useAuthStore((state) => state.login);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const response = await api.post("/auth/login", { username, password });
      const { user, token } = response.data;

      // Seed the global Zustand session configuration parameters
      loginStore(user, token);

      // Route user straight into their designated tracking workplace dashboard
      window.location.href = "/dashboard";
    } catch (err: any) {
      setError(
        err.response?.data?.error?.message ||
          "Authentication failed. Please check your credentials.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-[100svh] w-full justify-center bg-slate-100 font-sans md:items-center md:p-6">
      <div className="flex min-h-[100svh] w-full max-w-4xl flex-col overflow-hidden bg-white shadow-xl md:min-h-0 md:max-h-[90vh] md:flex-row md:rounded-2xl">
        <div className="relative flex w-full items-center gap-4 overflow-hidden bg-blue-600 p-5 text-white md:w-1/2 md:flex-col md:items-stretch md:justify-between md:p-8 lg:p-12">
          <div className="absolute -right-16 -bottom-16 w-64 h-64 bg-blue-500 rounded-full opacity-20 pointer-events-none" />
            <div className="absolute -left-8 -top-8 w-48 h-48 bg-blue-700 rounded-full opacity-30 pointer-events-none" />
              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/20 md:mb-6 md:h-14 md:w-14 md:rounded-2xl">
                <img src={seal} alt="Seal" className="h-full w-full object-cover" />
              </div>
              <div className="relative z-10 min-w-0">
                <span className="block text-[10px] font-bold leading-snug tracking-wider md:text-sm">
                  SANGGUNIANG BAYAN OF SAN FRANCISCO, AGUSAN DEL SUR
                </span>
                <span className="mt-1 block text-xs font-semibold md:hidden">
                  eLTS | eLegislative Tracking System
                </span>
              </div>

              <div className="my-auto relative z-10 hidden space-y-3 text-white md:block">
                <h1 className="text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight">
                  eLTS | eLegislative Tracking System
                </h1>
                <p className="text-blue-100 text-sm font-light max-w-xs">
                  System developed by in-office IT personnel, a simplified version of the 
                  legislative tracking system for documents, ordinances, resolutions, and 
                  committee reports with ease.
                </p>
              </div>

              <div className="relative z-10 hidden text-[10px] text-blue-200 font-light md:block">
                &copy; 2026 eLegislative Tracking System. v1.0.0.
            </div>
          </div>

          {/* RIGHT DATA ENTRY PANEL: Scrollable internal content ONLY if mobile screens require it */}
          <div className="flex w-full flex-1 flex-col justify-center bg-white px-6 py-8 sm:px-10 md:w-1/2 md:overflow-y-auto md:px-10 md:py-12 lg:px-12">
            <div className="w-full max-w-sm mx-auto space-y-6">
              {/* Header Identity Stack */}
              <div className="space-y-1">
                <h2 className="text-2xl font-bold text-gray-900 tracking-tight">
                  Sign In to your Account
                </h2>
              </div>

              {/* Error Message Box Callout Banner */}
              {error && (
                <div className="p-3.5 bg-red-50 border-l-4 border-red-500 text-red-700 rounded-r-md text-xs">
                  <p className="font-semibold">Access Verification Warning</p>
                  <p className="mt-0.5 font-light">{error}</p>
                </div>
              )}

              {/* Interactive Data Entry Form */}
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="username"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-gray-700"
                  >
                    Username
                  </label>
                  <input
                    id="username"
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g., juan.delacruz"
                    className="w-full rounded-lg border border-gray-300 bg-gray-50/50 px-4 py-3 text-base text-gray-900 placeholder-gray-400 transition-all duration-200 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor="password"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-gray-700"
                  >
                    Password
                  </label>
                  <input
                    id="password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-lg border border-gray-300 bg-gray-50/50 px-4 py-3 text-base text-gray-900 placeholder-gray-400 transition-all duration-200 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="mt-2 flex w-full items-center justify-center space-x-2 rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:bg-blue-700 hover:shadow disabled:bg-blue-400"
                >
                  {isLoading ? (
                    <span>Logging in...</span>
                  ) : (
                    <>
                      <span>Sign In &rarr;</span>
                    </>
                  )}
                </button>
              </form>

              {/* Public Access Link */}
              <div className="border-t border-gray-100 pt-4 text-center">
                <p className="text-sm text-gray-500">
                  Are you a local resident?{" "}
                  <a
                    href="/public-track"
                    className="font-semibold text-blue-600 hover:text-blue-700 hover:underline transition duration-150"
                  >
                    Track your application status here
                  </a>
                </p>
              </div>
            </div>
          </div>
      </div>
    </div>
  );
}
