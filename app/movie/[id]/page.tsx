"use client";

import { useParams } from "next/navigation";
import DetailView from "@/app/components/DetailView";

export default function MovieDetailPage() {
  const params = useParams<{ id: string }>();
  return <DetailView kind="movie" id={Number(params.id)} />;
}
