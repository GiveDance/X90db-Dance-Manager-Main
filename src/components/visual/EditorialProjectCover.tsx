"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { coverStyleForProject, coverTitle, editorialCoverKey, getEditorialCover, type EditorialCoverResult, type EditorialCoverSource } from "./editorialCover";

type EditorialProjectCoverProps = EditorialCoverSource & {
  fallbackUrl?: string | null;
  clearEdges?: boolean;
};

export function EditorialProjectCover({ id, title, learningId, performingId, size, duration, fallbackUrl, clearEdges = false }: EditorialProjectCoverProps) {
  const key = editorialCoverKey({ id, title, learningId, performingId, size, duration });
  const [cover, setCover] = useState<{ key: string; result: EditorialCoverResult } | null>(null);
  useEffect(() => {
    let active = true;
    void getEditorialCover({ id, title, learningId, performingId, size, duration }).then((result) => {
      if (active && result) setCover({ key, result });
    });
    return () => { active = false; };
  }, [key, id, title, learningId, performingId, size, duration]);
  const ready = cover?.key === key ? cover.result : null;
  const style = coverStyleForProject(id);
  const imageUrl = (clearEdges ? ready?.cardUrl : ready?.url) ?? fallbackUrl;

  return (
    <div className="dm-editorial-cover" data-cover-style={style} data-cover-layout={clearEdges ? "card" : "cd"} data-frame-time={ready?.frameTime} aria-hidden="true">
      {imageUrl ? <Image src={imageUrl} alt="" width={768} height={768} loading="eager" draggable={false} /> : !clearEdges && <span className="dm-editorial-placeholder">{coverTitle(title)}</span>}
    </div>
  );
}
