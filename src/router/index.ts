import { useNavigate, useLocation, type NavigateFunction } from "react-router-dom";
import { useRoutes } from "react-router-dom";
import { useEffect, useLayoutEffect } from "react";
import { useTranslation } from "react-i18next";
import routes from "./config";
import { defaultTitleFor } from "./routeTitle";

let navigateResolver: (navigate: ReturnType<typeof useNavigate>) => void;

declare global {
  interface Window {
    REACT_APP_NAVIGATE: ReturnType<typeof useNavigate>;
  }
}

export const navigatePromise = new Promise<NavigateFunction>((resolve) => {
  navigateResolver = resolve;
});

export function AppRoutes() {
  const element = useRoutes(routes);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { t } = useTranslation();
  // Layout effect: corre antes que los useEffect de las páginas, así que las
  // que tienen título propio (useSEO) lo ponen encima de este.
  useLayoutEffect(() => {
    document.title = defaultTitleFor(pathname, t);
  }, [pathname, t]);
  useEffect(() => {
    window.REACT_APP_NAVIGATE = navigate;
    navigateResolver(window.REACT_APP_NAVIGATE);
  });
  return element;
}
