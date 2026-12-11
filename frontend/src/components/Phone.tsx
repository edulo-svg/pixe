// The phone-framed canvas. On small screens the frame fades so the app fills
// the viewport like a real installed PWA.

import type { ReactNode } from "react";

export function Phone({ children }: { children: ReactNode }) {
  return (
    <div className="phone">
      <div className="phone__screen">{children}</div>
    </div>
  );
}
