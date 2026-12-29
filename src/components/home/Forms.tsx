"use client";

import Image from "next/image";
import { useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

const forms = ["Twisted torus", "Trefoil knot", "Harmonic loop"];

export function Forms() {
  const [index, setIndex] = useState(0);
  const step = (delta: number) =>
    setIndex((n) => (n + delta + forms.length) % forms.length);
  return (
    <figure className="forms" aria-label="Geometric studies">
      <Image
        key={index}
        width={1200}
        height={1100}
        src={`/forms/${index}.webp`}
        alt={`Silver fins arranged in a ${forms[index].toLowerCase()}`}
        loading={index === 0 ? "eager" : "lazy"}
        fetchPriority={index === 0 ? "high" : "auto"}
      />
      <figcaption>
        <button
          className="circle"
          type="button"
          onClick={() => step(-1)}
          aria-label="Previous sculpture"
        >
          <ArrowLeft size={17} />
        </button>
        <span className="label" aria-live="polite" aria-atomic="true">
          Fig. 0{index + 1} <i /> {forms[index]}
        </span>
        <button
          className="circle"
          type="button"
          onClick={() => step(1)}
          aria-label="Next sculpture"
        >
          <ArrowRight size={17} />
        </button>
      </figcaption>
    </figure>
  );
}
