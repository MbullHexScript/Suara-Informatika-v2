"use client"

import { useEffect, useRef } from "react"
import { motion, useReducedMotion } from "motion/react"
import { mountCrowdHero } from "@/hero-crowd"
import { CanvasText } from "@/components/ui/canvas-text"

const PURPLE_COLORS = ["#760396", "#9b24b9", "#760396", "#b259ca", "#760396"]

export type Reach = {
  tag: string
  k: "a" | "b" | "c"
  text: string
  rtag: string
  rk: "a" | "b" | "c"
  reply: string
}

const DEFAULT_DATA: Reach[] = [
  { tag: "Jurusan", k: "a", text: "Jadwal kuliah bentrok lagi", rtag: "Diproses", rk: "a", reply: "Pengelola membaca aduan jurusan" },
  { tag: "Himpunan", k: "b", text: "Info kegiatan terlambat diumumkan", rtag: "Dibahas", rk: "b", reply: "Pengelola meninjau aduan himpunan" },
  { tag: "Pribadi", k: "c", text: "Butuh ruang untuk bercerita", rtag: "Diproses", rk: "c", reply: "Hanya pengelola yang ditunjuk membaca" },
  { tag: "Jurusan", k: "a", text: "Fasilitas ruang lab bermasalah", rtag: "Diproses", rk: "a", reply: "Pengelola meninjau laporan fasilitas" },
]

export interface ColdEmailCrowdHeroProps {
  data?: Reach[]
  className?: string
}

export function ColdEmailCrowdHero({ data = DEFAULT_DATA, className = "" }: ColdEmailCrowdHeroProps) {
  const visualRef = useRef<HTMLDivElement>(null)
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    if (!visualRef.current || data.length === 0) return
    return mountCrowdHero(visualRef.current, { data, logo: "/icon-web.jpg" })
  }, [data])

  const entrance = reducedMotion ? false : { opacity: 0, y: 20 }

  return (
    <section className={`crowd-hero ${className}`} data-enter aria-labelledby="crowd-hero-title">
      <div className="crowd-hero-copy wrap">
        <motion.p className="crowd-hero-kicker" initial={entrance} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
          RUANG ADUAN MAHASISWA INFORMATIKA
        </motion.p>
        <motion.h1 id="crowd-hero-title" initial={entrance} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, delay: 0.08 }}>
          Sampaikan aduan.<br /><em>Pantau <CanvasText text="tindak lanjutnya." className="text-[#760396]" backgroundClassName="bg-[#760396]" colors={PURPLE_COLORS} animationDuration={14} lineGap={6} curveIntensity={24} /></em>
        </motion.h1>
        <motion.p className="crowd-hero-lead" initial={entrance} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, delay: 0.14 }}>
          Pilih kanal, tulis aduan tanpa akun, lalu simpan kode tiket untuk memantau tanggapan.
        </motion.p>
        <motion.div className="crowd-hero-actions" initial={entrance} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, delay: 0.2 }}>
          <a className="button button--dark" href="/aduan">Buat aduan <span aria-hidden="true">↗</span></a>
          <a className="button button--ghost" href="/aduan#cek-status">Cek status tiket</a>
        </motion.div>
      </div>
      <div ref={visualRef} className="crowd-hero-visual" aria-hidden="true" />
    </section>
  )
}

export default ColdEmailCrowdHero
