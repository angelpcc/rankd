import '@/design-system/ringside.css';
import type { ReactNode } from 'react';
import { useAuth } from '@/hooks/useAuth';
import Navbar from '@/pages/home/components/Navbar';
import Footer from '@/pages/home/components/Footer';

/**
 * El marco de las páginas que se ven sin cuenta. Con la sesión iniciada son una
 * pantalla más de la app: mismas barras y sin el pie de la web.
 */
export default function PublicPage({ wide, children }: { wide?: boolean; children: ReactNode }) {
  const { user } = useAuth();
  return (
    <div className="ap">
      <Navbar />
      <main className={`ap-main ${wide ? 'ap-main--wide' : ''}`}>{children}</main>
      {!user && <Footer />}
    </div>
  );
}
