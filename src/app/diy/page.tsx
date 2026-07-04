import { Suspense } from "react";
import { DiyClient } from "./DiyClient";

export default function DiyPage() {
  return (
    <Suspense>
      <DiyClient />
    </Suspense>
  );
}
