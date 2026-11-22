import { useForm } from "@tanstack/react-form";
import { ArrowRight, BriefcaseBusiness, ShieldCheck, Users } from "lucide-react";
import { InputField } from "@/components/ui/InputField";
import { Button } from "@/components/ui/button";

type LoginRole = "admin" | "staff";

const LoginPage = () => {
  const form = useForm({
    defaultValues: {
      role: "admin" as LoginRole,
      username: "",
      password: "",
    },
    onSubmit: async ({ value }) => {
      // Connect these credentials and the selected role to your authentication flow.
      void value;
    },
  });

  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-100 p-4 text-zinc-950 sm:px-8">
      <section className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-xl shadow-zinc-900/10 lg:min-h-[620px] lg:grid-cols-[0.9fr_1.1fr]">
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-zinc-950 p-10 text-white lg:flex">
          <div className="absolute -right-24 -top-24 size-80 rounded-full border border-white/10" />
          <div className="absolute -right-10 -top-10 size-52 rounded-full border border-white/10" />
          <div className="relative flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-xl bg-white text-zinc-950">
              <BriefcaseBusiness className="size-5" aria-hidden="true" />
            </div>
            <span className="text-sm font-semibold tracking-wide">CASEFLOW</span>
          </div>

          <div className="relative max-w-sm">
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-zinc-400">Case management, made clear</p>
            <h1 className="text-4xl font-semibold leading-tight tracking-tight">Your work deserves a better workspace.</h1>
            <p className="mt-5 text-sm leading-6 text-zinc-400">Sign in to securely manage case records, documents, and your team's work.</p>
          </div>

          <div className="relative flex items-center gap-2 text-xs text-zinc-500">
            <ShieldCheck className="size-4" aria-hidden="true" />
            <span>Secure access for your legal team</span>
          </div>
        </aside>

        <div className="flex items-center justify-center px-6 py-10 sm:px-12 lg:px-14">
          <div className="w-full max-w-md">
            <div className="mb-8 lg:hidden">
              <div className="mb-5 flex size-11 items-center justify-center rounded-xl bg-zinc-950 text-white">
                <BriefcaseBusiness className="size-5" aria-hidden="true" />
              </div>
              <p className="text-xs font-semibold tracking-[0.18em] text-zinc-500">CASEFLOW</p>
            </div>

            <div className="mb-8">
              <p className="mb-2 text-sm font-medium text-zinc-500">Welcome back</p>
              <h2 className="text-3xl font-semibold tracking-tight">Sign in to your account</h2>
              <p className="mt-2 text-sm text-zinc-500">Enter your details to continue to your workspace.</p>
            </div>

            <form
              className="space-y-5"
              onSubmit={(event) => {
                event.preventDefault();
                event.stopPropagation();
                void form.handleSubmit();
              }}
            >
              <form.Field name="role">
                {(field) => (
                  <fieldset className="space-y-2">
                    <legend className="mb-2 text-sm font-medium">Sign in as</legend>
                    <div className="grid grid-cols-2 gap-3">
                      <label className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 transition-colors ${field.state.value === "admin" ? "border-zinc-950 bg-zinc-50 ring-1 ring-zinc-950" : "border-zinc-200 hover:bg-zinc-50"}`}>
                        <input
                          className="sr-only"
                          type="radio"
                          name={field.name}
                          value="admin"
                          checked={field.state.value === "admin"}
                          onChange={() => field.handleChange("admin")}
                        />
                        <ShieldCheck className="size-4 text-zinc-700" aria-hidden="true" />
                        <span className="text-sm font-medium">Admin</span>
                      </label>
                      <label className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 transition-colors ${field.state.value === "staff" ? "border-zinc-950 bg-zinc-50 ring-1 ring-zinc-950" : "border-zinc-200 hover:bg-zinc-50"}`}>
                        <input
                          className="sr-only"
                          type="radio"
                          name={field.name}
                          value="staff"
                          checked={field.state.value === "staff"}
                          onChange={() => field.handleChange("staff")}
                        />
                        <Users className="size-4 text-zinc-700" aria-hidden="true" />
                        <span className="text-sm font-medium">Staff</span>
                      </label>
                    </div>
                  </fieldset>
                )}
              </form.Field>

              <form.Field
                name="username"
                validators={{ onChange: ({ value }) => value.trim() ? undefined : "Username is required." }}
              >
                {(field) => (
                  <InputField
                    label="Username"
                    id={field.name}
                    name={field.name}
                    type="text"
                    placeholder="Enter your username"
                    autoComplete="username"
                    required
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                  />
                )}
              </form.Field>
              <form.Field
                name="password"
                validators={{ onChange: ({ value }) => value ? undefined : "Password is required." }}
              >
                {(field) => (
                  <InputField
                    label="Password"
                    id={field.name}
                    name={field.name}
                    type="password"
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    required
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                  />
                )}
              </form.Field>

              <Button type="submit" className="h-11 w-full justify-between rounded-xl px-4 text-sm">
                <span>Sign in</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            </form>

            <p className="mt-6 text-center text-xs leading-5 text-zinc-500">Having trouble signing in? Contact your system administrator.</p>
          </div>
        </div>
      </section>
    </main>
  );
};

export default LoginPage;
