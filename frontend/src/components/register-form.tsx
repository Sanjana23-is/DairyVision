import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { Eye, EyeOff, User, Mail, Lock } from "lucide-react";

interface RegisterFormProps extends React.ComponentProps<"form"> {
  onSuccess?: () => void;
}

export function RegisterForm({ className, onSuccess, ...props }: RegisterFormProps) {
  const { t } = useLanguage();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (!fullName.trim() || !email.trim() || !password.trim() || !confirmPassword.trim()) {
      setError(t("reg.err_fill_all", "Please fill in all fields."));
      return;
    }

    if (password.length < 8) {
      setError(t("reg.err_pw_len", "Password must be at least 8 characters long."));
      return;
    }

    if (password !== confirmPassword) {
      setError(t("reg.err_pw_match", "Passwords do not match. Please verify your password."));
      return;
    }

    setIsSubmitting(true);
    try {
      await register({
        email: email.trim(),
        password,
        full_name: fullName.trim(),
      });
      if (onSuccess) {
        onSuccess();
      } else {
        navigate("/select-farm");
      }
    } catch (err: any) {
      const detail = err.response?.data?.detail;
      if (typeof detail === "string" && detail.trim()) {
        setError(detail);
      } else {
        setError(t("reg.err_generic", "We could not create your account right now. Please try again."));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form className={cn("flex flex-col gap-4 text-slate-900 font-sans", className)} onSubmit={handleSubmit} {...props}>
      <FieldGroup>
        <div className="flex flex-col text-left mb-1">
          <span className="text-[11.5px] font-semibold uppercase tracking-wider text-emerald-600">
            {t("reg.badge", "START FREE")}
          </span>
          <h2 className="text-[26px] lg:text-[29px] font-bold tracking-tight text-slate-900 mt-1 leading-snug">
            {t("reg.title", "Create your account")}
          </h2>
          <p className="text-[14px] font-normal text-slate-500 mt-0.5">
            {t("reg.subtitle", "Join modern dairy operations scaling with AI.")}
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-normal text-rose-700 shadow-sm animate-in fade-in">
            {error}
          </div>
        )}

        <Field>
          <FieldLabel htmlFor="fullName" className="text-[13px] font-medium text-slate-700 mb-1 block">
            {t("reg.full_name", "Full name")}
          </FieldLabel>
          <div className="relative">
            <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
            <Input
              id="fullName"
              type="text"
              placeholder={t("reg.name_placeholder", "e.g. Sanjana")}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              autoComplete="name"
              className="h-11 pl-10 text-[14px] font-normal bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 focus-visible:border-emerald-600 focus-visible:ring-emerald-600/20 rounded-xl"
            />
          </div>
        </Field>

        <Field>
          <FieldLabel htmlFor="email" className="text-[13px] font-medium text-slate-700 mb-1 block">
            {t("auth.email_label", "Email address")}
          </FieldLabel>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
            <Input
              id="email"
              type="email"
              placeholder="you@farm.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              className="h-11 pl-10 text-[14px] font-normal bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 focus-visible:border-emerald-600 focus-visible:ring-emerald-600/20 rounded-xl"
            />
          </div>
        </Field>

        <Field>
          <FieldLabel htmlFor="password" className="text-[13px] font-medium text-slate-700 mb-1 block">
            {t("reg.password", "Password")}
          </FieldLabel>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder={t("reg.pw_placeholder", "At least 8 characters")}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="new-password"
              className="h-11 pl-10 pr-10 text-[14px] font-normal bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 focus-visible:border-emerald-600 focus-visible:ring-emerald-600/20 rounded-xl"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors p-1"
              aria-label={showPassword ? t("reg.hide_pw", "Hide password") : t("reg.show_pw", "Show password")}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </Field>

        <Field>
          <FieldLabel htmlFor="confirmPassword" className="text-[13px] font-medium text-slate-700 mb-1 block">
            {t("reg.confirm_pw", "Confirm password")}
          </FieldLabel>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
            <Input
              id="confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              placeholder={t("reg.confirm_placeholder", "Re-enter your password")}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              autoComplete="new-password"
              className="h-11 pl-10 pr-10 text-[14px] font-normal bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 focus-visible:border-emerald-600 focus-visible:ring-emerald-600/20 rounded-xl"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors p-1"
              aria-label={showConfirmPassword ? t("reg.hide_pw", "Hide password") : t("reg.show_pw", "Show password")}
            >
              {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </Field>

        <Field className="pt-2">
          <Button
            type="submit"
            disabled={isSubmitting}
            className="h-12 w-full bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-medium text-[15px] rounded-xl shadow-sm transition-all duration-150 border-0"
          >
            {isSubmitting ? t("reg.submitting", "Creating workspace...") : t("reg.submit", "Create account")}
          </Button>
        </Field>

        <p className="text-center text-xs font-normal text-slate-500 pt-2">
          {t("reg.have_account", "Already have an account?")}{" "}
          <Link to="/login" className="font-medium text-emerald-600 hover:text-emerald-700 transition-colors">
            {t("reg.sign_in", "Sign in")}
          </Link>
        </p>
      </FieldGroup>
    </form>
  );
}
