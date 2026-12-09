import React, { useState } from "react";
import { supabase } from "./supabase";

// Turn on at launch, together with "Allow new users to sign up" in Supabase
const SIGNUPS_OPEN = false;

// Login / Sign-up / Forgot-password screen shown when no one is signed in
export default function AuthScreen({ onRecovery }) {
  const [mode, setMode] = useState("signin"); // "signin", "signup", "forgot", or "code"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState(""); // the 6-digit code from the reset email
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null); // { type: "error" | "success", text }

  const isSignUp = mode === "signup";
  const isForgot = mode === "forgot";
  const isCode = mode === "code";
  const isSignupCode = mode === "signup-code"; // entering the code after Create Account

  const switchMode = (newMode) => {
    setMode(newMode);
    setMessage(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      if (isForgot) {
        // Send a 6-digit code (company email scanners can't use up a code like they do a link)
        const { error } = await supabase.auth.resetPasswordForEmail(email);
        if (error) throw error;
        setCode("");
        setMode("code");
        setMessage({
          type: "success",
          text: `If an account exists for ${email}, a 6-digit code is on its way. Check your inbox (and spam).`,
        });
      } else if (isCode) {
        // Show the "Set a new password" screen once the code is accepted
        onRecovery?.(true);
        const { error } = await supabase.auth.verifyOtp({ email, token: code.trim(), type: "recovery" });
        if (error) {
          onRecovery?.(false);
          throw new Error("That code is wrong or has expired. Check the code, or tap Send a new code.");
        }
      } else if (isSignUp) {
        if (password.length < 8) throw new Error("Password must be at least 8 characters.");
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        setCode("");
        setMode("signup-code");
        setMessage({
          type: "success",
          text: `We sent a 6-digit code to ${email}. Enter it below to finish creating your account (check spam the first time).`,
        });
      } else if (isSignupCode) {
        const { error } = await supabase.auth.verifyOtp({ email, token: code.trim(), type: "email" });
        if (error) throw new Error("That code is wrong or has expired. Check the code, or tap Send a new code.");
        // Once the code is accepted, the person is signed in and the app opens on its own
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const handleResendSignupCode = async () => {
    setMessage(null);
    const { error } = await supabase.auth.resend({ type: "signup", email });
    setMessage(error
      ? { type: "error", text: error.message }
      : { type: "success", text: `A new code is on its way to ${email}.` });
  };

  const subtitle = isSignupCode
    ? "Confirm your email"
    : isCode ? "Enter your code"
      : isForgot ? "Reset your password" : isSignUp ? "Create your account" : "Sign in to your account";
  const buttonLabel = isSignupCode
    ? "Confirm Account"
    : isCode ? "Verify Code"
      : isForgot ? "Send Code" : isSignUp ? "Create Account" : "Sign In";

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-md border border-slate-200 w-full max-w-md p-6 space-y-6">
        <div className="flex items-center gap-3">
          <img src="/favicon.svg" alt="Daily Report Tracker logo" className="w-12 h-12 rounded-xl" />
          <div>
            <h1 className="text-xl font-bold text-slate-900">Daily Report Tracker</h1>
            <p className="text-sm text-slate-600">{subtitle}</p>
          </div>
        </div>

        {message && (
          <div className={`text-base rounded-xl p-3 border ${message.type === "error" ? "bg-red-50 border-red-200 text-red-800" : "bg-emerald-50 border-emerald-200 text-emerald-800"}`}>
            {message.text}
          </div>
        )}

        {isForgot && (
          <p className="text-base text-slate-700">
            Enter the email you signed up with, and we'll send you a 6-digit code to set a new password.
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isCode || isSignupCode ? (
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Code from the email</label>
              <input
                type="text"
                required
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={10}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-2xl font-bold tracking-[0.4em] text-center focus:ring-2 focus:ring-teal-600 focus:bg-white"
              />
            </div>
          ) : (
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-base focus:ring-2 focus:ring-teal-600 focus:bg-white"
              />
            </div>
          )}

          {!isForgot && !isCode && !isSignupCode && (
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Password</label>
              <input
                type="password"
                required
                minLength={isSignUp ? 8 : 6}
                autoComplete={isSignUp ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-base focus:ring-2 focus:ring-teal-600 focus:bg-white"
              />
              {isSignUp && <p className="text-sm text-slate-600 mt-1">At least 8 characters.</p>}
              {!isSignUp && (
                <button
                  type="button"
                  onClick={() => switchMode("forgot")}
                  className="mt-2 text-sm font-semibold text-teal-800 hover:underline"
                >
                  Forgot password?
                </button>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full py-3 bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white font-bold text-base rounded-xl transition shadow-md"
          >
            {busy ? "Please wait..." : buttonLabel}
          </button>
        </form>

        <div className="text-base text-slate-700 text-center space-y-2">
          {isCode && (
            <button type="button" onClick={() => switchMode("forgot")} className="block w-full font-bold text-teal-800 hover:underline">
              Send a new code
            </button>
          )}
          {isSignupCode && (
            <button type="button" onClick={handleResendSignupCode} className="block w-full font-bold text-teal-800 hover:underline">
              Send a new code
            </button>
          )}
          {isForgot || isCode || isSignupCode ? (
            <button type="button" onClick={() => switchMode("signin")} className="font-bold text-teal-800 hover:underline">
              Back to sign in
            </button>
          ) : (SIGNUPS_OPEN || isSignUp) && (
            <p>
              {isSignUp ? "Already have an account?" : "New here?"}{" "}
              <button
                type="button"
                onClick={() => switchMode(isSignUp ? "signin" : "signup")}
                className="font-bold text-teal-800 hover:underline"
              >
                {isSignUp ? "Sign in" : "Create an account"}
              </button>
            </p>
          )}
        </div>
        <p className="text-xs text-slate-500 text-center">
          By continuing, you agree to our{" "}
          <a href="https://k2ktechllc.com/terms/" target="_blank" rel="noopener noreferrer" className="underline hover:text-teal-800">Terms of Service</a>
          {" "}and{" "}
          <a href="https://k2ktechllc.com/privacy/" target="_blank" rel="noopener noreferrer" className="underline hover:text-teal-800">Privacy Policy</a>.
        </p>
      </div>
    </div>
  );
}

// Screen shown after tapping the password-reset link in the email
export function SetNewPasswordScreen({ onDone }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (password !== confirm) {
      setError("The two passwords don't match.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    onDone();
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-md border border-slate-200 w-full max-w-md p-6 space-y-6">
        <div className="flex items-center gap-3">
          <img src="/favicon.svg" alt="Daily Report Tracker logo" className="w-12 h-12 rounded-xl" />
          <div>
            <h1 className="text-xl font-bold text-slate-900">Daily Report Tracker</h1>
            <p className="text-sm text-slate-600">Set a new password</p>
          </div>
        </div>

        {error && (
          <div className="text-base rounded-xl p-3 border bg-red-50 border-red-200 text-red-800">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">New password</label>
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-base focus:ring-2 focus:ring-teal-600 focus:bg-white"
            />
            <p className="text-sm text-slate-600 mt-1">At least 8 characters.</p>
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">Confirm new password</label>
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-base focus:ring-2 focus:ring-teal-600 focus:bg-white"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full py-3 bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white font-bold text-base rounded-xl transition shadow-md"
          >
            {busy ? "Saving..." : "Save New Password"}
          </button>
        </form>
      </div>
    </div>
  );
}