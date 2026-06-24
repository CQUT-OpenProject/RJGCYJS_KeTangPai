import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const assets = [
  ["logo_blue.png", "https://www.ketangpai.com/images/common/logo_blue.png"],
  ["pai-smart-aibanner.png", "https://www.ketangpai.com/img/pai-smart-aibanner.e8581c3e.png"],
  ["task.png", "https://www.ketangpai.com/img/task.a6436aca.png"],
  ["mecShow.png", "https://www.ketangpai.com/img/mecShow.7f324bbf.png"],
  ["news-ecosystem.jpeg", "https://img.ketangpai.com/ketangpai.aliapp.com/1/webroot/Uploads/Picture/2025-12-09/6937cceeb751d.jpeg?OSSAccessKeyId=LTAItfPkNIKJFibY&Expires=1813657413&Signature=6IlCI%2FSOsvBvfglO9OKXGZe9ElA%3D"],
  ["news-case.png", "https://img.ketangpai.com/ketangpai.aliapp.com/1/webroot/Uploads/Picture/2025-11-17/691ac92944214.png?OSSAccessKeyId=LTAItfPkNIKJFibY&Expires=1813657413&Signature=Ij6E7zbOfwyoGxCo8GwfoIEIeEk%3D"],
  ["news-solution.png", "https://img.ketangpai.com/ketangpai.aliapp.com/1/webroot/Uploads/Picture/2025-03-31/67ea4ef5b6324.png?OSSAccessKeyId=LTAItfPkNIKJFibY&Expires=1813657413&Signature=9IxDXYQUnT%2BUgbu45BSd%2F6yLctY%3D"],
  ["paipaikefu.png", "https://www.ketangpai.com/img/paipaikefu.bf408c12.png"],
  ["portalQRcode.png", "https://www.ketangpai.com/img/portalQRcode.24a37b5d.png"],
  ["login-bg.png", "https://www.ketangpai.com/images/login/bg.png"],
  ["qr-all.png", "https://www.ketangpai.com/img/qr-all.e16b084f.png"],
  ["teacher-home-card-bg.jpg", "https://assets.ketangpai.com/theme/min/03.jpg"],
  ["teacher-avatar.png", "https://assets.ketangpai.com//Public/Common/img/40/29.png"],
];

const outDir = path.resolve("public/assets");
await mkdir(outDir, { recursive: true });

for (const [name, url] of assets) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  await writeFile(path.join(outDir, name), bytes);
  console.log(`downloaded ${name}`);
}
