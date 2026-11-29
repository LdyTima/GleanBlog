import { type CollectionEntry, getCollection } from "astro:content";
import I18nKey from "@i18n/i18nKey";
import { i18n } from "@i18n/translation";
import { getCategoryUrl } from "@utils/url-utils";

/**
 * 分类 = 文章所在目录。
 * 例如 id 为 `工作笔记/中科方德/邮件系统/Minio部署`，分类就是 `工作笔记/中科方德/邮件系统`。
 * 这样在本地随意移动目录，站点分类会自动跟着变，不必维护 frontmatter。
 */
export function deriveCategoryFromId(id: string): string {
	const parts = String(id || "")
		.replace(/\\/g, "/")
		.replace(/\.(md|mdx)$/i, "")
		.split("/")
		.filter(Boolean);
	parts.pop(); // 去掉文件名，剩下的就是目录
	return parts.join("/");
}

/**
 * 给文章注入「由目录推导的分类」。
 * - 放在子目录里的文章：始终以目录为准（覆盖 frontmatter 的 category）
 * - 直接放在 posts 根目录的文章：保留 frontmatter 里手写的 category
 */
function withPathCategory(
	entries: CollectionEntry<"posts">[],
): CollectionEntry<"posts">[] {
	return entries.map((entry) => {
		const derived = deriveCategoryFromId(entry.id);
		if (!derived) return entry;
		return { ...entry, data: { ...entry.data, category: derived } };
	});
}

// // Retrieve posts and sort them by publication date
async function getRawSortedPosts() {
	const allBlogPosts = withPathCategory(
		await getCollection("posts", ({ data }) => {
			return import.meta.env.PROD ? data.draft !== true : true;
		}),
	);

	// 排序优先级：置顶（0）> 精选（1）> 其它（2）
	const tierOf = (post: { data: { pinned?: boolean; featured?: boolean } }) =>
		post.data.pinned ? 0 : post.data.featured ? 1 : 2;

	const sorted = allBlogPosts.sort((a, b) => {
		const tierA = tierOf(a);
		const tierB = tierOf(b);
		if (tierA !== tierB) return tierA - tierB;

		// 同为置顶时，按 pinnedOrder 升序（小的更靠前）
		if (tierA === 0) {
			const pinOrderA = a.data.pinnedOrder ?? Number.MAX_SAFE_INTEGER;
			const pinOrderB = b.data.pinnedOrder ?? Number.MAX_SAFE_INTEGER;
			if (pinOrderA !== pinOrderB) return pinOrderA - pinOrderB;
		}

		// 同层级内按发布日期倒序
		const dateA = new Date(a.data.published);
		const dateB = new Date(b.data.published);
		return dateA > dateB ? -1 : dateA < dateB ? 1 : 0;
	});
	return sorted;
}

export async function getSortedPosts(): Promise<CollectionEntry<"posts">[]> {
	const sorted = await getRawSortedPosts();

	for (let i = 1; i < sorted.length; i++) {
		sorted[i].data.nextSlug = sorted[i - 1].id;
		sorted[i].data.nextTitle = sorted[i - 1].data.title;
	}
	for (let i = 0; i < sorted.length - 1; i++) {
		sorted[i].data.prevSlug = sorted[i + 1].id;
		sorted[i].data.prevTitle = sorted[i + 1].data.title;
	}

	return sorted;
}

/**
 * 项目列表排序：手动 order 降序（越大越靠前，未设置排最后）→ 发布时间降序 → 标题兜底
 * 注意：判断 order 是否设置必须用 !== undefined，否则 0 会被当作「未设置」排到最后
 */
export async function getSortedProjects(): Promise<
	CollectionEntry<"projects">[]
> {
	const allProjects = await getCollection("projects", ({ data }) => {
		return import.meta.env.PROD ? data.draft !== true : true;
	});

	return allProjects.sort((a, b) => {
		const ao = a.data.order;
		const bo = b.data.order;
		if (ao !== undefined && bo !== undefined) {
			if (ao !== bo) return bo - ao;
		} else if (ao === undefined && bo !== undefined) {
			return 1;
		} else if (ao !== undefined && bo === undefined) {
			return -1;
		}

		return (
			b.data.published.getTime() - a.data.published.getTime() ||
			a.data.title.localeCompare(b.data.title)
		);
	});
}

