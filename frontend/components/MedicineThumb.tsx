"use client";

import { useState } from "react";
import MedicineImage from "@/components/MedicineImage";

/**
 * Shows the real product photo when `imageUrl` is set and loads successfully.
 * Falls back to the designed tile if there's no photo, or if the photo 404s /
 * fails to load  so the catalog never shows a broken image.
 */
export default function MedicineThumb({
  name,
  strength,
  dosageForm,
  imageUrl,
  size = "md",
  className = "",
}: {
  name: string;
  strength?: string;
  dosageForm: string;
  imageUrl?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (imageUrl && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={imageUrl}
        alt={name}
        loading="lazy"
        onError={() => setFailed(true)}
        className={`h-full w-full bg-white object-contain p-6 ${className}`}
      />
    );
  }

  return (
    <MedicineImage
      name={name}
      strength={strength}
      dosageForm={dosageForm}
      size={size}
      className={className}
    />
  );
}
