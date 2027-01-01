"use client";

import Image from "next/image";
import { useState } from "react";
import styles from "./Portraits.module.css";

const photos = ["black", "cream", "white", "black"];

export function Forms() {
  const [paused, setPaused] = useState(false);
  return (
    <figure className={styles.frame} aria-label="Portraits of Abdulganiyyu Mustapha Muhammad">
      <button type="button" className={styles.switch} data-paused={paused}
        aria-label={paused ? "Resume portraits" : "Pause portraits"}
        onClick={() => setPaused(value => !value)} />
      <div className={styles.mask}>
        <div className={styles.track}>
          {photos.map((photo, i) => (
            <div key={i} aria-hidden={i !== 0}>
              <Image src={`/portraits/${photo}.webp`} unoptimized
                alt={i === 0 ? "Abdulganiyyu Mustapha Muhammad" : ""}
                width={i === 1 ? 1122 : 1086} height={i === 1 ? 1402 : 1448}
                loading="eager" fetchPriority={i === 0 ? "high" : "low"} />
            </div>
          ))}
        </div>
      </div>
    </figure>
  );
}
