"use client";

import { useState, useTransition, type ComponentType, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useFormik } from "formik";
import { CircleAlert, Eye, EyeOff, FlaskConical, LoaderCircle, Lock, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signIn } from "@/lib/actions/auth";
import { signInSchema } from "@/lib/schemas";

const inputClass =
  "h-12 rounded-[14px] border-brand-100 bg-brand-50/60 pl-11 text-[15px] transition-[border-color,box-shadow,background-color] placeholder:text-slate-400 hover:border-brand-200 focus-visible:border-brand-500 focus-visible:bg-white focus-visible:ring-4 focus-visible:ring-brand-500/15 md:text-[15px]";

export type DemoAccount = { email: string; role: string; note: string };

export function LoginForm({ next, demo }: { next: string | null; demo?: { accounts: DemoAccount[]; password: string } }) {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  // Keeps the button busy until the dashboard has rendered, not just until the action returns.
  const [navigating, startNavigation] = useTransition();

  const { values, errors, touched, isSubmitting, handleChange, handleBlur, handleSubmit, setFieldValue, setValues, setErrors } =
    useFormik({
      initialValues: { email: "", password: "", remember: true },
      validationSchema: signInSchema,
      onSubmit: async (input) => {
        setFormError(null);
        const result = await signIn(input, next);
        if (!result.ok) {
          if (result.error.fieldErrors) setErrors(result.error.fieldErrors);
          setFormError(result.error.message);
          return;
        }
        startNavigation(() => router.replace(result.data.redirectTo));
      },
    });

  const emailError = touched.email ? errors.email : undefined;
  const passwordError = touched.password ? errors.password : undefined;

  return (
    <>
      {/* method=post: if it is submitted before hydration, credentials never end up in the URL. */}
      <form noValidate method="post" onSubmit={handleSubmit} className="space-y-5">
        {formError && (
          <p role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-[13px] text-rose-800">
            <CircleAlert className="mt-0.5 size-4 shrink-0" />
            {formError}
          </p>
        )}

        <Field id="email" label="Work email" icon={Mail} error={emailError}>
          <Input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="username"
            placeholder="you@company.com"
            value={values.email}
            onChange={handleChange}
            onBlur={handleBlur}
            aria-invalid={Boolean(emailError)}
            aria-describedby={emailError ? "email-error" : undefined}
            className={inputClass}
          />
        </Field>

        <Field id="password" label="Password" icon={Lock} error={passwordError}>
          <Input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Enter your password"
            value={values.password}
            onChange={handleChange}
            onBlur={handleBlur}
            aria-invalid={Boolean(passwordError)}
            aria-describedby={passwordError ? "password-error" : undefined}
            className={`${inputClass} pr-12`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((shown) => !shown)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-1.5 my-auto grid size-9 place-items-center rounded-lg text-slate-400 transition-colors outline-none hover:bg-brand-50 hover:text-brand-700 focus-visible:ring-3 focus-visible:ring-brand-500/40"
          >
            {showPassword ? <EyeOff className="size-4.5" /> : <Eye className="size-4.5" />}
          </button>
        </Field>

        <div className="flex items-center gap-2.5 pt-0.5">
          <Checkbox
            id="remember"
            checked={values.remember}
            onCheckedChange={(checked) => setFieldValue("remember", checked === true)}
          />
          <Label htmlFor="remember" className="cursor-pointer text-[13px] font-medium text-muted-foreground">
            Keep me signed in on this device
          </Label>
        </div>

        <Button
          type="submit"
          disabled={isSubmitting || navigating}
          className="group/submit relative h-12 w-full gap-2 overflow-hidden rounded-[14px] bg-linear-to-br from-violet-500 via-violet-600 to-purple-700 text-[15px] font-semibold text-white shadow-[0_14px_30px_-12px_rgb(124_58_237/0.9),inset_0_1px_0_rgb(255_255_255/0.25)] transition-[translate,box-shadow] hover:-translate-y-px hover:shadow-[0_20px_40px_-14px_rgb(124_58_237/0.9),inset_0_1px_0_rgb(255_255_255/0.25)] focus-visible:border-violet-400 focus-visible:ring-violet-500/40 disabled:opacity-80"
        >
          <span
            aria-hidden
            className="pointer-events-none absolute inset-y-0 left-0 w-1/3 -translate-x-full skew-x-[-20deg] bg-linear-to-r from-transparent via-white/35 to-transparent transition-transform duration-700 ease-out group-hover/submit:translate-x-[350%]"
          />
          {isSubmitting || navigating ? (
            <>
              <LoaderCircle className="animate-spin" />
              Signing in…
            </>
          ) : (
            <>Sign in</>
          )}
        </Button>
      </form>

      {demo && (
        <div className="mt-6 rounded-2xl border border-cyan-200/80 bg-linear-to-br from-cyan-50/80 to-white p-4">
          <p className="flex items-center gap-1.5 text-[12.5px] font-bold text-ink-900">
            <FlaskConical className="size-3.5 text-spark-600" />
            Demo accounts
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            The admin API isn&apos;t connected. Every sample account uses the password{" "}
            <code className="rounded bg-white px-1 py-0.5 font-mono text-[11.5px] text-ink-900 ring-1 ring-cyan-200">{demo.password}</code>.
          </p>
          <ul className="mt-3 space-y-1.5">
            {demo.accounts.map((account) => (
              <li key={account.email}>
                <button
                  type="button"
                  onClick={() => {
                    setFormError(null);
                    void setValues({ email: account.email, password: demo.password, remember: values.remember });
                  }}
                  className="flex w-full items-center justify-between gap-3 rounded-xl bg-white px-3 py-2 text-left ring-1 ring-cyan-100 transition-colors outline-none hover:bg-cyan-50 focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <span className="min-w-0">
                    <span className="block text-[12.5px] font-bold text-ink-900">{account.role}</span>
                    <span className="block truncate text-[11.5px] text-muted-foreground">{account.note}</span>
                  </span>
                  <span className="shrink-0 text-[11.5px] font-semibold text-brand-700">Use</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}

function Field({
  id,
  label,
  icon: Icon,
  error,
  children,
}: {
  id: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <Label htmlFor={id} className="text-[13px] font-semibold text-brand-950">
          <Icon className="size-4 text-brand-700" />
          {label}
        </Label>
      </div>
      <div className="group/field relative">
        <Icon className="pointer-events-none absolute top-1/2 left-4 size-4.5 -translate-y-1/2 text-slate-400 transition-colors group-focus-within/field:text-brand-600" />
        {children}
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-2 flex items-center gap-1.5 text-[13px] text-destructive">
          <CircleAlert className="size-3.5 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}