export type PostForList = {
	id: string;
	data: CollectionEntry<"posts">["data"];
};
export async function getSortedPostsList(): Promise<PostForList[]> {
	const sortedFullPosts = await getRawSortedPosts();

	// delete post.body
	const sortedPostsList = sortedFullPosts.map((post) => ({
		id: post.id,
		data: post.data,
	}));

	return sortedPostsList;
}
export type Tag = {
	name: string;
	count: number;
};

export async function getTagList(): Promise<Tag[]> {
	const allBlogPosts = withPathCategory(
		await getCollection<"posts">("posts", ({ data }) => {
			return import.meta.env.PROD ? data.draft !== true : true;
		}),
	);

	const countMap: { [key: string]: number } = {};
	allBlogPosts.forEach((post: { data: { tags: string[] } }) => {
		post.data.tags.forEach((tag: string) => {
			if (!countMap[tag]) countMap[tag] = 0;
			countMap[tag]++;
		});
	});

	// sort tags
	const keys: string[] = Object.keys(countMap).sort((a, b) => {
		return a.toLowerCase().localeCompare(b.toLowerCase());
	});

	return keys.map((key) => ({ name: key, count: countMap[key] }));
}

export type Category = {
	/** 完整路径，如 工作笔记/中科方德 */
	name: string;
	/** 末级名字，如 中科方德 */
	label: string;
	/** 层级，顶层为 0 */
	depth: number;
	/** 本文 + 所有子孙目录的文章数 */
	count: number;
	url: string;
};

/**
 * 分类列表：支持 `工作笔记/中科方德/邮件系统` 这样的多级目录。
 * 每个中间层级也会生成一个节点，计数按「本层 + 子孙层」累加。
 */
export async function getCategoryList(): Promise<Category[]> {
	const allBlogPosts = withPathCategory(
		await getCollection<"posts">("posts", ({ data }) => {
			return import.meta.env.PROD ? data.draft !== true : true;
		}),
	);

	const categoriesOf = (post: { data: { category: string | null } }) => {
		const raw =
			typeof post.data.category === "string"
				? post.data.category.trim()
				: String(post.data.category ?? "").trim();
		return raw
			.split("/")
			.map((s) => s.trim())
			.filter(Boolean);
	};

	const nodes = new Set<string>();
	let uncategorized = 0;

	for (const post of allBlogPosts) {
		const parts = categoriesOf(post as { data: { category: string | null } });
		if (parts.length === 0) {
			uncategorized++;
			continue;
		}
		for (let i = 1; i <= parts.length; i++) {
			nodes.add(parts.slice(0, i).join("/"));
		}
	}

	// 节点计数 = 自身 + 所有子孙
	const postPaths = allBlogPosts.map((post) =>
		categoriesOf(post as { data: { category: string | null } }).join("/"),
	);
	const countOf = (node: string) =>
		postPaths.filter((p) => p === node || p.startsWith(`${node}/`)).length;

	const ret: Category[] = [...nodes].map((name) => {
		const parts = name.split("/");
		return {
			name,
			label: parts[parts.length - 1],
			depth: parts.length - 1,
			count: countOf(name),
			url: getCategoryUrl(name),
		};
	});

	// 按路径排序：父目录一定排在子目录前面
	ret.sort((a, b) => a.name.localeCompare(b.name, "zh"));

	if (uncategorized > 0) {
		const ucKey = i18n(I18nKey.uncategorized);
		ret.push({
			name: ucKey,
			label: ucKey,
			depth: 0,
			count: uncategorized,
			url: getCategoryUrl(ucKey),
		});
	}

	return ret;
}

/**
 * 对标题进行分词，支持中英文混合
 * 使用 Intl.Segmenter 对中文分词，英文按空格分词
 * 过滤标点和空白，英文统一小写
 */
