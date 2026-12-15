"use client";

import { useParams } from "next/navigation";
import DetailView from "@/app/components/DetailView";

export default function AnimeDetailPage() {
  const params = useParams<{ id: string }>();
  return <DetailView kind="anime" id={Number(params.id)} />;
}
