import { redirect } from "next/navigation";

export default function ResetarSenhaPage() {
  redirect("/auth/esqueci-senha");
}