function tokenizeTitle(title: string): Set<string> {
	const tokens = new Set<string>();
	const segmenter = new Intl.Segmenter("zh", { granularity: "word" });
	for (const { segment, isWordLike } of segmenter.segment(title)) {
		if (!isWordLike) continue;
		tokens.add(segment.toLowerCase());
	}
	return tokens;
}

/**
 * 计算两个集合的 Jaccard 相似度
 */
function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
	if (a.size === 0 && b.size === 0) return 0;
	let intersection = 0;
	for (const item of a) {
		if (b.has(item)) intersection++;
	}
	const union = a.size + b.size - intersection;
	return union === 0 ? 0 : intersection / union;
}

/**
 * 获取相关文章推荐
 * 评分公式: totalScore = tagMatchScore + titleSimilarityScore + timeFreshnessScore + categoryBonus
 * - tagMatchScore (0-100): 标签 Jaccard 相似度 × 100
 * - titleSimilarityScore (0-100): 标题分词 Jaccard 相似度 × 100
 * - timeFreshnessScore (0-30): 6 个月半衰期指数衰减
 * - categoryBonus (0 or 10): 同分类加 10 分
 */
export async function getRelatedPosts(
	currentPost: CollectionEntry<"posts">,
	maxCount = 5,
): Promise<PostForList[]> {
	const allPosts = withPathCategory(
		await getCollection<"posts">("posts", ({ data }) => {
			return import.meta.env.PROD ? data.draft !== true : true;
		}),
	);

	// 排除自身和加密文章
	const candidates = allPosts.filter(
		(p) => p.id !== currentPost.id && !p.data.password,
	);

	const currentTags = new Set(currentPost.data.tags || []);
	const currentTokens = tokenizeTitle(currentPost.data.title);
	const currentCategory = currentPost.data.category || "";
	const now = Date.now();

	const scored = candidates.map((post) => {
		const postTags = new Set(post.data.tags || []);

		// tagMatchScore (0-100)
		const tagMatchScore = jaccardSimilarity(currentTags, postTags) * 100;

		// titleSimilarityScore (0-100)
		const postTokens = tokenizeTitle(post.data.title);
		const titleSimilarityScore =
			jaccardSimilarity(currentTokens, postTokens) * 100;

		// timeFreshnessScore (0-30): 6 个月半衰期
		const daysSincePublished =
			(now - new Date(post.data.published).getTime()) / (1000 * 60 * 60 * 24);
		const timeFreshnessScore =
			30 * Math.exp((-Math.LN2 * daysSincePublished) / 180);

		// categoryBonus (0 or 10)
		const postCategory = post.data.category || "";
		const categoryBonus =
			currentCategory && postCategory && currentCategory === postCategory
				? 10
				: 0;

		const totalScore =
			tagMatchScore + titleSimilarityScore + timeFreshnessScore + categoryBonus;

		return {
			post,
			totalScore,
			tagMatchScore,
			timeFreshnessScore,
			categoryBonus,
		};
	});

	// 按总分降序排列
	scored.sort((a, b) => b.totalScore - a.totalScore);

	// 优先取有标签匹配的
	const withTagMatch = scored.filter((s) => s.tagMatchScore > 0);
	const withoutTagMatch = scored.filter((s) => s.tagMatchScore === 0);

	const result: PostForList[] = [];

	for (const s of withTagMatch) {
		if (result.length >= maxCount) break;
		result.push({ id: s.post.id, data: s.post.data });
	}

	// 不足时从剩余候选中按 timeFreshnessScore + categoryBonus 降序补充
	if (result.length < maxCount) {
		withoutTagMatch.sort(
			(a, b) =>
				b.timeFreshnessScore +
				b.categoryBonus -
				(a.timeFreshnessScore + a.categoryBonus),
		);
		for (const s of withoutTagMatch) {
			if (result.length >= maxCount) break;
			result.push({ id: s.post.id, data: s.post.data });
		}
	}

	return result;
}
