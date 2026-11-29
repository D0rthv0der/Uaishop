"use client";

import { useState, useCallback, useRef } from "react";
import Cropper, { type Area } from "react-easy-crop";
import { updateProfile, deactivateAccount } from "@/app/actions/user";
import { requestPasswordChangeFromProfile } from "@/app/actions/auth";
import { Trash2, Check, Upload, X, Pencil, Mail } from "lucide-react";
import { useRouter } from "next/navigation";
import { UserAvatar } from "@/components/UserAvatar";
import { displayPersonName, formatPhoneBR, personNameFields, phoneDigits } from "@/lib/validations";
import { PhoneField } from "@/components/PhoneField";
import { MAX_PROFILE_PHOTO_BYTES, imageTooLargeMessage } from "@/lib/imageFile";

// Utility to create a cropped image Blob
const createImage = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener("load", () => resolve(image));
    image.addEventListener("error", (error) => reject(error));
    image.src = url;
  });

async function getCroppedImg(
  imageSrc: string,
  pixelCrop: { x: number; y: number; width: number; height: number }
): Promise<File | null> {
  const image = await createImage(imageSrc);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  canvas.width = pixelCrop.width;
  canvas.height = pixelCrop.height;
  ctx.drawImage(image, pixelCrop.x, pixelCrop.y, pixelCrop.width, pixelCrop.height, 0, 0, pixelCrop.width, pixelCrop.height);
  return new Promise((resolve) => {
    canvas.toBlob((file) => {
      resolve(file ? new File([file], "cropped.jpg", { type: "image/jpeg" }) : null);
    }, "image/jpeg");
  });
}

function ReadField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-semibold text-earth-500 uppercase tracking-wider mb-1">{label}</p>
      <p className="text-earth-900 font-medium">{value || "—"}</p>
    </div>
  );
}

type ProfileUser = {
  nome: string;
  sobrenome: string | null;
  email: string;
  telefone: string | null;
  cpf: string | null;
  cnpj: string | null;
  foto_perfil: string | null;
};

