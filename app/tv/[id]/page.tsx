"use client";

import { useParams } from "next/navigation";
import DetailView from "@/app/components/DetailView";

export default function TvDetailPage() {
  const params = useParams<{ id: string }>();
  return <DetailView kind="tv" id={Number(params.id)} />;
}
