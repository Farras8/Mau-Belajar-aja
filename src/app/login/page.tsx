import { redirect } from "next/navigation";
import { hasSession, readLoginConfig } from "../../auth/session";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  if (await hasSession()) redirect("/");

  return <LoginForm configured={readLoginConfig() !== null} />;
}
