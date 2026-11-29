#!/usr/bin/env node
/**
 * 内容体检 —— 检查 src/content/posts 的图片引用与目录一致性
 *
 * 用法：
 *   node scripts/check-content.mjs            仅检查（有问题时退出码 1）
 *   node scripts/check-content.mjs --fix      自动修复可修复的引用
 *   node scripts/check-content.mjs --json     输出 JSON（供脚本消费）
 *
 * 检查项：
 *   1. 正文 ![](...) 图片引用是否指向真实文件
 *   2. frontmatter image: 封面是否存在
 *   3. 孤立图片目录（image/<名字> 存在但同级没有 <名字>.md）
 *   4. 空目录
 *   5. 同一目录内标题重复（会生成相同 URL）
 *   6. 图片目录里未被文章引用的图片（提示性，不算失败）
 *
 * 约定：图片放在 `<文章所在目录>/image/<文章文件名>/NN.webp`，
 * 正文用相对路径 `./image/<文章文件名>/NN.webp` 引用。
 */

import fs from "node:fs";
import path from "node:path";

const POSTS_ROOT = "src/content/posts";
const IMG_EXT = /\.(webp|png|jpe?g|gif|avif|svg)$/i;

const args = new Set(process.argv.slice(2));
const FIX = args.has("--fix");
const JSON_OUT = args.has("--json");

const norm = (p) => p.replace(/\\/g, "/");
const decodeSafe = (s) => {
	try {
		return decodeURIComponent(s);
	} catch {
		return s;
	}
};

/** 收集所有 md 与图片目录 */
function collect() {
	const mds = [];
	const imageDirs = [];

	(function walk(dir) {
		for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
			const full = path.join(dir, entry.name);
			if (entry.isDirectory()) {
				if (entry.name === "image") {
					for (const sub of fs.readdirSync(full, { withFileTypes: true })) {
						if (sub.isDirectory()) {
							imageDirs.push(norm(path.relative(POSTS_ROOT, path.join(full, sub.name))));
						}
					}
				} else {
					walk(full);
				}
			} else if (entry.name.endsWith(".md")) {
				mds.push(full);
			}
		}
	})(POSTS_ROOT);

	return { mds, imageDirs };
}

function resolveRef(fromFile, ref) {
	const decoded = decodeSafe(ref);
	if (decoded.startsWith("/")) {
		return path.join("public", decoded.replace(/^\/+/, ""));
	}
	return path.resolve(path.dirname(fromFile), decoded);
}

const IMAGE_RE = /!\[([^\]]*)\]\(([^)\s]+)\)/g;

