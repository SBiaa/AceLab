"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { EASE_OUT } from "@/lib/motion";
import { FadeUp } from "./ScrollFx";
import s from "./OficialHome.module.css";
import faqStyles from "./OpcaoCFaq.module.css";

/** FAQ em acordeão no estilo visual da home oficial, pra usar em outras páginas. */
export function OpcaoCFaq({ items }: { items: { question: string; answer: string }[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <FadeUp>
      <div className={faqStyles.list}>
        {items.map((q, i) => {
          const open = openIndex === i;
          return (
            <div className={faqStyles.item} key={q.question}>
              <button
                type="button"
                className={faqStyles.question}
                onClick={() => setOpenIndex(open ? null : i)}
                aria-expanded={open}
              >
                <p className={`${s.serif} ${faqStyles.questionText}`}>{q.question}</p>
                {/* Um "+" só, que gira 45° e vira "×": a troca de símbolo vira movimento. */}
                <span className={faqStyles.icon} data-open={open} aria-hidden="true">
                  +
                </span>
              </button>
              <AnimatePresence initial={false}>
                {open && (
                  <motion.div
                    className={faqStyles.answerWrap}
                    initial={{ height: 0 }}
                    animate={{ height: "auto" }}
                    exit={{ height: 0 }}
                    transition={{ duration: 0.25, ease: EASE_OUT }}
                  >
                    <p className={faqStyles.answer}>{q.answer}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </FadeUp>
  );
}
