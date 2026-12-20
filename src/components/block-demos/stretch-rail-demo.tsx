import { StretchRail } from "@/registry/blocks/stretch-rail";

const sections = [
  {
    id: "stretch-demo-brief",
    label: "Brief",
    copy: [
      "A scrollbar says how far down the page you are and nothing about what is there. A table of contents says what is there and takes a column of words to do it.",
      "This rail is both. It has one shape for each section, and the shape for the section you are reading is the tall one.",
    ],
  },
  {
    id: "stretch-demo-shapes",
    label: "Shapes",
    copy: [
      "Every shape is the same few rows of dots. Squashed, the rows close up into a solid mark. Stretched, each dot is drawn out into a stroke, so the shape holds at any height.",
      "There are four outlines, and they take turns down the rail, so neighboring sections never look the same.",
    ],
  },
  {
    id: "stretch-demo-scrolling",
    label: "Scrolling",
    copy: [
      "Scroll this panel and the stretch moves along the rail with you. It rests on a section while you read it and passes to the next one as its heading comes up.",
      "The rail itself never changes length. What one shape gains, the others give up.",
    ],
  },
  {
    id: "stretch-demo-peeking",
    label: "Peeking",
    copy: [
      "Move the pointer along the rail to look around without going anywhere. The stretch follows the pointer and a label says what is under it.",
      "Move away and it returns to where you were reading.",
    ],
  },
  {
    id: "stretch-demo-dragging",
    label: "Dragging",
    copy: [
      "Press and drag to move through the page, the way you would with the thumb of a scrollbar. On a phone, one finger on the rail does the same.",
      "Let go and the page settles on the nearest section, with its heading at the top.",
    ],
  },
  {
    id: "stretch-demo-links",
    label: "Links",
    copy: [
      "Underneath, the rail is a list of links. Tab moves through them, Enter follows one, and each can be opened in a new tab or copied like any other.",
      "A screen reader hears the section names and which one is current. It never hears about the dots.",
    ],
  },
  {
    id: "stretch-demo-stillness",
    label: "Stillness",
    copy: [
      "If your device asks for less motion, the stretch steps from one section to the next instead of sliding, and choosing a section jumps straight to it.",
      "That is the end of the sample. The last shape is tall now, because the last section is always the bottom of the page.",
    ],
  },
];

export function StretchRailDemo() {
  return (
    <>
      <div className="not-prose demo-frame stretch-rail-demo">
        <div
          className="stretch-rail-demo-copy"
          role="region"
          aria-label="Scrollable Stretch Rail demo"
          tabIndex={0}
        >
          {sections.map(({ id, label, copy }) => (
            <section key={id} id={id}>
              <h3>{label}</h3>
              {copy.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </section>
          ))}
        </div>
        <div className="stretch-rail-demo-rail">
          <StretchRail
            sections={sections.map(({ id, label }) => ({ id, label }))}
            ariaLabel="Demo sections"
            className="h-full"
          />
        </div>
      </div>
      <p className="demo-caption text-center">Scroll the panel, or move, click and drag along the rail.</p>
    </>
  );
}
