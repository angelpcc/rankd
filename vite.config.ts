import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import AutoImport from "unplugin-auto-import/vite";
// import { readdyJsxRuntimeProxyPlugin } from "./vite.jsx-runtime-proxy";

const base = process.env.BASE_PATH || "/";
const isPreview = process.env.IS_PREVIEW ? true : false;
// Número de esta publicación. Va dentro de la app, en sw.js y en version.json:
// así la app abierta sabe que hay otra más nueva (src/lib/appUpdate.ts) y el
// service worker cambia en cada publicación y se renueva solo.
const build = `${(process.env.VERCEL_GIT_COMMIT_SHA || "local").slice(0, 7)}-${Date.now().toString(36)}`;
const outDir = resolve(__dirname, "out");
//const proxyPlugins = isPreview ? [readdyJsxRuntimeProxyPlugin()] : [];
// https://vite.dev/config/
export default defineConfig({
  define: {
    __BASE_PATH__: JSON.stringify(base),
    __APP_BUILD__: JSON.stringify(build),
    __IS_PREVIEW__: JSON.stringify(isPreview),
    __READDY_PROJECT_ID__: JSON.stringify(process.env.PROJECT_ID || ""),
    __READDY_VERSION_ID__: JSON.stringify(process.env.VERSION_ID || ""),
    __READDY_AI_DOMAIN__: JSON.stringify(process.env.READDY_AI_DOMAIN || ""),
  },
  plugins: [
    // ...proxyPlugins,
    react(),
    {
      name: "rankd-build-stamp",
      apply: "build",
      closeBundle() {
        const sw = resolve(outDir, "sw.js");
        if (existsSync(sw)) writeFileSync(sw, readFileSync(sw, "utf8").replaceAll("__APP_BUILD__", build));
        writeFileSync(resolve(outDir, "version.json"), JSON.stringify({ build }));
      },
    },
    AutoImport({
      imports: [
        {
          react: [
            ["default", "React"],
            "useState",
            "useEffect",
            "useContext",
            "useReducer",
            "useCallback",
            "useMemo",
            "useRef",
            "useImperativeHandle",
            "useLayoutEffect",
            "useDebugValue",
            "useDeferredValue",
            "useId",
            "useInsertionEffect",
            "useSyncExternalStore",
            "useTransition",
            "startTransition",
            "lazy",
            "memo",
            "forwardRef",
            "createContext",
            "createElement",
            "cloneElement",
            "isValidElement",
          ],
        },
        {
          "react-router-dom": [
            "useNavigate",
            "useLocation",
            "useParams",
            "useSearchParams",
            "Link",
            "NavLink",
            "Navigate",
            "Outlet",
          ],
        },
        // React i18n
        {
          "react-i18next": ["useTranslation", "Trans"],
        },
      ],
      dts: true,
    }),
  ],
  base,
  build: {
    sourcemap: true,
    outDir,
  },
  resolve: {
    alias: {
      "@": resolve(__dirname, "./src"),
    },
  },
  server: {
    // 3000 por defecto; si PORT viene definido, manda esa (permite levantar
    // varias instancias a la vez sin chocar de puerto).
    port: Number(process.env.PORT) || 3000,
    host: "0.0.0.0",
  },
});
