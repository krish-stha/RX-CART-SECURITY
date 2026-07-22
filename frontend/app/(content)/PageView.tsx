"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import BackButton from "@/components/BackButton";

export default function PageView({ slug }: { slug: string }) {
  const [page, setPage] = useState<{ title: string; body: string } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    api<{ page: { title: string; body: string } }>(`/settings/pages/${slug}`)
      .then((d) => setPage(d.page))
      .catch(() => setFailed(true));
  }, [slug]);

  if (failed) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center text-neutral-500">
        This page is unavailable.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <BackButton />
      {page === null ? (
        <div className="h-64 animate-pulse rounded-xl bg-neutral-100" />
      ) : (
        <>
          <h1 className="text-3xl font-semibold tracking-tight">{page.title}</h1>
          <div className="mt-6 whitespace-pre-wrap text-neutral-700 leading-relaxed">
            {page.body}
          </div>
        </>
      )}
    </div>
  );
}