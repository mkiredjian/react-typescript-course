import type { ReactNode } from "react";
import { MemoryRouter } from "react-router";
import AddressBar from "./AddressBar";

type Props = { start?: string; children: ReactNode };

function DemoBrowser({ start = "/", children }: Props) {
  return (
    <MemoryRouter initialEntries={[start]}>
      <AddressBar />
      {children}
    </MemoryRouter>
  );
}

export default DemoBrowser;
