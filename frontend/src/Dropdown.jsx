import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import * as ui from "./ui.js";

function normalize(options) {
  return options.map((option) => {
    if (Array.isArray(option)) return { value: String(option[0]), label: option[1] };
    if (option && typeof option === "object") {
      return { value: String(option.value), label: option.label };
    }
    return { value: String(option), label: String(option) };
  });
}

export default function Dropdown({
  name,
  value,
  defaultValue = "",
  options,
  onChange,
  placeholder = "Pilih",
  required = false,
  disabled = false,
}) {
  const controlled = value !== undefined;
  const [inner, setInner] = useState(defaultValue);
  const current = controlled ? String(value ?? "") : inner;
  const items = normalize(options);
  const selected = items.find((item) => item.value === current);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [dropUp, setDropUp] = useState(false);
  const rootRef = useRef(null);
  const buttonRef = useRef(null);

  useEffect(() => {
    const form = rootRef.current?.closest("form");
    if (!form || controlled) return undefined;
    function onReset() {
      setInner(defaultValue);
    }
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, [controlled, defaultValue]);

  useEffect(() => {
    if (!open) return undefined;
    function onPointer(event) {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("mousedown", onPointer);
    return () => document.removeEventListener("mousedown", onPointer);
  }, [open]);

  function emit(next) {
    if (!controlled) setInner(next);
    onChange?.({ target: { name, value: next } });
  }

  function openMenu() {
    if (disabled) return;
    const index = Math.max(0, items.findIndex((item) => item.value === current));
    setActive(index === -1 ? 0 : index);
    const rect = buttonRef.current?.getBoundingClientRect();
    if (rect) {
      const spaceBelow = window.innerHeight - rect.bottom;
      setDropUp(spaceBelow < 220 && rect.top > spaceBelow);
    }
    setOpen(true);
  }

  function choose(next) {
    emit(next);
    setOpen(false);
    buttonRef.current?.focus();
  }

  function onKeyDown(event) {
    if (disabled) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!open) {
        openMenu();
        return;
      }
      setActive((index) => Math.min(index + 1, items.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        openMenu();
        return;
      }
      setActive((index) => Math.max(index - 1, 0));
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (!open) {
        openMenu();
        return;
      }
      if (active === -1) choose("");
      else if (items[active]) choose(items[active].value);
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div className={ui.dropdown} ref={rootRef}>
      <input type="hidden" name={name} value={current} />
      <button
        ref={buttonRef}
        type="button"
        className={ui.dropdownTrigger}
        data-empty={selected ? "false" : "true"}
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={onKeyDown}
      >
        <span>{selected ? selected.label : placeholder}</span>
        <ChevronDown aria-hidden="true" />
      </button>
      {open ? (
        <ul
          className={`${ui.dropdownMenu} ${dropUp ? "bottom-[calc(100%+6px)]" : "top-[calc(100%+6px)]"}`}
          role="listbox"
        >
          <li>
            <button
              type="button"
              className={ui.dropdownOption}
              data-selected={current === "" ? "true" : "false"}
              data-active={active === -1 ? "true" : "false"}
              role="option"
              aria-selected={current === ""}
              onMouseEnter={() => setActive(-1)}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose("")}
            >
              <span>{placeholder}</span>
            </button>
          </li>
          {items.map((item, index) => (
            <li key={item.value}>
              <button
                type="button"
                className={ui.dropdownOption}
                data-selected={item.value === current ? "true" : "false"}
                data-active={index === active ? "true" : "false"}
                role="option"
                aria-selected={item.value === current}
                onMouseEnter={() => setActive(index)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(item.value)}
              >
                <span>{item.label}</span>
                {item.value === current ? <Check aria-hidden="true" /> : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {required ? (
        <input
          className={ui.dropdownRequired}
          tabIndex={-1}
          value={current}
          required
          onChange={() => {}}
          onInvalid={(event) => {
            event.preventDefault();
            buttonRef.current?.focus();
            openMenu();
          }}
        />
      ) : null}
    </div>
  );
}
