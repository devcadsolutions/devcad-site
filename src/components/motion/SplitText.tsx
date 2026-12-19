import { Fragment } from "react";

/* Splits a heading into words so each can rise from behind a mask.
   Screen readers get the plain text; the split copy is hidden from them. */
export default function SplitText({ text }: { text: string }) {
  const words = text.split(" ");
  return (
    <>
      <span className="visually-hidden">{text}</span>
      <span className="split" aria-hidden="true">
        {words.map((w, i) => (
          <Fragment key={i}>
            <span className="split-w">
              <span className="split-i" style={{ "--wi": i } as React.CSSProperties}>{w}</span>
            </span>
            {i < words.length - 1 ? " " : null}
          </Fragment>
        ))}
      </span>
    </>
  );
}
