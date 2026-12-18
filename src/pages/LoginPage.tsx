import { FormEvent, KeyboardEvent, ClipboardEvent, useEffect, useRef, useState } from "react";
import { AlertCircle, ArrowLeft, CheckCircle2, Clock, Mail, RefreshCw, ShieldCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { ApiError, api } from "../lib/api";
import { cn } from "../lib/cn";
import { rememberGoogleNonce, takeGoogleResult } from "../lib/googleReturn";

type Step = "choose" | "code";
type SuperConfig = { email: string; googleClientId: string | null };

const CODE_LENGTH = 6;
const OTP_TTL_SECONDS = 5 * 60;
const RESEND_COOLDOWN_SECONDS = 30;

function formatTimer(seconds: number) {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function LoginPage() {
  const navigate = useNavigate();
  const onGoogle = useRef<(credential: string) => void>(() => {});
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);
  const lastAutoSubmitted = useRef("");

  const [config, setConfig] = useState<SuperConfig | null>(null);
  const [step, setStep] = useState<Step>("choose");
  const [email, setEmail] = useState("");
  const [digits, setDigits] = useState<string[]>(() => Array(CODE_LENGTH).fill(""));
  const [devCode, setDevCode] = useState("");
  const [action, setAction] = useState<"otp" | "google" | "resend" | "verify">("otp");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [expiresIn, setExpiresIn] = useState(OTP_TTL_SECONDS);
  const [resendIn, setResendIn] = useState(0);

  const code = digits.join("");
  const isComplete = code.length === CODE_LENGTH;
  const isExpired = step === "code" && expiresIn <= 0;

  useEffect(() => {
    api<{ data: SuperConfig }>("/auth/super-admin/config")
      .then((result) => setConfig(result.data))
      .catch(() => setConfig({ email: "", googleClientId: null }));
  }, []);

  // Countdown timers while on verification step
  useEffect(() => {
    if (step !== "code") return;
    const id = window.setInterval(() => {
      setExpiresIn((prev) => (prev > 0 ? prev - 1 : 0));
      setResendIn((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [step]);

  // Focus first OTP box when entering code step
  useEffect(() => {
    if (step === "code") {
      window.requestAnimationFrame(() => {
        otpRefs.current[0]?.focus();
      });
    }
  }, [step]);

  async function requestCode(mode: "otp" | "resend") {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) return;

    setAction(mode);
    setPending(true);
    setError("");
    setNotice("");
    setDevCode("");
    try {
      const result = await api<{ data: { message: string; devCode?: string } }>("/auth/super-admin/google", {
        method: "POST",
        body: { email: normalizedEmail },
      });
      setNotice(result.data.message);
      setDevCode(result.data.devCode ?? "");
      setDigits(Array(CODE_LENGTH).fill(""));
      lastAutoSubmitted.current = "";
      setExpiresIn(OTP_TTL_SECONDS);
      setResendIn(RESEND_COOLDOWN_SECONDS);
      setStep("code");
      if (mode === "resend") {
        window.requestAnimationFrame(() => otpRefs.current[0]?.focus());
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not send sign-in code. Try again.");
    } finally {
      setPending(false);
    }
  }

  async function verifyCode(codeValue: string) {
    if (codeValue.length !== CODE_LENGTH || pending) return;
    setAction("verify");
    setPending(true);
    setError("");
    try {
      await api("/auth/super-admin/verify", {
        method: "POST",
        body: { code: codeValue, email: email.trim().toLowerCase() },
      });
      navigate("/", { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Verification failed. Check the code and try again.");
      window.requestAnimationFrame(() => {
        otpRefs.current[CODE_LENGTH - 1]?.focus();
        otpRefs.current[CODE_LENGTH - 1]?.select();
      });
    } finally {
      setPending(false);
    }
  }

  // Auto-submit once when all 6 digits are entered
  useEffect(() => {
    if (step !== "code" || !isComplete || isExpired || pending) return;
    if (lastAutoSubmitted.current === code) return;
    lastAutoSubmitted.current = code;
    void verifyCode(code);
  }, [step, isComplete, isExpired, pending, code]);

  async function signInWithGoogle(credential: string) {
    setAction("google");
    setPending(true);
    setError("");
    try {
      await api("/auth/super-admin/google", { method: "POST", body: { credential } });
      navigate("/", { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Google sign-in failed.");
      setPending(false);
    }
  }

  onGoogle.current = (credential) => {
    void signInWithGoogle(credential);
  };

  useEffect(() => {
    const result = takeGoogleResult();
    if (result.error) setError(result.error);
    if (result.credential) onGoogle.current(result.credential);
  }, []);

  function startGoogle() {
    const clientId = config?.googleClientId;
    if (!clientId) {
      setError("Google sign-in is not available right now.");
      return;
    }
    const nonce = crypto.randomUUID().replace(/-/g, "");
    rememberGoogleNonce(nonce);
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: window.location.origin,
      response_type: "id_token",
      response_mode: "fragment",
      scope: "openid email profile",
      nonce,
      prompt: "select_account",
    });
    window.location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
  }

  function applyPastedCode(raw: string, startIndex = 0) {
    const clean = raw.replace(/\D/g, "").slice(0, CODE_LENGTH);
    if (!clean) return;
    setError("");
    lastAutoSubmitted.current = "";
    setDigits((prev) => {
      const next = [...prev];
      const offset = clean.length >= CODE_LENGTH ? 0 : startIndex;
      for (let i = 0; i < clean.length && offset + i < CODE_LENGTH; i += 1) {
        next[offset + i] = clean[i];
      }
      return next;
    });
    const nextFocus = Math.min(CODE_LENGTH - 1, (clean.length >= CODE_LENGTH ? 0 : startIndex) + clean.length);
    window.requestAnimationFrame(() => otpRefs.current[nextFocus]?.focus());
  }

  function handleDigitChange(index: number, raw: string) {
    const cleaned = raw.replace(/\D/g, "");
    setError("");
    lastAutoSubmitted.current = "";

    if (cleaned.length > 1) {
      applyPastedCode(cleaned, index);
      return;
    }

    const digit = cleaned.slice(-1);
    setDigits((prev) => {
      const next = [...prev];
      next[index] = digit;
      return next;
    });

    if (digit && index < CODE_LENGTH - 1) {
      otpRefs.current[index + 1]?.focus();
    }
  }

  function handleDigitKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace") {
      if (digits[index]) {
        event.preventDefault();
        setError("");
        lastAutoSubmitted.current = "";
        setDigits((prev) => {
          const next = [...prev];
          next[index] = "";
          return next;
        });
      } else if (index > 0) {
        event.preventDefault();
        setError("");
        lastAutoSubmitted.current = "";
        setDigits((prev) => {
          const next = [...prev];
          next[index - 1] = "";
          return next;
        });
        otpRefs.current[index - 1]?.focus();
      }
    } else if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      otpRefs.current[index - 1]?.focus();
    } else if (event.key === "ArrowRight" && index < CODE_LENGTH - 1) {
      event.preventDefault();
      otpRefs.current[index + 1]?.focus();
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLInputElement>, index: number) {
    const pasted = event.clipboardData.getData("text");
    if (!pasted) return;
    event.preventDefault();
    applyPastedCode(pasted, index);
  }

  function onSendOtp(event: FormEvent) {
    event.preventDefault();
    void requestCode("otp");
  }

  function onCodeSubmit(event: FormEvent) {
    event.preventDefault();
    lastAutoSubmitted.current = code;
    void verifyCode(code);
  }

  function goBackToEmail() {
    setStep("choose");
    setDigits(Array(CODE_LENGTH).fill(""));
    lastAutoSubmitted.current = "";
    setDevCode("");
    setNotice("");
    setError("");
  }

  return (
    <div className="flex min-h-[100dvh] w-full flex-col bg-card sm:items-center sm:justify-center sm:bg-canvas sm:px-6 sm:py-10">
      <section className="login-card flex w-full flex-1 flex-col overflow-hidden bg-card sm:flex-initial sm:max-w-[440px] sm:rounded-[12px] sm:border sm:border-line sm:shadow-[0_0_0_1px_oklch(0_0_0/0.05),0_4px_16px_oklch(0_0_0/0.06)] md:max-w-[460px] dark:sm:shadow-[0_0_0_1px_oklch(1_0_0/0.08),0_8px_24px_oklch(0_0_0/0.35)]">
        {/* Flush Steel Hull Brand Header (full-bleed edge-to-edge on mobile) */}
        <div className="bg-sidebar px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-4 text-white sm:px-7 sm:py-5">
          <div className="flex items-center justify-between gap-3">
            <img src="/logos/logo-dark.svg" alt="AxetPro" className="h-8 w-auto sm:h-9" />
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-[6px] bg-white/10 px-2.5 py-1 text-xs font-medium text-sidebar-muted">
              <ShieldCheck className="h-3.5 w-3.5 text-[#5EEAD4]" strokeWidth={1.75} aria-hidden="true" />
              Admin portal
            </span>
          </div>
        </div>
        <div className="h-[3px] w-full shrink-0 bg-brand" aria-hidden="true" />

        <div className="flex flex-1 flex-col justify-between px-4 py-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:block sm:px-7 sm:py-7">
          {step === "choose" ? (
            <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center sm:block sm:max-w-none">
              <h1 className="font-display text-[1.75rem] leading-tight font-semibold tracking-tight text-ink sm:text-[1.95rem]">
                Sign in to AxetPro
              </h1>
              <p className="mt-1.5 text-sm leading-6 text-muted">
                Enter your authorized super admin email to receive a 6-digit verification code, or continue with Google.
              </p>

              <form onSubmit={onSendOtp} className="mt-6">
                <div>
                  <label className="block text-sm font-medium text-ink" htmlFor="email">
                    Email address
                  </label>
                  <span className="relative mt-1.5 block">
                    <Mail
                      className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    <input
                      id="email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      placeholder="admin@company.com"
                      value={email}
                      onChange={(event) => {
                        setEmail(event.target.value);
                        setError("");
                      }}
                      required
                      className="h-12 w-full rounded-[6px] border border-line bg-card pe-3 ps-9 text-base text-ink outline-none transition-[border-color,box-shadow] duration-150 ease-out placeholder:text-muted hover:border-brand-mid focus:border-brand focus:ring-2 focus:ring-brand/25 sm:h-11 sm:text-sm"
                    />
                  </span>
                </div>

                {error ? (
                  <div
                    role="alert"
                    className="mt-4 flex items-start gap-2.5 rounded-[8px] border border-status-danger/25 bg-status-danger-bg px-3.5 py-2.5 text-xs leading-5 text-status-danger"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                ) : null}

                <button
                  type="submit"
                  className="mt-4 inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-[6px] bg-brand px-4 text-sm font-medium text-white shadow-[0_1px_2px_oklch(0_0_0/0.14)] transition-[transform,background-color] duration-150 ease-out hover:bg-brand-strong active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100 sm:h-11"
                  disabled={pending || !email.trim()}
                >
                  {pending && action === "otp" ? <Spinner /> : null}
                  {pending && action === "otp" ? "Sending code..." : "Send sign-in code"}
                </button>

                <div className="my-5 flex items-center gap-3">
                  <span className="h-px flex-1 bg-line" />
                  <span className="text-xs text-muted">or</span>
                  <span className="h-px flex-1 bg-line" />
                </div>

                {config === null ? (
                  <div className="skeleton h-12 w-full rounded-[6px] sm:h-11" aria-hidden="true" />
                ) : (
                  <button
                    type="button"
                    className="elevation-control inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2.5 rounded-[6px] bg-card px-4 text-sm font-medium text-ink transition-[transform,background-color,box-shadow] duration-150 ease-out hover:bg-brand-soft active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100 sm:h-11"
                    onClick={startGoogle}
                    disabled={pending}
                  >
                    <GoogleMark />
                    {pending && action === "google" ? "Checking Google account..." : "Continue with Google"}
                  </button>
                )}
              </form>
            </div>
          ) : (
            <form onSubmit={onCodeSubmit} className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center sm:block sm:max-w-none">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={goBackToEmail}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] py-1 pe-2 text-xs font-medium text-muted transition-colors duration-150 hover:text-ink"
                >
                  <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  Change email
                </button>
                <span className="text-xs font-medium text-muted tabular-nums">Step 2 of 2</span>
              </div>

              <h1 className="mt-3 font-display text-[1.75rem] leading-tight font-semibold tracking-tight text-ink sm:text-[1.95rem]">
                Enter sign-in code
              </h1>
              <p className="mt-1.5 text-sm leading-6 text-muted">
                We sent a 6-digit verification code to{" "}
                <strong className="font-medium break-all text-ink">{email.trim().toLowerCase()}</strong>.
              </p>

              {notice && !devCode ? (
                <div className="mt-4 flex items-start gap-2 rounded-[8px] border border-status-ok/20 bg-status-ok-bg px-3 py-2 text-xs leading-5 text-status-ok">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span>{notice}</span>
                </div>
              ) : null}

              {devCode ? (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-status-warn/30 bg-status-warn-bg px-3.5 py-2.5 text-xs text-status-warn">
                  <div className="min-w-0">
                    <span className="block font-medium">Development code (Gmail not configured)</span>
                    <span className="mt-0.5 block font-display text-lg font-semibold tracking-[0.14em] tabular-nums">
                      {devCode}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => applyPastedCode(devCode, 0)}
                    className="elevation-control h-9 shrink-0 cursor-pointer rounded-[6px] bg-card px-3 text-xs font-medium text-ink transition-[transform,background-color] duration-150 ease-out hover:bg-brand-soft active:scale-[0.96] sm:h-8"
                  >
                    Fill code
                  </button>
                </div>
              ) : null}

              {/* 6-Box Segmented OTP Input */}
              <div className="mt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-sm font-medium text-ink" htmlFor="otp-0">
                    Verification code
                  </label>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 text-xs font-medium tabular-nums",
                      isExpired ? "text-status-danger" : expiresIn <= 60 ? "text-status-warn" : "text-muted",
                    )}
                  >
                    <Clock className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                    {isExpired ? "Code expired" : `Expires in ${formatTimer(expiresIn)}`}
                  </span>
                </div>

                <div className="mt-2.5 grid grid-cols-6 gap-1.5 min-[380px]:gap-2 sm:gap-2.5" role="group" aria-label="6-digit sign-in code">
                  {digits.map((digit, index) => (
                    <input
                      key={index}
                      id={`otp-${index}`}
                      ref={(el) => {
                        otpRefs.current[index] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      autoComplete={index === 0 ? "one-time-code" : "off"}
                      aria-label={`Digit ${index + 1} of ${CODE_LENGTH}`}
                      maxLength={CODE_LENGTH}
                      value={digit}
                      disabled={pending}
                      onFocus={(event) => event.target.select()}
                      onChange={(event) => handleDigitChange(index, event.target.value)}
                      onKeyDown={(event) => handleDigitKeyDown(index, event)}
                      onPaste={(event) => handlePaste(event, index)}
                      className={cn(
                        "h-12 w-full rounded-[6px] border bg-card text-center font-display text-xl font-semibold text-ink tabular-nums outline-none transition-[border-color,box-shadow,background-color] duration-150 ease-out min-[380px]:h-13 min-[380px]:text-2xl sm:h-14",
                        error
                          ? "border-status-danger focus:border-status-danger focus:ring-2 focus:ring-status-danger/25"
                          : digit
                            ? "border-brand bg-brand-soft/35 focus:border-brand focus:ring-2 focus:ring-brand/25"
                            : "border-line hover:border-brand-mid focus:border-brand focus:ring-2 focus:ring-brand/25",
                      )}
                    />
                  ))}
                </div>
                <p className="mt-2 text-xs text-muted">
                  Tip: Paste the full 6-digit code from your email into any box.
                </p>
              </div>

              {error ? (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-2.5 rounded-[8px] border border-status-danger/25 bg-status-danger-bg px-3.5 py-2.5 text-xs leading-5 text-status-danger"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span>{error}</span>
                </div>
              ) : null}

              <button
                type="submit"
                className="mt-5 inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-[6px] bg-brand px-4 text-sm font-medium text-white shadow-[0_1px_2px_oklch(0_0_0/0.14)] transition-[transform,background-color] duration-150 ease-out hover:bg-brand-strong active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100 sm:h-11"
                disabled={pending || !isComplete || isExpired}
              >
                {pending && action === "verify" ? <Spinner /> : null}
                {pending && action === "verify" ? "Verifying code..." : "Verify and sign in"}
              </button>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-xs">
                <span className="text-muted">Did not receive the email?</span>
                <button
                  type="button"
                  disabled={pending || resendIn > 0}
                  onClick={() => void requestCode("resend")}
                  className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 font-medium text-brand-deep transition-colors duration-150 hover:underline disabled:cursor-not-allowed disabled:text-muted disabled:no-underline"
                >
                  <RefreshCw
                    className={cn("h-3.5 w-3.5", pending && action === "resend" && "animate-spin")}
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  {pending && action === "resend"
                    ? "Sending new code..."
                    : resendIn > 0
                      ? `Resend in ${resendIn}s`
                      : "Resend code"}
                </button>
              </div>
            </form>
          )}

          <p className="mt-6 text-center text-xs text-muted sm:hidden">
            AxetPro Operations Platform, authorized administrators only
          </p>
        </div>
      </section>

      <p className="mt-5 hidden text-center text-xs text-muted sm:block">
        AxetPro Operations Platform, authorized administrators only
      </p>
    </div>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="h-4.5 w-4.5 shrink-0" aria-hidden="true">
      <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303C33.654 32.657 29.083 36 24 36c-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z" />
      <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z" />
      <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0 1 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z" />
      <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z" />
    </svg>
  );
}

function Spinner() {
  return <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" aria-hidden="true" />;
}
