import { useEffect, useState, useCallback } from "react";
import { request } from "./api";
import type { ImageItem } from "./types";

interface GalleryProps {
  query?: string;
}

export default function Gallery({ query }: GalleryProps) {
  const [images, setImages] = useState<ImageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    const path = query
      ? `/images/search?query=${encodeURIComponent(query)}`
      : "/images";
    try {
      setImages(await request<ImageItem[]>(path));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load images.");
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  const hasPending = !query && images.some((img) => img.status === "pending");
  useEffect(() => {
    if (!hasPending) return;
    const id = setInterval(load, 3000);
    return () => clearInterval(id);
  }, [hasPending, load]);

  async function deleteImg(id: number) {
    try {
      setDeletingId(id);
      setDeleteError(null);
      await request<void>(`/images/${id}`, {
        method: "DELETE"
      });
      load();
    } catch (err) { 
      setDeleteError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setDeletingId(null);
    }
  }

  if (loading) return <p>Loading...</p>;
  if (error) return <p style={{color: "crimson"}}>{error}</p>;
  if (images.length === 0) return <p>{query ? `No results for '${query}'.` : "No images yet."}</p>;

  return (
  <>
    {deleteError && <p style={{ color: "crimson" }}>{deleteError}</p>}
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, 200px)", gap: 12 }}>
      {images.map((img) => (
        <div key={img.id}>
          {img.status === "failed" ? (
            <p>Processing failed</p>
          ) : (
            <img src={img.url} alt="" style={{ width: "100%" }} />
          )}
          {img.status === "pending" && <small>Processing...</small>}
          <button disabled={deletingId === img.id} onClick={() => deleteImg(img.id)} >{deletingId === img.id ? "Deleting..." : "Delete"}</button>
        </div>
      ))}
    </div>
  </>
  );

}
