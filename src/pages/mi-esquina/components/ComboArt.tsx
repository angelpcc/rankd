import Figure from '@/components/app/figure/Figure';
import { useGuard } from '@/components/app/figure/guard';
import { GUARD, strikeMoves } from '@/components/app/figure/strikes';

const CROSS = strikeMoves(['2']);

/** El muñeco soltando un cruzado, quieto: la imagen de Combinaciones. */
export default function ComboArt() {
  return <Figure base={GUARD} moves={CROSS} at={0.739} boxing mirror={useGuard() === 'zurda'} view={[-0.99, -1.9, 1.36, 1.3]} />;
}
