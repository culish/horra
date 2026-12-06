"use client";

import { login, setupFirstAdmin } from "@/app/admin/actions";
import { ActionForm } from "./forms";

export function LoginForm() {
  return (
    <ActionForm
      action={login}
      submit="Masuk"
      fields={[
        { name: "email", label: "Email", type: "email", required: true, autoComplete: "username" },
        { name: "password", label: "Password", type: "password", required: true, autoComplete: "current-password" },
      ]}
    />
  );
}

export function SetupForm() {
  return (
    <ActionForm
      action={setupFirstAdmin}
      submit="Buat admin pertama"
      fields={[
        {
          name: "setupKey",
          label: "Kunci setup (ADMIN_SETUP_KEY)",
          type: "password",
          required: true,
          autoComplete: "off",
        },
        { name: "name", label: "Nama", required: true, autoComplete: "name" },
        { name: "email", label: "Email", type: "email", required: true, autoComplete: "username" },
        {
          name: "password",
          label: "Password",
          type: "password",
          required: true,
          hint: "Minimal 10 karakter.",
          autoComplete: "new-password",
          half: true,
        },
        {
          name: "confirm",
          label: "Ulangi password",
          type: "password",
          required: true,
          autoComplete: "new-password",
          half: true,
        },
      ]}
    />
  );
}
