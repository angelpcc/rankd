import Figure from '@/components/app/figure/Figure';
import { useGuard } from '@/components/app/figure/guard';
import { GUARD, impactAt, strikeMoves, strikeWork } from '@/components/app/figure/strikes';

const CROSS = strikeMoves(['2']);

/** El muñeco soltando un cruzado, quieto: la imagen de Combinaciones. */
export default function ComboArt() {
  return <Figure base={GUARD} moves={CROSS} at={impactAt(CROSS[0])} boxing work={strikeWork('2')} mirror={useGuard() === 'zurda'} view={[-0.93, -1.8, 1.24, 0.96]} />;
}
