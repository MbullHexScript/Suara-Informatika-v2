"use client"

import { CanvasText } from "@/components/ui/canvas-text"

const PURPLE_COLORS = ["#760396", "#9b24b9", "#760396", "#b259ca", "#760396"]

export default function CanvasTextDemo() {
  return <h2>Pantau <CanvasText text="tindak lanjutnya." className="text-[#760396]" backgroundClassName="bg-[#760396]" colors={PURPLE_COLORS} /></h2>
}
