import { previewOrder } from "@/services/preview";
import { handle } from "../../handle";

export function POST() {
  return handle(previewOrder);
}
