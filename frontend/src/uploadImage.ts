import { request } from "./api";
import type { ImageItem, SignResponse } from "./types";


function putFile(url: string, file: File, onProgress: (percent: number) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", file.type);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300
      ? resolve()
      : reject(new Error(`Upload failed ${xhr.status}`));
    xhr.onerror = () => reject(new Error("Upload failed (CORS or Network)"));
    xhr.send(file);
  });
}

export async function uploadImage(file: File, onProgress: (percent: number) => void): Promise<ImageItem> {
  const {upload_url, storage_key} = await request<SignResponse>("/images/sign", {
    method: "POST",
    body: JSON.stringify({ content_type: file.type, size: file.size }),
  });

  await putFile(upload_url, file, onProgress);

  return request<ImageItem>("/images/complete", {
    method: "POST",
    body: JSON.stringify({ storage_key }),
  });
}
