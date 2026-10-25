import { redirect } from "next/navigation";
import { getResetFlow, resendCooldownSeconds } from "@/lib/passwordReset";
import { CodeForm } from "./CodeForm";

export default async function CodigoPage() {
  const flow = await getResetFlow();
  if (!flow) {
    redirect("/auth/esqueci-senha");
  }
  if (flow.step === "senha") {
    redirect("/auth/esqueci-senha/nova-senha");
  }
  return (
    <CodeForm
      email={flow.email}
      origem={flow.origem}
      initialCooldown={resendCooldownSeconds(flow.sentAt)}
    />
  );
}
