import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, MailCheck } from "lucide-react";
import api from "../services/api.js";

const fields = [
  ["name", "Full name", "text", "name"],
  ["email", "Email address", "email", "email"],
  ["password", "Password", "password", "new-password"],
  ["confirm", "Confirm password", "password", "new-password"]
];
const input = "mt-2 block w-full rounded-xl bg-white/5 border border-white/20 px-4 py-3 text-white outline-none focus:border-purple-400";

export default function Signup() {
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [pending, setPending] = useState(null);
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!pending) return;
    const timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((pending.retryAt - Date.now()) / 1000));
      setSeconds(left);
      if (!left) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [pending]);

  async function send() {
    if (busy) return;
    const { name, email, password, confirm } = form;
    if (password !== confirm) return setError("Passwords do not match.");
    setBusy(true);
    setError("");
    try {
      const { data } = await api.post("/auth/signup",
        { name: name.trim(), email: email.trim(), password },
        { withCredentials: true, timeout: 60000 });
      if (!data.challenge) throw Error("Check your backend signup route.");
      setOtp("");
      setSeconds(60);
      setPending({ challenge: data.challenge, minutes: data.minutes, retryAt: Date.now() + 60000 });
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Could not send code.");
    } finally { setBusy(false); }
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    if (!pending) return send();
    setBusy(true);
    setError("");
    try {
      const { data } = await api.post("/auth/verify-otp",
        { challenge: pending.challenge, otp }, { withCredentials: true });
      if (!data.success || !data.user) throw Error("Verification failed.");
      // Reload so the existing AuthProvider restores the cookie through /auth/me.
      window.location.replace("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Could not verify code.");
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-5 py-12 text-white bg-[radial-gradient(ellipse_at_center,#29134b,#080611_75%)]">
      <section className="w-full max-w-md bg-white/5 border border-white/10 rounded-3xl p-7 backdrop-blur-xl">
        <Link to="/" className="flex justify-center items-center gap-2 mb-7 text-2xl font-normal">
          {pending ? <MailCheck className="text-purple-300"/> : <BookOpen className="text-purple-300"/>}
          MyStory AI
        </Link>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-center text-balance">{pending ? "Verify your email" : "Begin Your Adventure"}</h1>
        <p role="status" className="text-center text-gray-300 mt-3 mb-7 break-words">
          {pending ? "Enter the 6-digit code sent to " + form.email + ". It expires in " + pending.minutes + " minutes."
            : "Create your account and enter a new universe."}
        </p>
        <form onSubmit={submit} className="space-y-4">
          {pending ? (
            <label className="block">Verification code
              <input autoFocus required inputMode="numeric" autoComplete="one-time-code"
                maxLength={6} pattern="[0-9]{6}" value={otp} disabled={busy}
                onChange={e => setOtp(e.target.value.replace(/\D/g, ""))}
                className={input + " text-center text-2xl tracking-[0.3em]"} />
            </label>
          ) : fields.map(([key, label, type, autocomplete]) => (
            <label key={key} className="block">{label}
              <input required type={type} name={key} autoComplete={autocomplete}
                minLength={type === "password" ? 8 : undefined}
                maxLength={key === "name" ? 100 : undefined}
                value={form[key]} disabled={busy} className={input}
                onChange={e => setForm({ ...form, [key]: e.target.value })} />
            </label>
          ))}
          {error && <p role="alert" className="text-rose-300">{error}</p>}
          <button disabled={busy} className="w-full py-3 rounded-xl font-semibold bg-gradient-to-r from-purple-600 to-pink-600 disabled:opacity-50">
            {busy ? "Please wait…" : pending ? "Verify & Sign Up" : "Send OTP"}
          </button>
          {pending && <div className="flex justify-between text-sm text-purple-200">
            <button type="button" disabled={busy} onClick={() => { setPending(null); setOtp(""); setError(""); }}>Edit details</button>
            <button type="button" disabled={busy || seconds > 0} onClick={send} className="disabled:opacity-60">
              {seconds > 0 ? "Resend in " + seconds + "s" : "Resend OTP"}
            </button>
          </div>}
        </form>
        <p className="text-center text-gray-300 mt-6">Already registered? <Link to="/login" className="text-purple-300">Login</Link></p>
        <Link to="/" className="block text-center text-gray-400 mt-4">← Back to Home</Link>
      </section>
    </main>
  );
}
