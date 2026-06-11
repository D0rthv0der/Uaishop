"use client";

import { useState, useRef } from "react";
import { getModelsByBrand } from "@/app/actions/model";
import { createTractor } from "@/app/actions/tractor";
import { useRouter } from "next/navigation";
import { UploadCloud, X, Image as ImageIcon } from "lucide-react";

interface Marca {
  id: string;
  nome: string;
}

interface Modelo {
  id: string;
  nome: string;
  potencia: number;
  ano: number;
}

export default function TractorForm({ marcas }: { marcas: Marca[] }) {
  const router = useRouter();
  const [modelos, setModelos] = useState<Modelo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Galeria de Imagens State
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleBrandChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const brandId = e.target.value;
    if (brandId) {
      const fetchedModels = await getModelsByBrand(brandId);
      setModelos(fetchedModels);
    } else {
      setModelos([]);
    }
  }

  // File Handlers
  function processFiles(files: FileList | File[]) {
    const newFiles = Array.from(files).filter(f => f.type.startsWith("image/"));
    if (newFiles.length === 0) return;

    setSelectedFiles(prev => [...prev, ...newFiles]);
    
    // Create preview URLs
    const newUrls = newFiles.map(f => URL.createObjectURL(f));
    setPreviewUrls(prev => [...prev, ...newUrls]);
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files) {
      processFiles(e.target.files);
    }
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files) {
      processFiles(e.dataTransfer.files);
    }
  }

  function removeFile(index: number) {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
    setPreviewUrls(prev => {
      // Release memory
      URL.revokeObjectURL(prev[index]);
      return prev.filter((_, i) => i !== index);
    });
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");

    if (selectedFiles.length < 2) {
      setError("É obrigatório enviar no mínimo 2 fotos do trator.");
      setLoading(false);
      return;
    }

    const formData = new FormData(e.currentTarget);
    
    // Remover qualquer input "fotos" que exista no form e injetar nosso state
    formData.delete("fotos");
    selectedFiles.forEach(file => {
      formData.append("fotos", file);
    });

    const result = await createTractor(formData);

    if (result?.error) {
      setError(result.error);
      setLoading(false);
    } else {
      router.push("/");
      router.refresh();
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="bg-red-50 text-red-700 p-4 rounded-md text-sm font-medium border border-red-200">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="md:col-span-2">
          <label htmlFor="titulo" className="block text-sm font-bold text-earth-800 mb-1">Título do Anúncio *</label>
          <input type="text" id="titulo" name="titulo" required className="w-full px-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none bg-earth-50/50 transition-colors" placeholder="Ex: Trator Valtra A94 em excelente estado" />
        </div>

        <div>
          <label htmlFor="marca" className="block text-sm font-bold text-earth-800 mb-1">Marca *</label>
          <select id="marca" required onChange={handleBrandChange} className="w-full px-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none bg-white transition-colors">
            <option value="">Selecione a Marca</option>
            {marcas.map(m => <option key={m.id} value={m.id}>{m.nome}</option>)}
          </select>
        </div>

        <div>
          <label htmlFor="model_id" className="block text-sm font-bold text-earth-800 mb-1">Modelo *</label>
          <select id="model_id" name="model_id" required disabled={modelos.length === 0} className="w-full px-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none bg-white disabled:bg-earth-100 disabled:text-earth-500 transition-colors">
            <option value="">Selecione o Modelo</option>
            {modelos.map(m => <option key={m.id} value={m.id}>{m.nome} ({m.ano} - {m.potencia}cv)</option>)}
          </select>
        </div>

        <div>
          <label htmlFor="preco" className="block text-sm font-bold text-earth-800 mb-1">Preço (R$) *</label>
          <input type="number" id="preco" name="preco" required min="0" step="0.01" className="w-full px-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none bg-earth-50/50 transition-colors" placeholder="Ex: 150000.00" />
        </div>

        <div>
          <label htmlFor="horas_uso" className="block text-sm font-bold text-earth-800 mb-1">Horas de Uso *</label>
          <input type="number" id="horas_uso" name="horas_uso" required min="0" className="w-full px-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none bg-earth-50/50 transition-colors" placeholder="Ex: 1200" />
        </div>

        <div>
          <label htmlFor="cidade_estado" className="block text-sm font-bold text-earth-800 mb-1">Localização (Cidade - UF) *</label>
          <input type="text" id="cidade_estado" name="cidade_estado" required className="w-full px-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none bg-earth-50/50 transition-colors" placeholder="Ex: Rio Verde - GO" />
        </div>

        <div>
          <label htmlFor="tipo_servico" className="block text-sm font-bold text-earth-800 mb-1">Tipo de Serviço Realizado *</label>
          <select id="tipo_servico" name="tipo_servico" required className="w-full px-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none bg-white transition-colors">
            <option value="Plantio">Plantio</option>
            <option value="Colheita">Colheita</option>
            <option value="Preparo de Solo">Preparo de Solo</option>
            <option value="Transporte">Transporte</option>
            <option value="Misto/Outros">Misto / Outros</option>
          </select>
        </div>

        <div className="md:col-span-2">
          <label htmlFor="descricao" className="block text-sm font-bold text-earth-800 mb-1">Descrição *</label>
          <textarea id="descricao" name="descricao" rows={4} required className="w-full px-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none bg-earth-50/50 transition-colors resize-none" placeholder="Detalhes sobre o estado do trator, itens adicionais, motivos da venda, etc."></textarea>
        </div>

        <div className="md:col-span-2">
          <label htmlFor="historico_manutencao" className="block text-sm font-bold text-earth-800 mb-1">Histórico de Manutenção (Opcional)</label>
          <textarea id="historico_manutencao" name="historico_manutencao" rows={2} className="w-full px-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none bg-earth-50/50 transition-colors resize-none" placeholder="Informações sobre as últimas revisões."></textarea>
        </div>

        {/* Galeria de Fotos */}
        <div className="md:col-span-2 mt-4">
          <label className="block text-sm font-bold text-earth-800 mb-2">Fotos do Trator (Mínimo 2) *</label>
          
          <div 
            className={`w-full border-2 border-dashed rounded-xl p-8 text-center transition-colors cursor-pointer ${
              isDragging ? "border-primary-500 bg-primary-50" : "border-earth-300 bg-earth-50 hover:bg-earth-100"
            }`}
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <UploadCloud className={`w-12 h-12 mx-auto mb-3 ${isDragging ? "text-primary-600" : "text-earth-400"}`} />
            <p className="text-earth-700 font-medium text-lg">Clique ou arraste as fotos para cá</p>
            <p className="text-earth-500 text-sm mt-1">Formatos suportados: JPG, PNG, WEBP</p>
            <input 
              type="file" 
              multiple 
              accept="image/*" 
              className="hidden" 
              ref={fileInputRef}
              onChange={handleFileSelect}
            />
          </div>

          {/* Thumbnails */}
          {previewUrls.length > 0 && (
            <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {previewUrls.map((url, index) => (
                <div key={index} className="relative group rounded-lg overflow-hidden border border-earth-200 aspect-square bg-earth-100 flex items-center justify-center">
                  <img src={url} alt={`Preview ${index + 1}`} className="object-cover w-full h-full" />
                  
                  {/* Overlay Escuro no Hover */}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <button 
                      type="button" 
                      onClick={(e) => { e.stopPropagation(); removeFile(index); }}
                      className="bg-red-500 hover:bg-red-600 text-white p-2 rounded-full transform scale-90 group-hover:scale-100 transition-all shadow-md"
                      title="Remover foto"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="pt-6 border-t border-earth-200 mt-8">
        <button 
          type="submit" 
          disabled={loading} 
          className="w-full flex justify-center items-center py-4 px-4 border border-transparent text-lg font-bold rounded-xl text-white bg-primary-700 hover:bg-primary-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-70 transition-colors shadow-sm"
        >
          {loading ? "Publicando Anúncio..." : "Publicar Anúncio Agora"}
        </button>
      </div>
    </form>
  );
}
