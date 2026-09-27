import { redirect } from "next/navigation";
import { getResetFlow } from "@/lib/passwordReset";
import { NovaSenhaForm } from "./NovaSenhaForm";

export default async function NovaSenhaPage() {
  const flow = await getResetFlow();
  if (!flow) {
    redirect("/auth/esqueci-senha");
  }
  if (flow.step !== "senha") {
    redirect("/auth/esqueci-senha/codigo");
  }
  return <NovaSenhaForm origem={flow.origem} />;
}
