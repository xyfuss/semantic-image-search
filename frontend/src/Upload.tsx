import { useState } from "react";
import type { ChangeEvent } from "react";
import { uploadImage } from "./uploadImage";

interface UploadProps {
  onUploaded: () => void;
}

export default function Upload({ onUploaded }: UploadProps) {
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setProgress(0);
    try {
      await uploadImage(file, setProgress);
      onUploaded();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setProgress(null);
      e.target.value = ""; 
    }
  }

  return (
    <div>
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleChange}
        disabled={progress !== null}
      />
      {progress !== null && <progress value={progress} max={100} />}
      {error && <p style={{ color: "crimson" }}>{error}</p>}
    </div>
  );
}
