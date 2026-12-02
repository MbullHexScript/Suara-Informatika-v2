import Faq from "@/components/ui/faq"

export default function FaqDemo() {
  return <Faq items={[{
    question: "Bagaimana cara memantau aduan?",
    answer: "Simpan kode tiket setelah mengirim aduan, lalu buka halaman Cek status.",
  }]} />
}
