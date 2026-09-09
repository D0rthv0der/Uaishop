import { redirect } from "next/navigation";
import { getResetFlow } from "@/lib/passwordReset";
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
      initialCooldown={
        flow.sentAt ? Math.max(0, 60 - Math.floor((Date.now() - flow.sentAt) / 1000)) : 60
      }
    />
  );
}
