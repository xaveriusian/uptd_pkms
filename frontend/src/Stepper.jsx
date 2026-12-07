import { useEffect, useRef, useState } from "react";

import * as ui from "./ui.js";

export default function Stepper({ steps, label }) {
  const [activeStep, setActiveStep] = useState(steps[0]?.id);
  const jumping = useRef(false);
  const barRef = useRef(null);

  useEffect(() => {
    function onScroll() {
      if (jumping.current) return;
      const bar = barRef.current?.getBoundingClientRect();
      const line = (bar?.bottom ?? 140) + 40;
      let current = steps[0]?.id;
      for (const step of steps) {
        const node = document.getElementById(step.id);
        if (node && node.getBoundingClientRect().top <= line) current = step.id;
      }
      setActiveStep(current);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [steps]);

  function goToStep(id) {
    const node = document.getElementById(id);
    if (!node) return;
    setActiveStep(id);
    jumping.current = true;
    const bar = barRef.current?.getBoundingClientRect();
    const offset = (bar?.height ?? 0) + 28;
    const top = window.scrollY + node.getBoundingClientRect().top - offset;
    window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    window.setTimeout(() => {
      jumping.current = false;
    }, 700);
  }

  return (
    <nav className={ui.stepper} aria-label={label} ref={barRef}>
      <ol className={ui.stepperList}>
        {steps.map((step) => {
          const Icon = step.icon;
          const active = activeStep === step.id;
          return (
            <li key={step.id} className={ui.stepperItem} data-active={active ? "true" : "false"}>
              <button
                type="button"
                className={ui.stepperButton}
                aria-current={active ? "step" : undefined}
                onClick={() => goToStep(step.id)}
              >
                <span className={ui.stepperIcon}>
                  <Icon aria-hidden="true" />
                </span>
                <span className={ui.stepperLabel}>
                  <span>{step.roman}</span>
                  {step.label}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
