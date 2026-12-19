import { useTranslation } from 'react-i18next';

interface Props {
  subject: 'saco' | 'barra' | 'vendas';
  sizes: string;
  decorative?: boolean;
  className?: string;
}

export default function TrainingPhoto({ subject, sizes, decorative, className }: Props) {
  const { t } = useTranslation();
  return (
    <img className={className} loading="lazy" decoding="async" width="1200" height="800"
      src={`/images/${subject}-1200.webp`}
      srcSet={`/images/${subject}-480.webp 480w, /images/${subject}-1200.webp 1200w`}
      alt={decorative ? '' : t(`photo_${subject}`)} sizes={sizes} />
  );
}
