import { cpSync, existsSync, mkdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";

const root = process.cwd();
const apiDir = path.join(root, "src/app/api");
const apiHold = path.join(root, ".pages-api-hold");
const groupDir = path.join(root, "src/app/g/[token]");
const groupHold = path.join(root, ".pages-group-hold");
const middleware = path.join(root, "src/middleware.ts");
const middlewareHold = path.join(root, ".pages-middleware-hold.ts");
const sharePage = path.join(root, "src/app/g/page.tsx");

function restore() {
  if (existsSync(apiHold) && !existsSync(apiDir)) renameSync(apiHold, apiDir);
  if (existsSync(groupHold) && !existsSync(groupDir)) renameSync(groupHold, groupDir);
  if (existsSync(middlewareHold) && !existsSync(middleware)) renameSync(middlewareHold, middleware);
  if (existsSync(sharePage)) rmSync(sharePage);
}

restore();

try {
  if (existsSync(apiDir)) renameSync(apiDir, apiHold);
  if (existsSync(groupDir)) renameSync(groupDir, groupHold);
  if (existsSync(middleware)) renameSync(middleware, middlewareHold);
  writeFileSync(
    sharePage,
    `import { Suspense } from "react";
import { SharePage } from "./SharePage";

export default function Page() {
  return (
    <Suspense fallback={<p>Opening ROT Community…</p>}>
      <SharePage />
    </Suspense>
  );
}
`,
  );

  const result = spawnSync("npx", ["next", "build"], {
    stdio: "inherit",
    env: {
      ...process.env,
      GITHUB_PAGES: "1",
      NEXT_PUBLIC_BASE_PATH: "/rot-community",
      NEXT_PUBLIC_API_BASE: process.env.NEXT_PUBLIC_API_BASE || "https://rot-community.apps.grok.bot",
    },
  });
  if (result.status !== 0) process.exit(result.status ?? 1);

  const out = path.join(root, "out");
  writeFileSync(path.join(out, ".nojekyll"), "");
  writeFileSync(
    path.join(out, "404.html"),
    `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>ROT Community</title>
    <meta property="og:title" content="ROT Community" />
    <meta property="og:image" content="https://cameronwal82-max.github.io/rot-community/rot-community-cover.jpg" />
    <meta property="og:image:type" content="image/jpeg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:image" content="https://cameronwal82-max.github.io/rot-community/rot-community-cover.jpg" />
    <script>
      const base = "/rot-community";
      const path = location.pathname;
      const params = new URLSearchParams(location.search);
      const share = path.match(/\\/g\\/([^/]+)\\/?$/);
      const ticket = path.match(/\\/tickets\\/([^/]+)\\/?$/);
      if (share) {
        params.set("token", share[1]);
        location.replace(base + "/g/?" + params.toString() + location.hash);
      } else if (ticket) {
        params.set("invite", ticket[1]);
        location.replace(base + "/tickets/?" + params.toString() + location.hash);
      } else {
        location.replace(base + "/" + location.search + location.hash);
      }
    </script>
  </head>
  <body>
    <p>Opening ROT Community…</p>
  </body>
</html>
`,
  );
  mkdirSync(path.join(root, "pages-dist"), { recursive: true });
  rmSync(path.join(root, "pages-dist"), { recursive: true, force: true });
  cpSync(out, path.join(root, "pages-dist"), { recursive: true });
} finally {
  restore();
}
