export async function postFormData<T extends { error?: string }>(
  url: string,
  formData: FormData,
  timeoutMs: number
): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      method: "POST",
      body: formData,
      credentials: "same-origin",
      signal: controller.signal,
    });

    const data = (await response.json().catch(() => null)) as T | null;
    if (data) return data;

    return {
      error: "Não foi possível concluir o envio. Tente novamente.",
    } as T;
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      return {
        error:
          "O envio demorou demais. Abra Meus anúncios para conferir se o cadastro foi criado.",
      } as T;
    }
    console.error("[uaishop] falha no envio", error);
    return {
      error: "Não foi possível concluir o envio. Tente novamente.",
    } as T;
  } finally {
    window.clearTimeout(timer);
  }
}
