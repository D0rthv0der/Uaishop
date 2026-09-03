"use client";

import { useState, useCallback, useRef } from "react";
import Cropper from "react-easy-crop";
import { updateProfile, deactivateAccount, changePassword } from "@/app/actions/user";
import { Trash2, Check, Upload, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { UserAvatar } from "@/components/UserAvatar";
import { displayPersonName, personNameFields } from "@/lib/validations";

// Utility to create a cropped image Blob from a source image and crop area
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

  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    pixelCrop.width,
    pixelCrop.height
  );

  return new Promise((resolve) => {
    canvas.toBlob((file) => {
      if (file) {
        resolve(new File([file], "cropped.jpg", { type: "image/jpeg" }));
      } else {
        resolve(null);
      }
    }, "image/jpeg");
  });
}

export default function ProfileFormClient({ user }: { user: any }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const nameParts = personNameFields(user);
  
  // Cropper State
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(user.foto_perfil || null);
  const [croppedFile, setCroppedFile] = useState<File | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const onFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.addEventListener("load", () =>
        setImageSrc(reader.result?.toString() || null)
      );
      reader.readAsDataURL(file);
    }
  };

  const handleRemovePhoto = () => {
    setPreviewUrl(null);
    setCroppedFile(null);
    setRemovePhoto(true);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const onCropComplete = useCallback((croppedArea: any, croppedAreaPixels: any) => {
    setCroppedAreaPixels(croppedAreaPixels);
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
      console.error(e);
    }
    setImageSrc(null); // Close cropper modal
  };

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setSuccess("");

    const formData = new FormData(e.currentTarget);
    // Remove the original file if exists
    formData.delete("foto_perfil"); 
    // Append the cropped file if we created one
    if (croppedFile) {
      formData.append("foto_perfil", croppedFile);
    }
    if (removePhoto) {
      formData.append("remove_foto", "true");
    }

    const result = await updateProfile(formData);
    
    if (result?.error) {
      alert(result.error);
    } else {
      setSuccess("Alterações salvas com sucesso.");
      router.refresh();
    }
    
    setLoading(false);
  }

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-8">
        {success && (
          <div className="bg-primary-50 border border-primary-200 text-primary-800 p-4 rounded-lg text-sm font-medium">
            {success}
          </div>
        )}
        <div className="flex items-center gap-6 mb-10 pb-8 border-b border-earth-100">
          <UserAvatar
            src={previewUrl}
            name={displayPersonName(user)}
            className="h-24 w-24 min-h-24 min-w-24 border-2 border-primary-200"
            initialClassName="text-4xl"
          />
          <div className="flex-grow">
            <div className="flex items-center gap-3">
              <label htmlFor="foto_perfil" className="inline-flex items-center gap-2 bg-earth-100 hover:bg-earth-200 text-earth-800 border border-earth-300 font-bold py-2 px-4 rounded-lg transition-colors text-sm cursor-pointer">
                <Upload className="w-4 h-4" /> Carregar nova imagem
              </label>
              {previewUrl && (
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  className="inline-flex items-center gap-2 bg-red-100 hover:bg-red-200 text-red-800 border border-red-300 font-bold py-2 px-4 rounded-lg transition-colors text-sm cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" /> Remover
                </button>
              )}
            </div>
            <input 
              type="file" 
              id="foto_perfil" 
              accept="image/*" 
              className="hidden" 
              ref={fileInputRef}
              onChange={onFileChange}
            />
            <p className="text-xs text-earth-500 mt-2">JPG, GIF ou PNG. Selecione para cortar a imagem.</p>
          </div>
        </div>

        <div>
          <h2 className="text-lg font-bold text-earth-900 mb-4">Informações Pessoais</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-bold text-earth-700 mb-1">Nome *</label>
              <input
                type="text"
                name="nome"
                defaultValue={nameParts.nome}
                required
                className="w-full px-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none bg-earth-50/50"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-earth-700 mb-1">Sobrenome *</label>
              <input
                type="text"
                name="sobrenome"
                defaultValue={nameParts.sobrenome}
                required
                className="w-full px-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none bg-earth-50/50"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-earth-700 mb-1">CPF/CNPJ (Opcional)</label>
              <input
                type="text"
                name="cpf_cnpj"
                defaultValue={user.cpf || user.cnpj || ""}
                maxLength={14}
                pattern="\d*"
                title="Digite apenas números (11 para CPF ou 14 para CNPJ)"
                onInput={(e) => { e.currentTarget.value = e.currentTarget.value.replace(/\D/g, '') }}
                className="w-full px-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none bg-earth-50/50"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-earth-700 mb-1">E-mail *</label>
              <input
                type="email"
                defaultValue={user.email}
                disabled
                className="w-full px-4 py-3 border border-earth-200 rounded-lg outline-none bg-earth-100 text-earth-500 cursor-not-allowed"
              />
              <p className="text-xs text-earth-400 mt-1">O e-mail não pode ser alterado.</p>
            </div>
            <div>
              <label className="block text-sm font-bold text-earth-700 mb-1">Telefone</label>
              <input
                type="text"
                name="telefone"
                defaultValue={user.telefone}
                required
                maxLength={11}
                pattern="\d*"
                title="Digite o DDD e o número (10 ou 11 dígitos)"
                onInput={(e) => { e.currentTarget.value = e.currentTarget.value.replace(/\D/g, '') }}
                className="w-full px-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none bg-earth-50/50"
              />
            </div>
          </div>
        </div>

        <div className="pt-8 border-t border-earth-100 flex flex-col md:flex-row justify-between items-center gap-4">
          <button
            type="button"
            onClick={async () => {
              if (!confirm("Desativar sua conta? Você poderá pedir reativação ao administrador.")) return;
              const result = await deactivateAccount();
              if (result?.error) {
                alert(result.error);
                return;
              }
              router.push("/auth/login");
              router.refresh();
            }}
            className="text-red-500 hover:text-red-600 font-bold text-sm flex items-center gap-2"
          >
            <Trash2 className="w-4 h-4" /> Desativar conta
          </button>
          
          <button
            type="submit"
            disabled={loading}
            className="bg-primary-900 hover:bg-primary-800 text-white px-8 py-3 rounded-lg font-bold transition-colors shadow-sm w-full md:w-auto flex items-center justify-center gap-2 disabled:opacity-70"
          >
            <Check className="w-5 h-5" /> {loading ? "Salvando..." : "Salvar alterações"}
          </button>
        </div>
      </form>

      <form
        className="mt-8 bg-white rounded-xl border border-earth-200 p-6 shadow-sm space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const result = await changePassword(fd);
          if (result?.error) {
            alert(result.error);
            return;
          }
          alert("Senha alterada com sucesso.");
          e.currentTarget.reset();
        }}
      >
        <h2 className="text-lg font-bold text-earth-900">Alterar senha</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <input
            type="password"
            name="senha_atual"
            required
            placeholder="Senha atual"
            className="px-4 py-3 border border-earth-300 rounded-lg"
          />
          <input
            type="password"
            name="nova_senha"
            required
            minLength={6}
            placeholder="Nova senha"
            className="px-4 py-3 border border-earth-300 rounded-lg"
          />
          <input
            type="password"
            name="confirmacao"
            required
            minLength={6}
            placeholder="Confirmar nova senha"
            className="px-4 py-3 border border-earth-300 rounded-lg"
          />
        </div>
        <button
          type="submit"
          className="bg-primary-700 hover:bg-primary-800 text-white px-5 py-2.5 rounded-lg font-bold"
        >
          Atualizar senha
        </button>
      </form>

      {/* Cropper Modal */}
      {imageSrc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80">
          <div className="bg-white p-6 rounded-xl w-full max-w-lg shadow-2xl relative">
            <button 
              onClick={() => setImageSrc(null)}
              className="absolute top-4 right-4 text-earth-500 hover:text-earth-800 bg-earth-100 rounded-full p-2 z-10"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-xl font-bold text-earth-900 mb-4">Ajustar Imagem de Perfil</h3>
            
            <div className="relative w-full h-64 sm:h-80 bg-earth-900 rounded-lg overflow-hidden">
              <Cropper
                image={imageSrc}
                crop={crop}
                zoom={zoom}
                aspect={1}
                cropShape="round"
                showGrid={false}
                onCropChange={setCrop}
                onCropComplete={onCropComplete}
                onZoomChange={setZoom}
              />
            </div>
            
            <div className="mt-6 flex flex-col sm:flex-row gap-4 items-center">
              <input
                type="range"
                value={zoom}
                min={1}
                max={3}
                step={0.1}
                aria-labelledby="Zoom"
                onChange={(e) => setZoom(Number(e.target.value))}
                className="w-full accent-primary-600"
              />
              <button
                onClick={handleCropSave}
                className="w-full sm:w-auto bg-primary-700 hover:bg-primary-800 text-white px-6 py-2.5 rounded-lg font-bold whitespace-nowrap"
              >
                Aplicar Recorte
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