export default function ProfileFormClient({ user }: { user: ProfileUser }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");

  const nameParts = personNameFields(user);
  const [telefone, setTelefone] = useState(phoneDigits(user.telefone || ""));

  // Photo state
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(user.foto_perfil || null);
  const [croppedFile, setCroppedFile] = useState<File | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [closingAccount, setClosingAccount] = useState(false);
  const [closePassword, setClosePassword] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      if (file.size > MAX_PROFILE_PHOTO_BYTES) {
        alert(imageTooLargeMessage(MAX_PROFILE_PHOTO_BYTES));
        e.target.value = "";
        return;
      }
      const reader = new FileReader();
      reader.addEventListener("load", () => setImageSrc(reader.result?.toString() || null));
      reader.readAsDataURL(file);
    }
  };

  const handleRemovePhoto = () => {
    setPreviewUrl(null);
    setCroppedFile(null);
    setRemovePhoto(true);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const onCropComplete = useCallback((_: Area, pixels: Area) => {
    setCroppedAreaPixels(pixels);
  }, []);

  const handleCropSave = async () => {
    try {
      if (imageSrc && croppedAreaPixels) {
        const file = await getCroppedImg(imageSrc, croppedAreaPixels);
        if (file) {
          setCroppedFile(file);
          setPreviewUrl(URL.createObjectURL(file));
          setRemovePhoto(false);
        }
      }
    } catch (e) {
      console.error("[uaishop] recorte da foto", e);
      alert("Não foi possível recortar a foto. Tente outra imagem.");
    }
    setImageSrc(null);
  };

  function cancelEdit() {
    setEditing(false);
    setSuccess("");
    setPreviewUrl(user.foto_perfil || null);
    setCroppedFile(null);
    setRemovePhoto(false);
    setTelefone(phoneDigits(user.telefone || ""));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setSuccess("");
    const formData = new FormData(e.currentTarget);
    formData.delete("foto_perfil");
    if (croppedFile) formData.append("foto_perfil", croppedFile);
    if (removePhoto) formData.append("remove_foto", "true");

    try {
      const result = await updateProfile(formData);
      if ("error" in result && result.error) {
        alert(result.error);
      } else {
        setSuccess("Alterações salvas com sucesso.");
        setEditing(false);
        router.refresh();
      }
    } catch {
      alert("Não foi possível salvar o perfil.");
    } finally {
      setLoading(false);
    }
  }

  const fullName = displayPersonName(user);

  return (
    <>
      {success && (
        <div className="mb-6 bg-primary-50 border border-primary-200 text-primary-800 p-4 rounded-lg text-sm font-medium">
          {success}
        </div>
      )}

      {/* ── MODO LEITURA ── */}
      {!editing && (
        <div className="space-y-8">
          {/* Foto + nome + botão editar */}
          <div className="flex flex-col gap-4 pb-8 border-b border-earth-100 sm:flex-row sm:items-center sm:gap-5">
            <div className="flex min-w-0 items-center gap-4">
              <UserAvatar
                src={user.foto_perfil}
                name={fullName}
                className="h-20 w-20 min-h-20 min-w-20 border-2 border-primary-200"
                initialClassName="text-3xl"
              />
              <div className="min-w-0 flex-grow">
                <p className="truncate text-xl font-bold text-earth-900">{fullName}</p>
                <p className="truncate text-sm text-earth-500">{user.email}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => { setEditing(true); setSuccess(""); }}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary-700 px-4 py-2.5 text-sm font-bold whitespace-nowrap text-white transition-colors hover:bg-primary-800 sm:w-auto"
            >
              <Pencil className="w-4 h-4" /> Editar dados
            </button>
          </div>

          {/* Dados em modo leitura */}
          <div>
            <h2 className="text-lg font-bold text-earth-900 mb-4">Seus dados</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <ReadField label="Nome" value={nameParts.nome} />
              <ReadField label="Sobrenome" value={nameParts.sobrenome} />
              <ReadField label="CPF/CNPJ" value={user.cpf || user.cnpj || ""} />
              <ReadField label="E-mail" value={user.email} />
              <ReadField label="Telefone" value={formatPhoneBR(user.telefone || "")} />
            </div>
          </div>

          {/* Alterar senha (sempre visível) */}
          <PasswordChangeForm email={user.email} />
        </div>
      )}

      {/* ── MODO EDIÇÃO ── */}
      {editing && (
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Foto */}
          <div className="flex items-center gap-5 pb-8 border-b border-earth-100">
            <UserAvatar
              src={previewUrl}
              name={fullName}
              className="h-20 w-20 min-h-20 min-w-20 border-2 border-primary-200"
              initialClassName="text-3xl"
            />
            <div className="flex-grow">
              <div className="flex flex-wrap items-center gap-3">
                <label htmlFor="foto_perfil" className="inline-flex items-center gap-2 bg-earth-100 hover:bg-earth-200 text-earth-800 border border-earth-300 font-bold py-2 px-4 rounded-lg transition-colors text-sm cursor-pointer">
                  <Upload className="w-4 h-4" /> Carregar nova imagem
                </label>
                {previewUrl && (
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    className="inline-flex items-center gap-2 bg-red-100 hover:bg-red-200 text-red-800 border border-red-300 font-bold py-2 px-4 rounded-lg transition-colors text-sm"
                  >
                    <Trash2 className="w-4 h-4" /> Remover foto
                  </button>
                )}
              </div>
              <input type="file" id="foto_perfil" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" ref={fileInputRef} onChange={onFileChange} />
              <p className="text-xs text-earth-500 mt-2">JPG, PNG, WEBP ou GIF, até 2 MB. Selecione para cortar a imagem.</p>
            </div>
          </div>

          {/* Campos */}
          <div>
            <h2 className="text-lg font-bold text-earth-900 mb-4">Seus dados</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-bold text-earth-700 mb-1">Nome *</label>
                <input type="text" name="nome" defaultValue={nameParts.nome} required className="w-full px-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none bg-earth-50/50" />
              </div>
              <div>
                <label className="block text-sm font-bold text-earth-700 mb-1">Sobrenome *</label>
                <input type="text" name="sobrenome" defaultValue={nameParts.sobrenome} required className="w-full px-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none bg-earth-50/50" />
              </div>
              <div>
                <label className="block text-sm font-bold text-earth-700 mb-1">CPF/CNPJ (Opcional)</label>
                <input type="text" name="cpf_cnpj" defaultValue={user.cpf || user.cnpj || ""} maxLength={14} pattern="\d*" title="Digite apenas números" onInput={(e) => { e.currentTarget.value = e.currentTarget.value.replace(/\D/g, "") }} className="w-full px-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none bg-earth-50/50" />
              </div>
              <div>
                <label className="block text-sm font-bold text-earth-700 mb-1">E-mail</label>
                <input type="email" defaultValue={user.email} disabled className="w-full px-4 py-3 border border-earth-200 rounded-lg outline-none bg-earth-100 text-earth-500 cursor-not-allowed" />
                <p className="text-xs text-earth-400 mt-1">O e-mail não pode ser alterado.</p>
              </div>
              <PhoneField label="Telefone *" required value={telefone} onDigitsChange={setTelefone} className="w-full px-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none bg-earth-50/50" />
              <div>
                <label htmlFor="senha_atual" className="block text-sm font-bold text-earth-700 mb-1">Senha atual</label>
                <input id="senha_atual" name="senha_atual" type="password" autoComplete="current-password" className="w-full px-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none bg-earth-50/50" />
                <p className="text-xs text-earth-500 mt-1">Obrigatória para alterar o telefone ou o CPF/CNPJ.</p>
              </div>
            </div>
          </div>

          {/* Rodapé: desativar + cancelar + salvar */}
          <div className="pt-6 border-t border-earth-100 flex flex-col sm:flex-row justify-between items-center gap-3">
            {closingAccount ? (
              <div className="flex w-full flex-col gap-2 sm:w-auto">
                <label htmlFor="senha_desativar" className="text-sm font-bold text-earth-700">
                  Senha atual para desativar
                </label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    id="senha_desativar"
                    type="password"
                    autoComplete="current-password"
                    value={closePassword}
                    onChange={(e) => setClosePassword(e.target.value)}
                    className="w-full rounded-lg border border-earth-300 bg-earth-50/50 px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary-500 sm:w-56"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      const data = new FormData();
                      data.set("senha_atual", closePassword);
                      try {
                        const result = await deactivateAccount(data);
                        if (result?.error) {
                          alert(result.error);
                          return;
                        }
                        window.location.assign("/auth/login");
                      } catch {
                        alert("Não foi possível desativar a conta.");
                      }
                    }}
                    className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-red-700"
                  >
                    Confirmar desativação
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setClosingAccount(false);
                      setClosePassword("");
                    }}
                    className="rounded-lg border border-earth-300 px-4 py-2.5 text-sm font-bold text-earth-700 hover:bg-earth-50"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setClosingAccount(true)}
                className="text-red-500 hover:text-red-600 font-bold text-sm flex items-center gap-2"
              >
                <Trash2 className="w-4 h-4" /> Desativar conta
              </button>
            )}

            <div className="flex gap-3 w-full sm:w-auto">
              <button
                type="button"
                onClick={cancelEdit}
                className="flex-1 sm:flex-none px-6 py-3 rounded-lg border border-earth-300 text-earth-700 hover:bg-earth-50 font-bold transition-colors"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 sm:flex-none bg-primary-800 hover:bg-primary-700 text-white px-8 py-3 rounded-lg font-bold transition-colors shadow-sm flex items-center justify-center gap-2 disabled:opacity-70"
              >
                <Check className="w-5 h-5" /> {loading ? "Salvando..." : "Salvar alterações"}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Cropper Modal */}
      {imageSrc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80">
          <div className="bg-white p-6 rounded-xl w-full max-w-lg shadow-2xl relative">
            <button onClick={() => setImageSrc(null)} className="absolute top-4 right-4 text-earth-500 hover:text-earth-800 bg-earth-100 rounded-full p-2 z-10">
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-xl font-bold text-earth-900 mb-4">Ajustar Imagem de Perfil</h3>
            <div className="relative w-full h-64 sm:h-80 bg-earth-900 rounded-lg overflow-hidden">
              <Cropper image={imageSrc} crop={crop} zoom={zoom} aspect={1} cropShape="round" showGrid={false} onCropChange={setCrop} onCropComplete={onCropComplete} onZoomChange={setZoom} />
            </div>
            <div className="mt-6 flex flex-col sm:flex-row gap-4 items-center">
              <input type="range" value={zoom} min={1} max={3} step={0.1} onChange={(e) => setZoom(Number(e.target.value))} className="w-full accent-primary-600" />
              <button onClick={handleCropSave} className="w-full sm:w-auto bg-primary-700 hover:bg-primary-800 text-white px-6 py-2.5 rounded-lg font-bold whitespace-nowrap">
                Aplicar Recorte
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function PasswordChangeForm({ email }: { email: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function sendCode() {
    setLoading(true);
    setError("");
    try {
      const result = await requestPasswordChangeFromProfile();
      if (result?.error) {
        setError(result.error);
        return;
      }
      router.push("/auth/esqueci-senha/codigo");
      router.refresh();
    } catch {
      setError("Não foi possível enviar o código.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-xl border border-earth-200 p-6">
      <h2 className="text-lg font-bold text-earth-900">Alterar senha</h2>
      <p className="mt-1 text-sm text-earth-500">
        Enviaremos um código de verificação para <strong className="text-earth-800">{email}</strong>.
        Confirme o código e escolha a senha nova.
      </p>
      {error && (
        <p className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-700">
          {error}
        </p>
      )}
      <button
        type="button"
        onClick={sendCode}
        disabled={loading}
        className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary-700 px-5 py-2.5 font-bold text-white hover:bg-primary-800 disabled:opacity-70"
      >
        <Mail className="h-4 w-4" />
        {loading ? "Enviando código..." : "Enviar código por e-mail"}
      </button>
    </div>
  );
}
