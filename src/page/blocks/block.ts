import type { Block, BlockKind } from "../../../shared/page/spec.ts";

export type BlockOf<Kind extends BlockKind> = Extract<Block, { t: Kind }>;
export interface BlockProps<Kind extends BlockKind> {
  block: BlockOf<Kind>;
}
