import { useQuery } from "@tanstack/react-query";
import { api } from "./api";

export async function uploadFile(file: File, moduleName: string, extra?: Record<string, string>) {
  const form = new FormData();
  form.append("file", file);
  form.append("module", moduleName);
  if (extra) {
    for (const [key, value] of Object.entries(extra)) {
      form.append(key, value);
    }
  }
  const uploaded = await api<{ data: { id: string } }>("/files", { method: "POST", form });
  return uploaded.data.id;
}

export function useFileUrl(fileId?: string | null, enabled = true) {
  return useQuery({
    queryKey: ["file-url", fileId],
    queryFn: () => api<{ data: { url: string } }>(`/files/${fileId}/url`),
    enabled: Boolean(fileId) && enabled,
  });
}
