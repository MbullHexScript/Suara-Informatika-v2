"use client"

import { motion, type Variants } from "motion/react"

const links = [
  { label: "Home", href: "/" },
  { label: "Buat aduan", href: "/aduan" },
  { label: "Cek status", href: "/aduan#cek-status" },
]

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1, delayChildren: 0.1 } },
}

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: "spring", stiffness: 260, damping: 20 },
  },
}

export default function Footer1() {
  return (
    <footer className="w-full overflow-hidden bg-background text-foreground">
      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "0px 0px -100px 0px" }}
        variants={containerVariants}
        className="mx-auto flex w-full max-w-[1260px] flex-col items-center gap-5 px-5 py-8 text-center sm:gap-8 sm:py-12"
      >
        <motion.div variants={itemVariants} className="flex items-center gap-3">
          <img src="/icon-web.jpg" alt="" width="56" height="56" className="h-11 w-11 rounded-xl object-cover sm:h-14 sm:w-14" />
          <span className="text-base font-extrabold tracking-tight sm:text-xl">Suara Informatika</span>
        </motion.div>

        <motion.nav variants={itemVariants} aria-label="Navigasi footer" className="flex flex-wrap justify-center gap-x-3 gap-y-2 text-xs font-semibold sm:gap-x-8 sm:gap-y-3 sm:text-sm">
          {links.map(({ label, href }) => (
            <motion.a
              key={label}
              href={href}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.96 }}
              className="rounded-md px-2 py-1 no-underline transition-colors hover:bg-accent"
            >
              {label}
            </motion.a>
          ))}
        </motion.nav>

        <motion.p variants={itemVariants} className="m-0 text-xs text-muted-foreground sm:text-sm">
          Simpan kode tiket untuk memeriksa perkembangan aduan.
        </motion.p>
      </motion.div>

      <motion.div
        className="h-5 w-full border-y border-white/10 bg-[repeating-linear-gradient(315deg,white_0,white_1px,transparent_0,transparent_50%)] bg-[length:10px_10px] opacity-10 sm:h-8"
        initial={{ backgroundPositionX: "0%" }}
        whileInView={{ backgroundPositionX: "100%" }}
        viewport={{ once: true }}
        transition={{ ease: "linear", duration: 20 }}
        aria-hidden="true"
      />

      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
        variants={itemVariants}
        className="px-5 py-5 text-center text-xs text-muted-foreground sm:py-7 sm:text-sm"
      >
        © {new Date().getFullYear()} Suara Informatika
      </motion.div>
    </footer>
  )
}
