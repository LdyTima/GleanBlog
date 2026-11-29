import type { ProfileConfig } from "../types/profileConfig";

export const profileConfig: ProfileConfig = {
	avatar: "/assets/avatar-512.webp",
	name: "Ldy",
	bio: "嵌入式 / Linux 开发工程师，在国产操作系统、邮件系统、Android 驱动和智能硬件之间来回折腾。",
	links: [
		{
			name: "GitHub",
			icon: "fa7-brands:github",
			url: "https://github.com/LdyTima",
			showName: false,
		},
		{
			name: "Bilibili",
			icon: "fa7-brands:bilibili",
			url: "https://space.bilibili.com/16053431?spm_id_from=333.1007.0.0",
			showName: false,
		},
		{
			name: "邮箱",
			icon: "material-symbols:mail",
			url: "copy:l13029095571@163.com",
			showName: false,
		},
		{
			name: "微信",
			icon: "fa7-brands:weixin",
			url: "copy:13029095571",
			showName: false,
		},
	],
};
