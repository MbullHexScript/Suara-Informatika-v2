import type { ComponentProps, ReactNode } from "react"
import { cn } from "@/lib/utils"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"

interface FaqItem {
  id?: string
  question: ReactNode
  answer: ReactNode
}

interface FaqProps extends Omit<ComponentProps<"section">, "title" | "defaultValue"> {
  eyebrow?: ReactNode
  title?: ReactNode
  description?: ReactNode
  items?: FaqItem[]
  layout?: "stacked" | "split"
  type?: "single" | "multiple"
  defaultValue?: string | string[]
  footer?: ReactNode
}

function Faq({
  className,
  eyebrow = "FAQ",
  title = "Pertanyaan umum",
  description = null,
  items = [],
  layout = "split",
  type = "single",
  defaultValue,
  footer = null,
  ...props
}: FaqProps) {
  const split = layout === "split"
  const hasHeader = eyebrow != null || title != null || description != null || footer != null
  const entries = items.map((item, index) => (
    <AccordionItem key={item.id ?? index} value={item.id ?? `item-${index}`} data-slot="faq-item">
      <AccordionTrigger data-slot="faq-question" className="text-base">{item.question}</AccordionTrigger>
      <AccordionContent data-slot="faq-answer" className="text-neutral-600 leading-relaxed">{item.answer}</AccordionContent>
    </AccordionItem>
  ))
  const listClassName = cn("w-full", !split && "mx-auto max-w-3xl", !split && hasHeader && "mt-12")

  return (
    <section data-slot="faq" data-layout={layout} className={cn("py-16 text-neutral-900 sm:py-24", className)} {...props}>
      <div data-slot="faq-container" className={cn("mx-auto w-full max-w-[1260px] px-5 sm:px-10", split && "grid gap-8 lg:grid-cols-[1fr_2fr] lg:gap-12")}>
        {hasHeader ? (
          <div data-slot="faq-header" className={cn("max-w-2xl", !split && "mx-auto text-center")}>
            {eyebrow != null ? <p data-slot="faq-eyebrow" className="mb-3 text-xs font-bold uppercase tracking-[.17em] text-neutral-500">{eyebrow}</p> : null}
            {title != null ? <h2 data-slot="faq-title" className="m-0 text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2> : null}
            {description != null ? <p data-slot="faq-description" className="mt-4 text-lg text-neutral-600">{description}</p> : null}
            {footer != null ? <p data-slot="faq-footer" className="mt-6 text-sm text-neutral-600">{footer}</p> : null}
          </div>
        ) : null}
        {type === "multiple" ? (
          <Accordion type="multiple" data-slot="faq-list" className={listClassName} defaultValue={defaultValue === undefined ? undefined : Array.isArray(defaultValue) ? defaultValue : [defaultValue]}>{entries}</Accordion>
        ) : (
          <Accordion type="single" collapsible data-slot="faq-list" className={listClassName} defaultValue={Array.isArray(defaultValue) ? defaultValue[0] : defaultValue}>{entries}</Accordion>
        )}
      </div>
    </section>
  )
}

export { Faq, type FaqItem, type FaqProps }
export default Faq
