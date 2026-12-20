"use client";

import { LetterWheel } from "@/registry/blocks/letter-wheel";

const typefaces: Record<string, string[]> = {
  A: ["Akkurat", "Akzidenz-Grotesk", "Avenir"],
  B: ["Baskerville", "Bembo", "Bodoni"],
  C: ["Caslon", "Centaur", "Clarendon", "Cooper Black"],
  D: ["Didot", "DIN"],
  E: ["Ehrhardt", "Eurostile"],
  F: ["Franklin Gothic", "Frutiger", "Futura"],
  G: ["Garamond", "Georgia", "Gill Sans", "Gotham"],
  H: ["Helvetica", "Hoefler Text"],
  I: ["Inter", "Interstate"],
  J: ["Janson", "Joanna"],
  K: ["Kabel", "Knockout"],
  L: ["Lucida", "Lyon"],
  M: ["Memphis", "Meta", "Mrs Eaves"],
  N: ["Neuzeit", "News Gothic"],
  O: ["OCR-A", "Optima"],
  P: ["Palatino", "Perpetua", "Plantin"],
  Q: ["Quadraat"],
  R: ["Rockwell", "Rotis"],
  S: ["Sabon", "Souvenir", "Syntax"],
  T: ["Tiempos", "Times New Roman", "Trade Gothic"],
  U: ["Univers"],
  V: ["Verdana", "VAG Rounded"],
  W: ["Walbaum", "Windsor"],
  Z: ["Zapfino"],
};

const letters = Object.keys(typefaces).map((label) => ({ id: `typefaces-${label}`, label }));

export function LetterWheelDemo() {
  return (
    <>
      <div className="not-prose demo-frame letter-wheel-demo">
        <div className="letter-wheel-demo-list" role="region" aria-label="Typefaces" tabIndex={0}>
          {letters.map(({ id, label }) => (
            <section key={id} id={id}>
              <h3>{label}</h3>
              <ul>
                {typefaces[label].map((name) => (
                  <li key={name}>{name}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <div className="letter-wheel-demo-stage">
          <LetterWheel items={letters} ariaLabel="Typefaces A to Z" className="w-80">
            {({ label }) => {
              const { length } = typefaces[label];
              return (
                <span className="letter-wheel-demo-count">
                  {length} {length === 1 ? "typeface" : "typefaces"}
                </span>
              );
            }}
          </LetterWheel>
        </div>
      </div>
      <p className="demo-caption text-center">
        Spin the wheel, pick a letter or scroll the list. With the wheel focused, type a letter.
      </p>
    </>
  );
}
