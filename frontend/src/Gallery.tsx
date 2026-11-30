import { useEffect, useState, useCallback } from "react";
import { request } from "./api";
import type { ImageItem } from "./types";

export default function Gallery() {
  const [images, setImages] = useState<ImageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setImages(await request<ImageItem[]>("/images"));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load images.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const hasPending = images.some((img) => img.status === "pending");
  useEffect(() => {
    if (!hasPending) return;
    const id = setInterval(load, 3000);
    return () => clearInterval(id);
  }, [hasPending, load]);

  
  if (loading) return <p>Loading...</p>;
  if (error) return <p style={{color: "crimson"}}>{error}</p>;
  if (images.length === 0) return <p>No images yet.</p>;

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, 200px)", gap: 12 }}>
      {images.map((img) => (
        <div key={img.id}>
          {img.status === "failed" ? (
            <p>Processing failed</p>
          ) : (
            <img src={img.url} alt="" style={{ width: "100%" }} />
          )}
          {img.status === "pending" && <small>Processing...</small>}
        </div>
      ))}
    </div>
  );

}
