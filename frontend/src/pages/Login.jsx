
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Sparkles, LockKeyhole, Mail, Eye, EyeOff } from "lucide-react";

const DEMO_EMAIL = "demo@thumbly.app";
const DEMO_PASSWORD = "ThumblyDemo@2026";

export default function Login({ onLogin }) {
  const navigate = useNavigate();

  const [email, setEmail] = useState(DEMO_EMAIL);
  const [password, setPassword] = useState(DEMO_PASSWORD);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Login failed.");
      }

      onLogin(data.access_token);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.message || "Unable to log in. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const fillDemoCredentials = () => {
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASSWORD);
    setError("");
  };

  return (
    <main className="min-h-screen flex items-center justify-center px-5 py-12 bg-[#080f18] text-[#eaf2f8]">
      <div className="w-full max-w-md">

        <div className="text-center mb-8">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-400/10 border border-cyan-400/20">
            <Sparkles className="text-cyan-400" size={27} />
          </div>

          <h1 className="text-3xl font-bold tracking-tight">
            Thumbly<span className="text-cyan-400">.</span>
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Make every first impression count.
          </p>
        </div>

        <div className="rounded-2xl border border-[#233747] bg-[#111f2c] p-7 shadow-2xl shadow-black/20">

          <h2 className="text-xl font-semibold">Welcome back</h2>

          <p className="mt-1 mb-7 text-sm text-slate-400">
            Sign in to start creating eye-catching thumbnails.
          </p>

          <form onSubmit={handleLogin} className="space-y-5">

            <div>
              <label className="mb-2 block text-sm text-slate-300">
                Email address
              </label>

              <div className="flex items-center gap-3 rounded-xl border border-[#2a4052] bg-[#0b1621] px-3">
                <Mail size={17} className="text-slate-500" />

                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-transparent py-3 text-sm outline-none"
                  placeholder="Enter your email"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">
                Password
              </label>

              <div className="flex items-center gap-3 rounded-xl border border-[#2a4052] bg-[#0b1621] px-3">
                <LockKeyhole size={17} className="text-slate-500" />

                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-transparent py-3 text-sm outline-none"
                  placeholder="Enter your password"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-slate-500 hover:text-white"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {error && (
              <p className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-cyan-400 py-3 font-semibold text-[#08212a] transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Sign in to Thumbly"}
            </button>
          </form>

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#233747]" />
            <span className="text-xs text-slate-500">OR</span>
            <div className="h-px flex-1 bg-[#233747]" />
          </div>

          <div className="rounded-xl border border-cyan-400/20 bg-cyan-400/5 p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-cyan-300">
                Demo account
              </p>

              <span className="rounded-full bg-cyan-400/10 px-2 py-1 text-xs text-cyan-300">
                Recruiter access
              </span>
            </div>

            <p className="mt-2 text-xs text-slate-400">
              Explore Thumbly using the ready-to-use demo credentials.
            </p>

            <button
              type="button"
              onClick={fillDemoCredentials}
              className="mt-3 w-full rounded-lg border border-cyan-400/30 py-2 text-sm font-medium text-cyan-300 transition hover:bg-cyan-400/10"
            >
              Use demo credentials
            </button>
          </div>

        </div>

        <p className="mt-6 text-center text-xs text-slate-500">
          Built with creativity and AI · Thumbly
        </p>
      </div>
    </main>
  );
}
