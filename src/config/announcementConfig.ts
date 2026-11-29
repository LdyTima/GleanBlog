import type { AnnouncementConfig } from "../types/announcementConfig";
import { projectRepoUrl } from "./projectConfig";

export const announcementConfig: AnnouncementConfig = {
	title: "欢迎来访",
	content: "👋🏻 Hi，我是Ldy，欢迎来到我的博客！这里是记录我的知识、分享内容的地方。希望你能在这里找到有价值的内容！本站已开源",
	closable: true,
	links: [{ enable: true, text: "项目源码", url: projectRepoUrl, external: true }],
};
