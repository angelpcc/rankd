import type { ReactNode } from 'react';
import Modal from '@/design-system/components/Modal';

interface Props {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  footer?: ReactNode;
}

/** Compatibility adapter: all existing sheets share the accessible dialog. */
export default function BottomSheet(props: Props) {
  return <Modal {...props} />;
}
