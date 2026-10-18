import type { ReactNode } from 'react';
import '../refinement.css';

interface Props {
  eyebrow: string;
  title: string;
  description: string;
  actions?: ReactNode;
  aside?: ReactNode;
  image?: string;
}

/** One readable introduction for daily workspaces; each role supplies its own actions. */
export default function WorkspaceIntro({ eyebrow, title, description, actions, aside, image }: Props) {
  return <header className="rk-workspace-intro" data-photo={image ? 'true' : undefined}>
    {image && <img className="rk-workspace-photo" src={image} alt="" />}
    <div className="rk-workspace-copy">
      <p className="rk-workspace-eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      <p className="rk-workspace-description">{description}</p>
      {actions && <div className="rk-workspace-actions">{actions}</div>}
    </div>
    {aside && <div className="rk-workspace-aside">{aside}</div>}
  </header>;
}
