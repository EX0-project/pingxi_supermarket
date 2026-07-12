import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

const files = [
  ["index.html", "text/html; charset=utf-8"],
  ["styles.css", "text/css; charset=utf-8"],
  ["assets/images/storefront.jpg", "image/jpeg"],
  ["assets/images/snacks.jpg", "image/jpeg"],
  ["assets/images/drinks.jpg", "image/jpeg"],
  ["assets/images/instant-food.jpg", "image/jpeg"],
  ["assets/images/daily-goods.jpg", "image/jpeg"],
  ["assets/images/frozen.jpg", "image/jpeg"],
  ["assets/images/neighborhood.jpg", "image/jpeg"]
];

await rm("dist", { recursive: true, force: true });
await mkdir("dist/server", { recursive: true });
await mkdir("dist/.openai", { recursive: true });

const entries = {};
for (const [path, contentType] of files) {
  const body = await readFile(path);
  entries[`/${path}`] = {
    contentType,
    body: body.toString("base64")
  };
}
entries["/"] = entries["/index.html"];

const server = `const files = ${JSON.stringify(entries)};

function decodeBase64(value) {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    let pathname = decodeURIComponent(url.pathname);
    if (pathname.endsWith("/") && pathname !== "/") {
      pathname = pathname.slice(0, -1);
    }
    const file = files[pathname] || files["/index.html"];
    return new Response(decodeBase64(file.body), {
      headers: {
        "content-type": file.contentType,
        "cache-control": file.contentType.startsWith("image/")
          ? "public, max-age=31536000, immutable"
          : "public, max-age=300"
      }
    });
  }
};
`;

await writeFile("dist/server/index.js", server);
await writeFile(
  "dist/.openai/hosting.json",
  JSON.stringify({ project_id: "appgprj_6a52fdb202088191a8452b3ad5472957" }, null, 2)
);

for (const [path] of files) {
  const target = join("dist", path);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, await readFile(path));
}
