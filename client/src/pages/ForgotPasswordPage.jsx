import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const { forgotPassword, resetPassword } = useAuth();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [resetPreview, setResetPreview] = useState("");
  const [form, setForm] = useState({
    email: "",
    code: "",
    password: "",
    confirmPassword: "",
  });

  const requestCode = async (event) => {
    event.preventDefault();
    setLoading(true);
    try {
      const data = await forgotPassword({ email: form.email });
      setResetPreview(data.resetCodePreview || "");
      setStep(2);
    } finally {
      setLoading(false);
    }
  };

  const submitReset = async (event) => {
    event.preventDefault();
    if (form.password !== form.confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      await resetPassword({
        email: form.email,
        code: form.code,
        password: form.password,
      });
      navigate("/login", { replace: true });
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="auth-screen">
      <div className="container auth-single">
        <div className="card auth-card auth-card--single">
          <div className="card__body stack">
            <div>
              <p className="card__title">Forgot Password</p>
              <p className="card__sub">Request a reset code and set a new password for your AutoMart account.</p>
            </div>

            {step === 1 ? (
              <form className="stack" onSubmit={requestCode}>
                <input
                  className="input"
                  type="email"
                  placeholder="Enter your email"
                  value={form.email}
                  onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
                  required
                />
                <button className="btn btn--primary" type="submit" disabled={loading}>
                  {loading ? "Generating..." : "Send Reset Code"}
                </button>
              </form>
            ) : (
              <form className="stack" onSubmit={submitReset}>
                <div className="surface auth-helper">
                  <strong>Reset code preview</strong>
                  <span>
                    {resetPreview || "If your backend email transport is configured later, this preview can be hidden."}
                  </span>
                </div>
                <input
                  className="input"
                  placeholder="6-digit reset code"
                  value={form.code}
                  onChange={(event) => setForm((current) => ({ ...current, code: event.target.value }))}
                  required
                />
                <input
                  className="input"
                  type="password"
                  placeholder="New password"
                  value={form.password}
                  onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
                  required
                />
                <input
                  className="input"
                  type="password"
                  placeholder="Confirm new password"
                  value={form.confirmPassword}
                  onChange={(event) => setForm((current) => ({ ...current, confirmPassword: event.target.value }))}
                  required
                />
                <button className="btn btn--primary" type="submit" disabled={loading}>
                  {loading ? "Resetting..." : "Reset Password"}
                </button>
              </form>
            )}

            <div className="divider" />
            <p className="small muted">
              Remembered your password? <Link className="btn--link" to="/login">Go back to login</Link>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
