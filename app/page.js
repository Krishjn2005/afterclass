import Portal from "./portal";
import { indiaDate } from "./data";
export const dynamic = "force-dynamic";
export default function Home() {
  return <Portal initial={indiaDate()} />;
}