function audit() {
	const { mds, imageDirs } = collect();

	const brokenInline = [];
	const brokenCover = [];
	const fixedRefs = [];
	const imagesByPost = new Map(); // md 相对路径 -> Set(图片相对路径)
	const titlesByDir = new Map();

	for (const file of mds) {
		const relFile = norm(path.relative(POSTS_ROOT, file));
		let text = fs.readFileSync(file, "utf8");
		const before = text;

		// 标题重复检查
		const titleMatch = text.match(/^title:\s*["']?(.*?)["']?\s*$/m);
		if (titleMatch) {
			const dir = path.dirname(relFile);
			const key = `${dir}::${titleMatch[1].trim()}`;
			titlesByDir.set(key, (titlesByDir.get(key) ?? []).concat(relFile));
		}

		// 封面
		const coverMatch = text.match(/^image:\s*["']?([^"'\n]+)["']?\s*$/m);
		if (coverMatch && coverMatch[1].trim() && !/^https?:/i.test(coverMatch[1])) {
			const ref = coverMatch[1].trim();
			if (!fs.existsSync(resolveRef(file, ref))) {
				brokenCover.push({ file: relFile, ref });
			}
		}

		// 正文引用（顺带修复）
		const used = new Set();
		text = text.replace(IMAGE_RE, (whole, alt, ref) => {
			if (/^https?:|^data:/i.test(ref)) return whole;

			const resolved = resolveRef(file, ref);
			if (fs.existsSync(resolved)) {
				used.add(norm(path.resolve(path.dirname(file), decodeSafe(ref))));
				return whole;
			}

			// 尝试把「…/image/xxx/NN.webp」重新对到本文同级 image 目录
			const asPosix = norm(decodeSafe(ref));
			const idx = asPosix.indexOf("/image/");
			if (idx >= 0) {
				const tail = asPosix.slice(idx + 1); // image/xxx/NN.webp
				if (fs.existsSync(path.join(path.dirname(file), tail))) {
					if (FIX) {
						fixedRefs.push({ file: relFile, from: ref, to: `./${encodeURI(tail)}` });
						used.add(norm(path.resolve(path.dirname(file), tail)));
						return `![${alt}](./${encodeURI(tail)})`;
					}
					brokenInline.push({ file: relFile, ref, fixable: true });
					return whole;
				}
			}

			brokenInline.push({ file: relFile, ref, fixable: false });
			return whole;
		});

		if (text !== before) fs.writeFileSync(file, text, "utf8");
		imagesByPost.set(relFile, used);
	}

	// 孤立图片目录
	const orphanDirs = imageDirs
		.filter((dir) => {
			const parts = dir.split("/");
			const name = parts.pop();
			const parent = path.join(POSTS_ROOT, parts.slice(0, -1).join("/"));
			return !fs.existsSync(path.join(parent, `${name}.md`));
		})
		.map((dir) => ({
			dir,
			count: fs.readdirSync(path.join(POSTS_ROOT, dir)).length,
		}))
		.filter((item) => item.count > 0);

	// 空目录
	const emptyDirs = [];
	(function walkEmpty(dir) {
		for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
			if (!entry.isDirectory()) continue;
			const full = path.join(dir, entry.name);
			walkEmpty(full);
			if (fs.readdirSync(full).length === 0) emptyDirs.push(norm(path.relative(POSTS_ROOT, full)));
		}
	})(POSTS_ROOT);

	// 重复标题
	const duplicateTitles = [...titlesByDir.entries()]
		.filter(([, files]) => files.length > 1)
		.map(([key, files]) => ({ dir: key.split("::")[0], title: key.split("::")[1], files }));

	// 未被引用的图片（提示性）
	const unusedImages = [];
	for (const dir of imageDirs) {
		if (orphanDirs.some((o) => o.dir === dir)) continue;
		const parts = dir.split("/");
		const name = parts.pop();
		const mdRel = [...parts.slice(0, -1).join("/"), `${name}.md`].filter(Boolean).join("/");
		const used = imagesByPost.get(mdRel);
		if (!used) continue;
		const abs = path.join(POSTS_ROOT, dir);
		for (const img of fs.readdirSync(abs)) {
			if (!IMG_EXT.test(img)) continue;
			if (!used.has(norm(path.resolve(abs, img)))) {
				unusedImages.push(`${dir}/${img}`);
			}
		}
	}

	return {
		stats: {
			posts: mds.length,
			imageDirs: imageDirs.length,
			images: imageDirs.reduce(
				(sum, d) =>
					sum +
					fs.readdirSync(path.join(POSTS_ROOT, d)).filter((f) => IMG_EXT.test(f)).length,
				0,
			),
		},
		brokenInline,
		brokenCover,
		fixedRefs,
		orphanDirs,
		emptyDirs,
		duplicateTitles,
		unusedImages,
	};
}

function main() {
	if (!fs.existsSync(POSTS_ROOT)) {
		console.error(`找不到目录 ${POSTS_ROOT}（请在项目根目录运行）`);
		process.exit(2);
	}

	const r = audit();

	if (JSON_OUT) {
		console.log(JSON.stringify({ ok: r.brokenInline.length === 0 && r.brokenCover.length === 0, ...r }, null, 2));
		process.exit(r.brokenInline.length || r.brokenCover.length ? 1 : 0);
	}

	const line = (s = "") => console.log(s);
	line(`内容体检  ${POSTS_ROOT}`);
	line(`  文章 ${r.stats.posts} 篇 · 图片目录 ${r.stats.imageDirs} 个 · 图片 ${r.stats.images} 张`);

	if (FIX && r.fixedRefs.length > 0) {
		line(`\n✔ 已自动修复 ${r.fixedRefs.length} 处引用`);
		for (const f of r.fixedRefs.slice(0, 10)) line(`    ${f.file}\n      ${f.from}\n   →  ${f.to}`);
		if (r.fixedRefs.length > 10) line(`    ...另有 ${r.fixedRefs.length - 10} 处`);
	}

	let failed = false;

	const section = (title, items, render, fatal = true) => {
		if (items.length === 0) return;
		if (fatal) failed = true;
		line(`\n${fatal ? "✖" : "⚠"} ${title}（${items.length}）`);
		for (const item of items.slice(0, 12)) line(`    ${render(item)}`);
		if (items.length > 12) line(`    ...另有 ${items.length - 12} 处`);
	};

	section("正文图片引用失效", r.brokenInline, (b) => `${b.file}\n      ${b.ref}${b.fixable ? "   （可用 --fix 修复）" : ""}`);
	section("封面文件缺失", r.brokenCover, (b) => `${b.file}\n      ${b.ref}`);
	section("孤立图片目录（对应文章已不存在）", r.orphanDirs, (o) => `${o.dir}  (${o.count} 张)`);
	section("空目录", r.emptyDirs, (d) => d, false);
	section("同目录内标题重复", r.duplicateTitles, (d) => `"${d.title}"  →  ${d.files.join(", ")}`);
	section("未被引用的图片", r.unusedImages, (u) => u, false);

	if (!failed) {
		line("\n✔ 未发现会破坏站点的问题");
		if (r.unusedImages.length === 0) line("  图片引用与目录结构完全一致");
	}

	process.exit(failed ? 1 : 0);
}

main();
